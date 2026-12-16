import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkCsrf } from "@/lib/csrf";
import { requestPayment } from "@/lib/store-zarinpal";
import { trackError } from "@/lib/error-tracking";
import { FEATURED_LISTING_PRICE_TOMAN } from "@/lib/featured-listing-payment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Server-priced, one-time Zarinpal checkout for a seller-owned listing. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!checkCsrf(req)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ error: "Content-Type must be application/json" }, { status: 415 });
  }

  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > 8 * 1024) {
      return NextResponse.json({ error: "Request body too large" }, { status: 413 });
    }
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const input = body as Record<string, unknown>;
    if (Object.keys(input).some((key) => key !== "listingId")) {
      return NextResponse.json({ error: "Unknown payment field" }, { status: 400 });
    }
    const listingId = typeof input.listingId === "string" ? input.listingId.trim() : "";
    const idempotencyKey = req.headers.get("Idempotency-Key")?.trim() ?? "";
    if (!listingId || listingId.length > 128 || idempotencyKey.length < 16 || idempotencyKey.length > 128) {
      return NextResponse.json({ error: "اطلاعات پرداخت معتبر نیست." }, { status: 400 });
    }

    // The mock provider is available only in the isolated browser E2E runtime.
    // Production always requires a valid owner-configured Zarinpal credential.
    const zarinpalSandboxAllowed = process.env.HEAVIX_E2E === "1" && process.env.NODE_ENV !== "production";
    const [listing, settings, prior, pending] = await Promise.all([
      db.listing.findFirst({
        where: { id: listingId, sellerId: user.id },
        select: { id: true, status: true, title: true, featured: true, featuredUntil: true },
      }),
      db.siteSettings.findUnique({
        where: { id: "main" },
        select: { zarinpalEnabled: true, zarinpalMerchantIdEncrypted: true },
      }),
      db.payment.findUnique({ where: { idempotencyKey } }),
      db.payment.findFirst({
        where: { userId: user.id, listingId, type: "FEATURED_LISTING", status: "PENDING" },
        select: { id: true, gateway: true, amount: true, currency: true, status: true, providerReference: true },
      }),
    ]);
    if (!listing) return NextResponse.json({ error: "آگهی متعلق به حساب شما نیست یا یافت نشد." }, { status: 404 });
    if (!["PENDING", "PUBLISHED"].includes(listing.status)) {
      return NextResponse.json({ error: "برای ویژه‌سازی، آگهی باید ثبت و در انتظار بررسی یا منتشر شده باشد." }, { status: 409 });
    }
    if (listing.featured && !listing.featuredUntil) {
      return NextResponse.json({ error: "این آگهی قبلاً ویژه شده و در انتظار انتشار یا بررسی است." }, { status: 409 });
    }


    const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL || req.url).origin;
    const startGateway = async (paymentId: string) => {
      const callback = new URL("/api/payments/gateway/callback", origin);
      callback.searchParams.set("paymentId", paymentId);
      const gateway = await requestPayment({
        amount: Number(FEATURED_LISTING_PRICE_TOMAN),
        currency: "IRT",
        description: `ویژه‌سازی آگهی: ${listing.title.slice(0, 100)}`,
        callbackUrl: callback.toString(),
        mobile: user.mobile ?? undefined,
        sandboxCallback: process.env.HEAVIX_E2E === "1",
      });
      await db.payment.update({
        where: { id: paymentId },
        data: { gateway: gateway.method, providerReference: gateway.authority },
      });
      return gateway;
    };

    if (prior) {
      if (prior.type !== "FEATURED_LISTING" || prior.gateway === "MANUAL" ||
        (prior.gateway !== null && !["ZARINPAL", "MOCK"].includes(prior.gateway)) ||
        prior.userId !== user.id || prior.listingId !== listing.id ||
        prior.amount !== FEATURED_LISTING_PRICE_TOMAN || prior.currency !== "IRT") {
        return NextResponse.json({ error: "Idempotency key is already bound to another payment" }, { status: 409 });
      }
      if (prior.status === "PAID") return NextResponse.json({ ok: true, paid: true, paymentId: prior.id });
      if (prior.status !== "PENDING") {
        return NextResponse.json({ error: "درخواست پرداخت قبلی ناموفق بود؛ دوباره تلاش کنید.", retryable: true }, { status: 409 });
      }
      if (prior.providerReference) {
        const gatewayUrl = prior.gateway === "MOCK"
          ? buildMockCallback(origin, prior.id, prior.providerReference)
          : `https://www.zarinpal.com/pg/StartPay/${encodeURIComponent(prior.providerReference)}`;
        return NextResponse.json({ ok: true, paymentId: prior.id, gatewayUrl, amount: prior.amount.toString(), currency: "IRT" });
      }
      if ((!settings?.zarinpalEnabled || !settings.zarinpalMerchantIdEncrypted) && !zarinpalSandboxAllowed) {
        return NextResponse.json({ error: "زرین‌پال هنوز توسط مدیر پیکربندی نشده است.", code: "ZARINPAL_NOT_CONFIGURED" }, { status: 503 });
      }
      const gateway = await startGateway(prior.id);
      return NextResponse.json({ ok: true, paymentId: prior.id, gatewayUrl: gateway.gatewayUrl, amount: prior.amount.toString(), currency: "IRT" });
    }

    if (pending) {
      if (pending.amount !== FEATURED_LISTING_PRICE_TOMAN || pending.currency !== "IRT") {
        return NextResponse.json({ error: "مبلغ پرداخت ویژه با مبلغ مصوب سازگار نیست." }, { status: 409 });
      }
      if (pending.gateway === "MOCK" || pending.gateway === "ZARINPAL") {
        if (pending.providerReference) {
          const gatewayUrl = pending.gateway === "MOCK"
            ? buildMockCallback(origin, pending.id, pending.providerReference)
            : `https://www.zarinpal.com/pg/StartPay/${encodeURIComponent(pending.providerReference)}`;
          return NextResponse.json({ ok: true, paymentId: pending.id, gatewayUrl, amount: pending.amount.toString(), currency: "IRT" });
        }
        if ((!settings?.zarinpalEnabled || !settings.zarinpalMerchantIdEncrypted) && !zarinpalSandboxAllowed) {
          return NextResponse.json({ error: "زرین‌پال هنوز توسط مدیر پیکربندی نشده است.", code: "ZARINPAL_NOT_CONFIGURED" }, { status: 503 });
        }
        try {
          const gateway = await startGateway(pending.id);
          return NextResponse.json({ ok: true, paymentId: pending.id, gatewayUrl: gateway.gatewayUrl, amount: pending.amount.toString(), currency: "IRT" });
        } catch (error) {
          await db.payment.updateMany({ where: { id: pending.id, status: "PENDING" }, data: { status: "FAILED" } });
          throw error;
        }
      }
      return NextResponse.json({ error: "برای این آگهی یک پرداخت ویژه در انتظار تکمیل است؛ ابتدا همان پرداخت را تعیین تکلیف کنید." }, { status: 409 });
    }

    if ((!settings?.zarinpalEnabled || !settings.zarinpalMerchantIdEncrypted) && !zarinpalSandboxAllowed) {
      return NextResponse.json({ error: "زرین‌پال هنوز توسط مدیر پیکربندی نشده است.", code: "ZARINPAL_NOT_CONFIGURED" }, { status: 503 });
    }

    const payment = await db.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: {
          userId: user.id,
          listingId: listing.id,
          amount: FEATURED_LISTING_PRICE_TOMAN,
          currency: "IRT",
          type: "FEATURED_LISTING",
          status: "PENDING",
          gateway: "ZARINPAL",
          idempotencyKey,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          actorType: "USER",
          action: "payment.zarinpal.featured-listing.created",
          entityType: "Payment",
          entityId: created.id,
          afterJson: JSON.stringify({ listingId, amount: FEATURED_LISTING_PRICE_TOMAN.toString(), currency: "IRT", gateway: "ZARINPAL" }),
          reason: "Seller initiated one-time featured listing checkout",
          ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
          userAgent: req.headers.get("user-agent"),
        },
      });
      return created;
    });

    try {
      const gateway = await startGateway(payment.id);
      return NextResponse.json({
        ok: true,
        paymentId: payment.id,
        gatewayUrl: gateway.gatewayUrl,
        amount: FEATURED_LISTING_PRICE_TOMAN.toString(),
        currency: "IRT",
      });
    } catch (error) {
      await db.payment.updateMany({
        where: { id: payment.id, status: "PENDING" },
        data: { status: "FAILED" },
      });
      throw error;
    }
  } catch (error) {
    trackError(error, { endpoint: "POST /api/payments/featured/create", userId: user.id });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "ایجاد درخواست پرداخت ویژه ناموفق بود.", retryable: true },
      { status: 502 },
    );
  }
}

function buildMockCallback(origin: string, paymentId: string, authority: string) {
  const callback = new URL("/api/payments/gateway/callback", origin);
  callback.searchParams.set("paymentId", paymentId);
  callback.searchParams.set("payment", "mock");
  callback.searchParams.set("Authority", authority);
  callback.searchParams.set("Status", "OK");
  return callback.toString();
}
