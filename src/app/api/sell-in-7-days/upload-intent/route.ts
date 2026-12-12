import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkCsrf } from "@/lib/csrf";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { SELL_IN_7_DAYS_UPLOAD_INTENT } from "@/lib/rate-limit-presets";
import { getClientIp, rateLimitKey } from "@/lib/request-context";
import { createSell7UploadCapability, SELL7_UPLOAD_GRANT_TTL_MS, SELL7_UPLOAD_MAX_IMAGES, SELL7_UPLOAD_MAX_IMAGE_BYTES } from "@/lib/sell7-upload-grant";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Create a short-lived, single-application capability for anonymous campaign photos. */
export async function POST(request: NextRequest) {
  if (!checkCsrf(request)) {
    return NextResponse.json({ error: "درخواست معتبر نیست." }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = rateLimit({
    key: rateLimitKey(ip, SELL_IN_7_DAYS_UPLOAD_INTENT.label),
    limit: SELL_IN_7_DAYS_UPLOAD_INTENT.limit,
    windowMs: SELL_IN_7_DAYS_UPLOAD_INTENT.windowMs,
  });
  if (!limit.ok) {
    return NextResponse.json(
      { error: "تعداد دفعات شروع بارگذاری بیش از حد مجاز است." },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSeconds(limit.resetAt)),
          "Cache-Control": "private, no-store",
        },
      },
    );
  }

  try {
    const capability = createSell7UploadCapability();
    const uploadToken = capability.token;
    const expiresAt = new Date(Date.now() + SELL7_UPLOAD_GRANT_TTL_MS);

    await db.sellIn7DaysUploadGrant.create({
      data: { tokenHash: capability.tokenHash, expiresAt, maxUploads: SELL7_UPLOAD_MAX_IMAGES, uploadCount: 0 },
      select: { id: true },
    });

    return NextResponse.json(
      {
        ok: true,
        uploadToken,
        expiresAt: expiresAt.toISOString(),
        maxUploads: SELL7_UPLOAD_MAX_IMAGES,
        maxImageBytes: SELL7_UPLOAD_MAX_IMAGE_BYTES,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("[sell7-upload-intent] grant creation failed", {
      errorName: error instanceof Error ? error.name.slice(0, 80) : "UnknownError",
    });
    return NextResponse.json(
      { error: "آماده‌سازی امن بارگذاری تصاویر ناموفق بود." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
