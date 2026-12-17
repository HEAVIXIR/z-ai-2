import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { decryptPaymentSecret } from "@/lib/payment-gateway-secrets";

/**
 * HEAVIX marketplace/store Zarinpal adapter.
 * Provider credentials are read from owner-managed settings at runtime.
 * Environment configuration remains a backwards-compatible fallback for
 * existing store flows; no merchant identifier is embedded in source.
 */
const API_BASE = "https://api.zarinpal.com/pg/v4/payment";
const START_PAY = "https://www.zarinpal.com/pg/StartPay/";

async function merchantConfiguration(): Promise<{ merchantId: string; enabled: boolean }> {
  // Never contact the live payment provider from an isolated E2E runtime,
  // even if CI happens to expose a merchant credential.
  if (process.env.HEAVIX_E2E === "1" && process.env.NODE_ENV !== "production") {
    return { merchantId: "", enabled: false };
  }
  const settings = await db.siteSettings.findUnique({
    where: { id: "main" },
    select: { zarinpalEnabled: true, zarinpalMerchantIdEncrypted: true },
  });
  if (settings?.zarinpalEnabled && settings.zarinpalMerchantIdEncrypted) {
    return { merchantId: await decryptPaymentSecret(settings.zarinpalMerchantIdEncrypted), enabled: true };
  }
  const fallback = process.env.ZARINPAL_MERCHANT_ID || "";
  return { merchantId: fallback, enabled: !!fallback };
}

export interface GatewayRequest {
  amount: number;
  currency?: "IRR" | "IRT";
  description: string;
  callbackUrl: string;
  mobile?: string;
  orderNumber?: string;
  sandboxCallback?: boolean;
}
export interface GatewayRequestResult {
  authority: string;
  gatewayUrl: string;
  method: "ZARINPAL" | "MOCK";
}
export interface GatewayVerify {
  authority: string;
  status: string;
  /** Amount in the persisted marketplace unit; IRT means Toman. */
  amount: number;
  currency?: "IRR" | "IRT";
}

/** Convert a Toman amount to the Rial integer required by bank gateways. */
export function toGatewayRialAmount(amount: number, currency: "IRR" | "IRT" = "IRR"): number {
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("مبلغ پرداخت نامعتبر است.");
  }
  const rialAmount = currency === "IRT" ? amount * 10 : amount;
  if (!Number.isSafeInteger(rialAmount)) {
    throw new Error("مبلغ پس از تبدیل به ریال از محدوده مجاز درگاه خارج است.");
  }
  return rialAmount;
}
export interface GatewayVerifyResult {
  refId: string | null;
  success: boolean;
}

export async function requestPayment(opts: GatewayRequest): Promise<GatewayRequestResult> {
  const { merchantId, enabled } = await merchantConfiguration();
  const sandbox = !enabled && (process.env.NODE_ENV !== "production" || process.env.HEAVIX_ENV === "preview");
  if (!enabled && !sandbox) throw new Error("زرین‌پال هنوز توسط مدیر پیکربندی نشده است.");
  if (sandbox) {
    const authority = `MOCK-${Date.now()}-${randomBytes(16).toString("hex")}`;
    let gatewayUrl = `/store?payment=mock&Authority=${authority}&Amount=${opts.amount}`;
    if (opts.sandboxCallback) {
      const callback = new URL(opts.callbackUrl);
      callback.searchParams.set("payment", "mock");
      callback.searchParams.set("Authority", authority);
      callback.searchParams.set("Status", "OK");
      gatewayUrl = callback.toString();
    }
    return { authority, gatewayUrl, method: "MOCK" };
  }

  const providerAmount = toGatewayRialAmount(opts.amount, opts.currency ?? "IRR");
  const body = {
    merchant_id: merchantId,
    amount: providerAmount,
    currency: "IRR",
    description: opts.description,
    callback_url: opts.callbackUrl,
    mobile: opts.mobile,
    ...(opts.orderNumber ? { order_id: opts.orderNumber } : {}),
  };
  const res = await fetch(`${API_BASE}/request.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  const authority = data?.data?.authority;
  if (!res.ok || !authority) {
    throw new Error(data?.errors?.message || "درخواست اتصال به زرین‌پال ناموفق بود؛ شناسه پذیرنده را بررسی کنید.");
  }
  return { authority, gatewayUrl: `${START_PAY}${authority}`, method: "ZARINPAL" };
}

export async function verifyPayment(opts: GatewayVerify): Promise<GatewayVerifyResult> {
  const { merchantId, enabled } = await merchantConfiguration();
  const sandbox = !enabled && (process.env.NODE_ENV !== "production" || process.env.HEAVIX_ENV === "preview");
  if (!enabled && !sandbox) return { refId: null, success: false };
  if (sandbox) return { refId: `MOCK-REF-${Date.now()}`, success: opts.status === "OK" };

  const providerAmount = toGatewayRialAmount(opts.amount, opts.currency ?? "IRR");
  const res = await fetch(`${API_BASE}/verify.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ merchant_id: merchantId, amount: providerAmount, authority: opts.authority }),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  const refId = data?.data?.ref_id;
  const code = data?.data?.code;
  return { refId: refId ? String(refId) : null, success: code === 100 || code === 200 };
}
