import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkCsrf } from "@/lib/csrf";
import { uploadAsset } from "@/lib/media-service";
import { getMediaUploadHttpStatus } from "@/lib/media-error-classification";
import { readRequestBodyWithinLimit } from "@/lib/request-body-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
const MAX_RECEIPT_OUTPUT_BYTES = 2 * 1024 * 1024;

type Args = { params: Promise<{ id: string }> };

/** Private receipt upload. The asset remains inaccessible to other sellers. */
export async function POST(req: Request, { params }: Args) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!checkCsrf(req)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  try {
    const { id } = await params;
    const payment = await db.payment.findFirst({
      where: { id, userId: user.id, type: { in: ["SUBSCRIPTION", "FEATURED_LISTING"] }, gateway: "MANUAL" },
      select: { id: true, status: true, rejectionReason: true },
    });
    if (!payment) return new NextResponse(null, { status: 404 });
    if (payment.status !== "PENDING" && !(payment.status === "FAILED" && payment.rejectionReason)) return NextResponse.json({ error: "این پرداخت دیگر در انتظار رسید نیست." }, { status: 409 });

    const maxRequestBytes = MAX_RECEIPT_BYTES + 256 * 1024;
    const lengthHeader = req.headers.get("content-length");
    if (lengthHeader !== null) {
      const length = Number(lengthHeader);
      if (!Number.isFinite(length) || length < 0 || length > maxRequestBytes) {
        return NextResponse.json({ error: "حجم فایل بیش از حد مجاز است." }, { status: 413 });
      }
    }
    const requestBytes = await readRequestBodyWithinLimit(req, maxRequestBytes);
    if (!requestBytes) return NextResponse.json({ error: "حجم فایل بیش از حد مجاز است." }, { status: 413 });
    let form: FormData;
    try {
      form = await new Response(Buffer.from(requestBytes), { headers: req.headers }).formData();
    } catch {
      return NextResponse.json({ error: "ساختار فایل رسید معتبر نیست." }, { status: 400 });
    }
    const file = form.get("file");
    if (!(file instanceof File) || file.size <= 0 || file.size > MAX_RECEIPT_BYTES) {
      return NextResponse.json({ error: "تصویر رسید معتبر نیست یا حجم آن بیش از ۵ مگابایت است." }, { status: 400 });
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return NextResponse.json({ error: "فرمت رسید باید JPG، PNG یا WEBP باشد." }, { status: 415 });
    }

    const uploaded = await uploadAsset({
      file: Buffer.from(await file.arrayBuffer()),
      uploadedBy: user.id,
      actorType: "USER",
      originalFilename: file.name,
      entityType: "PaymentReceipt",
      entityId: payment.id,
      visibility: "PRIVATE",
      // Keep the 5 MiB upload allowance while respecting the optimizer's
      // 2 MiB maximum for the normalized image written to private storage.
      maxOutputBytes: MAX_RECEIPT_OUTPUT_BYTES,
      altText: "رسید پرداخت هویکس",
    });
    if (!uploaded.ok || !uploaded.asset) {
      return NextResponse.json({ error: uploaded.error ?? "بارگذاری رسید ناموفق بود.", code: uploaded.code },
        { status: getMediaUploadHttpStatus(uploaded.code) });
    }

    const updated = await db.payment.updateMany({
      where: { id: payment.id, userId: user.id, status: payment.status, gateway: "MANUAL" },
      data: {
        status: "PENDING",
        receiptUrl: uploaded.asset.url,
        receiptSubmittedAt: new Date(),
        trackingCode: (form.get("trackingCode")?.toString() || "").trim().slice(0, 100) || null,
        reviewedAt: null,
        reviewedBy: null,
        rejectionReason: null,
      },
    });
    if (updated.count !== 1) return NextResponse.json({ error: "وضعیت پرداخت تغییر کرده است؛ رسید دوباره ثبت نشد." }, { status: 409 });
    return NextResponse.json({ ok: true, receiptSubmitted: true });
  } catch (error) {
    console.error("[manual-payment-receipt] upload failed", { message: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "ثبت رسید پرداخت ناموفق بود." }, { status: 500 });
  }
}
