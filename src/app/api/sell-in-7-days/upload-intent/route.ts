import { randomBytes, createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkCsrf } from "@/lib/csrf";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { SELL_IN_7_DAYS_UPLOAD_INTENT } from "@/lib/rate-limit-presets";
import { getClientIp, rateLimitKey } from "@/lib/request-context";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GRANT_TTL_MS = 30 * 60 * 1000;
const MAX_UPLOADS = 8;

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
    const uploadToken = randomBytes(32).toString("base64url");
    const tokenHash = createHash("sha256").update(uploadToken).digest("hex");
    const expiresAt = new Date(Date.now() + GRANT_TTL_MS);

    await db.sellIn7DaysUploadGrant.create({
      data: { tokenHash, expiresAt, maxUploads: MAX_UPLOADS, uploadCount: 0 },
      select: { id: true },
    });

    return NextResponse.json(
      {
        ok: true,
        uploadToken,
        expiresAt: expiresAt.toISOString(),
        maxUploads: MAX_UPLOADS,
        maxImageBytes: 500_000,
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
