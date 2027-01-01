import { createHmac } from "node:crypto";
import { db } from "@/lib/db";

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const SMS_SEND_ACTION = "sms_send";

type TurnstileResult = { success?: boolean; hostname?: string; action?: string };
type CounterRow = { count: number; resetAt: Date };

export type SmsAbuseDecision =
  | { ok: true }
  | { ok: false; status: 403 | 429 | 503; reason: "disabled" | "turnstile" | "rate_limited" | "configuration"; retryAfter?: number };

function hmacTag(secret: string, scope: string, value: string): string {
  return createHmac("sha256", secret).update("heavix:sms-abuse:v1:" + scope + ":" + value).digest("hex");
}

function retryAfter(resetAt: Date, now: number): number {
  return Math.max(1, Math.ceil((resetAt.getTime() - now) / 1000));
}

async function validateTurnstile(token: string, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim() ?? "";
  const expectedHosts = (process.env.TURNSTILE_EXPECTED_HOSTNAMES ?? "")
    .split(",").map((host) => host.trim().toLowerCase()).filter(Boolean);
  if (!secret || expectedHosts.length === 0 || !token || token.length > 2048) return false;

  const form = new URLSearchParams({ secret, response: token });
  if (ip && ip !== "unknown") form.set("remoteip", ip);
  try {
    const response = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return false;
    const result = (await response.json()) as TurnstileResult;
    const hostname = result.hostname?.toLowerCase() ?? "";
    return result.success === true && result.action === SMS_SEND_ACTION && expectedHosts.includes(hostname);
  } catch {
    return false;
  }
}

function logDecision(outcome: "allowed" | "denied", reason: string, tags: {
  phone: string; ip: string; account: string;
}): void {
  // Only keyed pseudonymous identifiers and bounded event labels are logged.
  // Never log OTPs, raw phone/IP/account identifiers, provider payloads or API keys.
  console.info("[sms-abuse]", JSON.stringify({
    event: "sms.send", outcome, reason, at: new Date().toISOString(),
    phoneTag: tags.phone, ipTag: tags.ip, accountTag: tags.account,
  }));
}

/** PostgreSQL atomic UPSERT counters shared by all Worker instances. */
export async function checkSmsSendAbuse(input: {
  mobile: string; ip: string; userId: string; turnstileToken: string;
}): Promise<SmsAbuseDecision> {
  if (process.env.SMSIR_SEND_ENABLED !== "true" || process.env.HEAVIX_ENV !== "preview") {
    return { ok: false, status: 503, reason: "disabled" };
  }

  const hmacSecret = process.env.SMS_ABUSE_HMAC_SECRET?.trim() ?? "";
  if (!hmacSecret || !process.env.TURNSTILE_SECRET_KEY?.trim() ||
      !(process.env.TURNSTILE_EXPECTED_HOSTNAMES ?? "").trim()) {
    return { ok: false, status: 503, reason: "configuration" };
  }

  const now = Date.now();
  const tags = {
    phone: hmacTag(hmacSecret, "phone", input.mobile),
    ip: hmacTag(hmacSecret, "ip", input.ip),
    account: hmacTag(hmacSecret, "account", input.userId),
  };
  if (!(await validateTurnstile(input.turnstileToken, input.ip))) {
    logDecision("denied", "turnstile", tags);
    return { ok: false, status: 403, reason: "turnstile" };
  }

  const nextUtcMidnight = new Date(now);
  nextUtcMidnight.setUTCHours(24, 0, 0, 0);
  const buckets = [
    { key: "sms:v1:phone:2m:" + tags.phone, limit: 1, windowMs: 2 * 60_000 },
    { key: "sms:v1:phone:1h:" + tags.phone, limit: 3, windowMs: 60 * 60_000 },
    { key: "sms:v1:phone:1d:" + tags.phone, limit: 5, windowMs: 24 * 60 * 60_000 },
    { key: "sms:v1:ip:1h:" + tags.ip, limit: 10, windowMs: 60 * 60_000 },
    { key: "sms:v1:ip:1d:" + tags.ip, limit: 30, windowMs: 24 * 60 * 60_000 },
    { key: "sms:v1:account:1h:" + tags.account, limit: 3, windowMs: 60 * 60_000 },
  ];

  let deniedUntil = 0;
  await db.$transaction(async (tx) => {
    for (const bucket of buckets) {
      const resetAt = "resetAt" in bucket ? bucket.resetAt : new Date(now + bucket.windowMs);
      const rows = await tx.$queryRaw<CounterRow[]>`
        INSERT INTO "SmsAbuseCounter" ("key", "count", "resetAt", "createdAt", "updatedAt")
        VALUES (${bucket.key}, 1, ${resetAt}, NOW(), NOW())
        ON CONFLICT ("key") DO UPDATE SET
          "count" = CASE WHEN "SmsAbuseCounter"."resetAt" <= NOW()
            THEN 1 ELSE "SmsAbuseCounter"."count" + 1 END,
          "resetAt" = CASE WHEN "SmsAbuseCounter"."resetAt" <= NOW()
            THEN EXCLUDED."resetAt" ELSE "SmsAbuseCounter"."resetAt" END,
          "updatedAt" = NOW()
        RETURNING "count", "resetAt"
      `;
      if (rows[0] && rows[0].count > bucket.limit) {
        deniedUntil = Math.max(deniedUntil, rows[0].resetAt.getTime());
      }
    }
    // Count against the Preview-wide daily ceiling only when all identity buckets passed.
    if (deniedUntil === 0) {
      const globalRows = await tx.$queryRaw<CounterRow[]>`
        INSERT INTO "SmsAbuseCounter" ("key", "count", "resetAt", "createdAt", "updatedAt")
        VALUES (${"sms:v1:preview:global:1d"}, 1, ${nextUtcMidnight}, NOW(), NOW())
        ON CONFLICT ("key") DO UPDATE SET
          "count" = CASE WHEN "SmsAbuseCounter"."resetAt" <= NOW()
            THEN 1 ELSE "SmsAbuseCounter"."count" + 1 END,
          "resetAt" = CASE WHEN "SmsAbuseCounter"."resetAt" <= NOW()
            THEN EXCLUDED."resetAt" ELSE "SmsAbuseCounter"."resetAt" END,
          "updatedAt" = NOW()
        RETURNING "count", "resetAt"
      `;
      if (globalRows[0] && globalRows[0].count > 20) {
        deniedUntil = Math.max(deniedUntil, globalRows[0].resetAt.getTime());
      }
    }
    await tx.$executeRaw`
      DELETE FROM "SmsAbuseCounter"
      WHERE "key" IN (
        SELECT "key" FROM "SmsAbuseCounter"
        WHERE "resetAt" < NOW() - INTERVAL '2 days'
        ORDER BY "resetAt" LIMIT 50
      )
    `;
  });

  if (deniedUntil > now) {
    logDecision("denied", "rate_limited", tags);
    return { ok: false, status: 429, reason: "rate_limited", retryAfter: retryAfter(new Date(deniedUntil), now) };
  }
  logDecision("allowed", "within_limits", tags);
  return { ok: true };
}
