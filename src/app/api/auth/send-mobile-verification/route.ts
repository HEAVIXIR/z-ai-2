import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { SMS_SEND_IP, SMS_SEND_USER } from "@/lib/rate-limit-presets";
import { getClientIp, rateLimitKey } from "@/lib/request-context";
import { checkCsrf } from "@/lib/csrf";
import { checkSmsSendAbuse } from "@/lib/sms-abuse-controls";
import { isSmsIrConfigured, normalizeSmsIrMobile, sendSmsIrVerification } from "@/lib/smsir";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Explicit user-triggered fallback only; SMS may incur provider charges. */
export async function POST(req: Request) {
  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }

  try {
    const ip = getClientIp(req);
    const ipLimit = rateLimit({
      key: rateLimitKey(ip, SMS_SEND_IP.label),
      limit: SMS_SEND_IP.limit,
      windowMs: SMS_SEND_IP.windowMs,
    });
    if (!ipLimit.ok) {
      const retryAfter = retryAfterSeconds(ipLimit.resetAt);
      return NextResponse.json(
        { error: "درخواست ارسال پیامک بیش از حد مجاز است. بعداً تلاش کنید.", retryAfter },
        { status: 429, headers: { "Retry-After": String(retryAfter) } },
      );
    }

    const body = await req.json().catch(() => ({}));
    const userId = String(body.userId ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const turnstileToken = String(body.turnstileToken ?? "").trim();
    if ((!userId && !email) || (userId && email) || userId.length > 128 || email.length > 254 || (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) {
      return NextResponse.json({ error: "درخواست تأیید معتبر نیست." }, { status: 400 });
    }

    const user = await db.user.findUnique({
      where: userId ? { id: userId } : { email },
      select: { id: true, mobile: true, status: true, mobileVerified: true, emailVerified: true },
    });
    if (!user) {
      // Email recovery must not reveal whether an account exists.
      if (email) {
        return NextResponse.json({
          ok: true,
          message: "اگر حساب واجد شرایطی با این ایمیل وجود داشته باشد، کد به موبایل ثبت‌شده ارسال می‌شود.",
        });
      }
      return NextResponse.json({ error: "حساب قابل تأیید پیدا نشد." }, { status: 404 });
    }
    if (user.status !== "PENDING" && user.status !== "ACTIVE") {
      return NextResponse.json({ error: "این حساب واجد شرایط تأیید موبایل نیست." }, { status: 409 });
    }
    if (user.mobileVerified && user.status === "ACTIVE") {
      return NextResponse.json({ ok: true, alreadyVerified: true, message: "شماره موبایل قبلاً تأیید شده است." });
    }
    if (user.status !== "PENDING" || user.emailVerified) {
      return NextResponse.json({ error: "این حساب واجد شرایط تأیید موبایل نیست." }, { status: 409 });
    }

    const userLimit = rateLimit({
      key: rateLimitKey(user.id, SMS_SEND_USER.label),
      limit: SMS_SEND_USER.limit,
      windowMs: SMS_SEND_USER.windowMs,
    });
    if (!userLimit.ok) {
      const retryAfter = retryAfterSeconds(userLimit.resetAt);
      return NextResponse.json(
        { error: "برای درخواست پیامک جدید بعداً تلاش کنید.", retryAfter },
        { status: 429, headers: { "Retry-After": String(retryAfter) } },
      );
    }

    if (!isSmsIrConfigured()) {
      return NextResponse.json(
        { error: "سرویس پیامک هنوز پیکربندی نشده است. تنظیمات SMS.ir باید تکمیل شود." },
        { status: 503 },
      );
    }

    const normalizedMobile = normalizeSmsIrMobile(user.mobile);
    if (!normalizedMobile) {
      return NextResponse.json(
        { error: "شماره ثبت‌شده برای ارسال پیامک معتبر نیست. شماره موبایل ایران باید با 09 شروع شود." },
        { status: 400 },
      );
    }

    const abuseDecision = await checkSmsSendAbuse({
      mobile: normalizedMobile,
      ip,
      userId: user.id,
      turnstileToken,
    });
    if (!abuseDecision.ok) {
      if (abuseDecision.status === 429) {
        const retryAfter = abuseDecision.retryAfter ?? 120;
        return NextResponse.json(
          { error: "محدودیت امنیتی ارسال پیامک فعال شده است. بعداً تلاش کنید.", retryAfter },
          { status: 429, headers: { "Retry-After": String(retryAfter) } },
        );
      }
      if (abuseDecision.status === 403) {
        return NextResponse.json({ error: "تأیید امنیتی ناموفق بود. دوباره تلاش کنید." }, { status: 403 });
      }
      return NextResponse.json(
        { error: "ارسال پیامک در این محیط غیرفعال است یا تنظیمات امنیتی آن کامل نیست." },
        { status: 503 },
      );
    }

    const latest = await db.verificationCode.findFirst({
      where: { userId: user.id, type: "SMS" },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });
    if (latest && Date.now() - latest.createdAt.getTime() < 60_000) {
      return NextResponse.json(
        { error: "برای ارسال مجدد پیامک، یک دقیقه صبر کنید." },
        { status: 429, headers: { "Retry-After": "60" } },
      );
    }

    const code = String(randomInt(100000, 1000000));
    const codeHash = await hashPassword(code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    const challenge = await db.$transaction(async (tx) => {
      await tx.verificationCode.updateMany({
        where: { userId: user.id, type: { in: ["EMAIL", "SMS"] }, used: false },
        data: { used: true },
      });
      return tx.verificationCode.create({
        data: { userId: user.id, code: codeHash, type: "SMS", expiresAt, used: false },
      });
    });

    try {
      await sendSmsIrVerification(normalizedMobile, code);
    } catch {
      await db.verificationCode.updateMany({
        where: { id: challenge.id, used: false },
        data: { used: true },
      });
      console.error("[auth] SMS.ir verification delivery failed");
      return NextResponse.json(
        { error: "ارسال پیامک انجام نشد. تنظیمات یا اعتبار سرویس SMS.ir را بررسی کنید." },
        { status: 503 },
      );
    }

    return NextResponse.json({
      ok: true,
      channel: "SMS",
      message: "کد تأیید به شماره موبایل ثبت‌شده ارسال شد.",
      mobileLastFour: normalizedMobile.slice(-4),
      expiresInSeconds: 600,
    });
  } catch {
    console.error("[auth] mobile verification request failed");
    return NextResponse.json({ error: "درخواست ارسال کد با خطا مواجه شد." }, { status: 500 });
  }
}
