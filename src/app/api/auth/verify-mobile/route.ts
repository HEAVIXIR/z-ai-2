import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { toEnDigits } from "@/lib/format";
import { verifyPassword } from "@/lib/password";
import { rateLimit, retryAfterSeconds } from "@/lib/rate-limit";
import { SMS_VERIFY_IP, SMS_VERIFY_USER } from "@/lib/rate-limit-presets";
import { getClientIp, rateLimitKey } from "@/lib/request-context";
import { checkCsrf } from "@/lib/csrf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Consume one SMS challenge and activate only a PENDING account. */
export async function POST(req: Request) {
  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }

  try {
    const ip = getClientIp(req);
    const ipLimit = rateLimit({
      key: rateLimitKey(ip, SMS_VERIFY_IP.label),
      limit: SMS_VERIFY_IP.limit,
      windowMs: SMS_VERIFY_IP.windowMs,
    });
    if (!ipLimit.ok) {
      const retryAfter = retryAfterSeconds(ipLimit.resetAt);
      return NextResponse.json(
        { error: "تعداد تلاش‌های تأیید بیش از حد مجاز است.", retryAfter },
        { status: 429, headers: { "Retry-After": String(retryAfter) } },
      );
    }

    const body = await req.json().catch(() => ({}));
    const userId = String(body.userId ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const code = toEnDigits(String(body.code ?? "").trim());
    if ((!userId && !email) || (userId && email) || userId.length > 128 || email.length > 254 || (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) || !/^\d{6}$/.test(code)) {
      return NextResponse.json({ error: "شناسه حساب یا ایمیل و کد شش‌رقمی الزامی است." }, { status: 400 });
    }

    const user = await db.user.findUnique({
      where: userId ? { id: userId } : { email },
      select: { id: true, status: true, mobileVerified: true },
    });
    if (!user) {
      return NextResponse.json({ error: "کد تأیید نامعتبر یا منقضی شده است." }, { status: 400 });
    }
    if (user.status !== "PENDING" && user.status !== "ACTIVE") {
      return NextResponse.json({ error: "این حساب در وضعیت قابل فعال‌سازی نیست." }, { status: 409 });
    }
    if (user.mobileVerified && user.status === "ACTIVE") {
      return NextResponse.json({ ok: true, alreadyVerified: true, message: "شماره موبایل قبلاً تأیید شده است." });
    }
    if (user.status !== "PENDING") {
      return NextResponse.json({ error: "این حساب در وضعیت قابل فعال‌سازی نیست." }, { status: 409 });
    }

    const userLimit = rateLimit({
      key: rateLimitKey(user.id, SMS_VERIFY_USER.label),
      limit: SMS_VERIFY_USER.limit,
      windowMs: SMS_VERIFY_USER.windowMs,
    });
    if (!userLimit.ok) {
      const retryAfter = retryAfterSeconds(userLimit.resetAt);
      return NextResponse.json(
        { error: "تعداد تلاش‌های تأیید برای این حساب بیش از حد مجاز است.", retryAfter },
        { status: 429, headers: { "Retry-After": String(retryAfter) } },
      );
    }

    const now = new Date();
    const challenge = await db.verificationCode.findFirst({
      where: {
        userId: user.id,
        type: "SMS",
        used: false,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: "desc" },
    });
    if (!challenge || challenge.expiresAt <= now || challenge.used) {
      return NextResponse.json({ error: "کد تأیید نامعتبر یا منقضی شده است." }, { status: 400 });
    }

    const matches = await verifyPassword(code, challenge.code);
    if (!matches) {
      return NextResponse.json({ error: "کد تأیید نامعتبر یا منقضی شده است." }, { status: 400 });
    }

    let activated = false;
    try {
      activated = await db.$transaction(async (tx) => {
        const consumed = await tx.verificationCode.updateMany({
          where: { id: challenge.id, used: false, expiresAt: { gt: new Date() } },
          data: { used: true },
        });
        if (consumed.count !== 1) return false;

        const updated = await tx.user.updateMany({
          where: { id: user.id, status: "PENDING", mobileVerified: false },
          data: { mobileVerified: true, status: "ACTIVE", verificationDeadline: null },
        });
        if (updated.count !== 1) throw new Error("SMS_MOBILE_ACTIVATION_GUARD");
        return true;
      });
    } catch (error) {
      if (error instanceof Error && error.message === "SMS_MOBILE_ACTIVATION_GUARD") {
        return NextResponse.json({ error: "وضعیت حساب اجازه فعال‌سازی نمی‌دهد." }, { status: 409 });
      }
      throw error;
    }

    if (!activated) {
      return NextResponse.json({ error: "کد قبلاً استفاده شده یا منقضی شده است." }, { status: 409 });
    }

    return NextResponse.json({
      ok: true,
      activated: true,
      channel: "SMS",
      message: "شماره موبایل تأیید شد و حساب شما فعال شد.",
    });
  } catch {
    console.error("[auth] mobile verification failed");
    return NextResponse.json({ error: "تأیید شماره موبایل با خطا مواجه شد." }, { status: 500 });
  }
}
