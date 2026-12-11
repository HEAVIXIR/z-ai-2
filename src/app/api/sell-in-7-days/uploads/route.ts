import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkCsrf } from "@/lib/csrf";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { SELL_IN_7_DAYS_UPLOAD } from "@/lib/rate-limit-presets";
import { getClientIp, rateLimitKey } from "@/lib/request-context";
import { getAsset, uploadAsset } from "@/lib/media-service";
import { headB2MediaObject } from "@/lib/b2-media-storage";
import { checkSell7IdempotentAsset } from "@/lib/sell7-upload-idempotency";
import { MAX_UPLOAD_BYTES } from "@/lib/upload-security";
import { getMediaUploadHttpStatus } from "@/lib/media-error-classification";
import { readRequestBodyWithinLimit } from "@/lib/request-body-limit";
import { hashSell7UploadCapabilityToken, isSell7UploadCapabilityToken, SELL7_UPLOAD_MAX_IMAGES, SELL7_UPLOAD_MAX_IMAGE_BYTES } from "@/lib/sell7-upload-grant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_REQUEST_BYTES = Math.min(MAX_UPLOAD_BYTES, SELL7_UPLOAD_MAX_IMAGE_BYTES + 256 * 1024);
const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function readCapabilityToken(request: Request): string | null {
  const value = request.headers.get("authorization") ?? "";
  const token = /^Bearer (.+)$/.exec(value)?.[1];
  return isSell7UploadCapabilityToken(token) ? token : null;
}

async function findActiveGrant(token: string) {
  const tokenHash = hashSell7UploadCapabilityToken(token);
  const grant = await db.sellIn7DaysUploadGrant.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      tokenHash: true,
      expiresAt: true,
      maxUploads: true,
      uploadCount: true,
      consumedAt: true,
      applicationId: true,
    },
  });
  if (!grant) return { error: "مجوز بارگذاری معتبر نیست.", status: 401 as const };
  if (grant.expiresAt.getTime() <= Date.now()) {
    return { error: "مهلت مجوز بارگذاری پایان یافته است.", status: 410 as const };
  }
  if (grant.consumedAt || grant.applicationId) {
    return { error: "این مجوز قبلاً برای ثبت درخواست استفاده شده است.", status: 409 as const };
  }
  return { grant };
}

function checkRateLimit(request: NextRequest) {
  const ip = getClientIp(request);
  return rateLimit({
    key: rateLimitKey(ip, SELL_IN_7_DAYS_UPLOAD.label),
    limit: SELL_IN_7_DAYS_UPLOAD.limit,
    windowMs: SELL_IN_7_DAYS_UPLOAD.windowMs,
  });
}

/** Upload one optimized image into private B2 staging using the bearer capability. */
export async function POST(request: NextRequest) {
  if (!checkCsrf(request)) {
    return NextResponse.json({ error: "درخواست معتبر نیست." }, { status: 403 });
  }
  const rate = checkRateLimit(request);
  if (!rate.ok) {
    return NextResponse.json(
      { error: "تعداد بارگذاری تصاویر بیش از حد مجاز است." },
      { status: 429, headers: { "Retry-After": String(retryAfterSeconds(rate.resetAt)), "Cache-Control": "private, no-store" } },
    );
  }

  const token = readCapabilityToken(request);
  if (!token) return NextResponse.json({ error: "مجوز بارگذاری ارسال نشده است." }, { status: 401 });

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    const declaredBytes = Number(contentLength);
    if (!Number.isFinite(declaredBytes) || declaredBytes < 0 || declaredBytes > MAX_REQUEST_BYTES) {
      return NextResponse.json({ error: "حجم درخواست بیش از حد مجاز است." }, { status: 413 });
    }
  }

  let grantResult: Awaited<ReturnType<typeof findActiveGrant>>;
  try {
    grantResult = await findActiveGrant(token);
  } catch (error) {
    console.error("[sell7-upload] grant lookup failed", {
      errorName: error instanceof Error ? error.name.slice(0, 80) : "UnknownError",
    });
    return NextResponse.json({ error: "بررسی مجوز بارگذاری در دسترس نیست." }, { status: 503 });
  }
  if ("error" in grantResult) {
    return NextResponse.json(
      { error: grantResult.error },
      { status: grantResult.status, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  const grant = grantResult.grant;

  // Content-Length is optional and cannot be trusted. Bound the actual streamed
  // multipart bytes before parsing FormData or allocating the uploaded file.
  let requestBytes: Uint8Array | null;
  try {
    requestBytes = await readRequestBodyWithinLimit(request, MAX_REQUEST_BYTES);
  } catch {
    return NextResponse.json({ error: "بدنهٔ درخواست بارگذاری معتبر نیست." }, { status: 400 });
  }
  if (!requestBytes) {
    return NextResponse.json(
      { error: "حجم درخواست بیش از حد مجاز است." },
      { status: 413, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  let formData: FormData;
  try {
    formData = await new Response(Buffer.from(requestBytes), { headers: request.headers }).formData();
  } catch {
    return NextResponse.json(
      { error: "ساختار فرم بارگذاری تصویر معتبر نیست." },
      { status: 400, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "فایل تصویر ارسال نشده است." }, { status: 400 });
  }
  if (file.size <= 0 || file.size > SELL7_UPLOAD_MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "هر تصویر باید پس از فشرده‌سازی حداکثر ۵۰۰٬۰۰۰ بایت باشد." }, { status: 413 });
  }
  if (!SUPPORTED_IMAGE_TYPES.has(file.type)) {
    return NextResponse.json({ error: "فقط تصاویر JPG، PNG و WebP پشتیبانی می‌شوند." }, { status: 415 });
  }

  const requestedAssetId = formData.get("assetId");
  if (typeof requestedAssetId !== "string" || !/^[a-f0-9]{24}$/.test(requestedAssetId)) {
    return NextResponse.json({ error: "شناسهٔ تکرار بارگذاری معتبر نیست." }, { status: 400 });
  }

  // The browser keeps this ID for the lifetime of the selected image. If B2
  // committed the object but the response was lost, return the existing
  // grant-owned asset instead of reserving another upload slot.
  let existingAsset: Awaited<ReturnType<typeof getAsset>>;
  try {
    existingAsset = await getAsset(requestedAssetId);
  } catch {
    return NextResponse.json(
      { error: "بررسی وضعیت بارگذاری قبلی ناموفق بود." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  if (existingAsset) {
    let idempotentCheck: Awaited<ReturnType<typeof checkSell7IdempotentAsset>>;
    try {
      idempotentCheck = await checkSell7IdempotentAsset(existingAsset, grant.id, headB2MediaObject);
    } catch {
      return NextResponse.json(
        { error: "بررسی وجود فایل قبلی در فضای رسانه ناموفق بود؛ لطفاً دوباره تلاش کنید." },
        { status: 503, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (idempotentCheck === "INVALID") {
      return NextResponse.json(
        { error: "شناسهٔ تصویر قبلاً برای مجوز دیگری استفاده شده است." },
        { status: 409, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    if (idempotentCheck === "MISSING_OBJECT") {
      return NextResponse.json(
        { error: "اطلاعات فایل قبلی وجود دارد اما خود فایل در فضای رسانه موجود نیست؛ بارگذاری را دوباره انجام دهید." },
        { status: 409, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    return NextResponse.json(
      { ok: true, assetId: existingAsset.id, size: existingAsset.size, idempotent: true },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  let reserved = false;
  try {
    const reservation = await db.sellIn7DaysUploadGrant.updateMany({
      where: {
        id: grant.id,
        tokenHash: grant.tokenHash,
        expiresAt: { gt: new Date() },
        consumedAt: null,
        applicationId: null,
        uploadCount: { lt: Math.min(SELL7_UPLOAD_MAX_IMAGES, grant.maxUploads) },
      },
      data: { uploadCount: { increment: 1 } },
    });
    if (reservation.count !== 1) {
      return NextResponse.json(
        { error: "ظرفیت مجوز بارگذاری تمام شده یا مجوز منقضی شده است." },
        { status: 409, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    reserved = true;

    const result = await uploadAsset({
      assetId: requestedAssetId,
      file: Buffer.from(await file.arrayBuffer()),
      uploadedBy: grant.id,
      actorType: "SYSTEM",
      auditActorId: null,
      originalFilename: file.name,
      entityType: "SellIn7DaysUploadGrant",
      entityId: grant.id,
      visibility: "PRIVATE",
      maxOutputBytes: SELL7_UPLOAD_MAX_IMAGE_BYTES,
      altText: typeof formData.get("altText") === "string" ? String(formData.get("altText")).slice(0, 500) : undefined,
    });

    if (!result.ok || !result.asset) {
      await db.sellIn7DaysUploadGrant.updateMany({
        where: { id: grant.id, consumedAt: null, applicationId: null, uploadCount: { gt: 0 } },
        data: { uploadCount: { decrement: 1 } },
      }).catch(() => undefined);
      return NextResponse.json(
        { error: result.error ?? "بارگذاری تصویر ناموفق بود.", code: result.code ?? "MEDIA_UPLOAD_INTERNAL_ERROR" },
        { status: getMediaUploadHttpStatus(result.code), headers: { "Cache-Control": "private, no-store" } },
      );
    }

    return NextResponse.json(
      { ok: true, assetId: result.asset.id, size: result.asset.size },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (reserved) {
      await db.sellIn7DaysUploadGrant.updateMany({
        where: { id: grant.id, consumedAt: null, applicationId: null, uploadCount: { gt: 0 } },
        data: { uploadCount: { decrement: 1 } },
      }).catch(() => undefined);
    }
    console.error("[sell7-upload] private B2 upload failed", {
      grantId: grant.id,
      errorName: error instanceof Error ? error.name.slice(0, 80) : "UnknownError",
      errorMessage: error instanceof Error ? error.message.slice(0, 180) : "unknown",
    });
    return NextResponse.json(
      { error: "بارگذاری تصویر در فضای امن ناموفق بود." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
