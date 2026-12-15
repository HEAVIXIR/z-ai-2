import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkCsrf } from "@/lib/csrf";
import { requestPayment } from "@/lib/store-zarinpal";
import { trackError } from "@/lib/error-tracking";
import { SUBSCRIPTION_CHECKOUT_DISABLED_MESSAGE, SUBSCRIPTION_CHECKOUT_ENABLED } from "@/lib/subscription-billing-readiness";
import { FEATURED_LISTING_PRICE_TOMAN } from "@/lib/featured-listing-payment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/payments/create
 * Server-priced Marketplace subscription checkout.
 * The client may select only an active plan and billing term; amount and
 * entitlements are always read from SubscriptionPlan on the server.
 */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!checkCsrf(req)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ error: "Content-Type must be application/json" }, { status: 415 });
  }

  // Apply the server-owned release gate before any Payment row or gateway call.
  if (!SUBSCRIPTION_CHECKOUT_ENABLED) {
    return NextResponse.json({
      error: SUBSCRIPTION_CHECKOUT_DISABLED_MESSAGE,
      code: "SUBSCRIPTION_CHECKOUT_DISABLED",
    }, { status: 503 });
  }

  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > 8 * 1024) {
      return NextResponse.json({ error: "Request body too large" }, { status: 413 });
    }
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Request body must be an object" }, { status: 400 });
    }
    const input = body as Record<string, unknown>;
    if (Object.keys(input).some((key) => !["planCode", "billingPeriod", "listingId", "purpose"].includes(key))) {
      return NextResponse.json({ error: "Unknown checkout field" }, { status: 400 });
    }

    const purpose = input.purpose === "FEATURED_LISTING" ? "FEATURED_LISTING" : "SUBSCRIPTION";
    const listingId = typeof input.listingId === "string" ? input.listingId.trim() : "";
    const idempotencyKey = req.headers.get("Idempotency-Key")?.trim() ?? "";
    if (idempotencyKey.length < 16 || idempotencyKey.length > 128) {
      return NextResponse.json({ error: "A valid Idempotency-Key header is required" }, { status: 400 });
    }

    if (purpose === "FEATURED_LISTING") {
      if (!listingId || listingId.length > 128 || input.planCode !== undefined || input.billingPeriod !== undefined) {
        return NextResponse.json({ error: "Invalid featured listing checkout" }, { status: 400 });
      }
      const [settings, listing, existing] = await Promise.all([
        db.siteSettings.findUnique({ where: { id: "main" }, select: { zarinpalEnabled: true, zarinpalMerchantIdEncrypted: true } }),
        db.listing.findFirst({ where: { id: listingId, sellerId: user.id }, select: { id: true, status: true, featured: true } }),
        db.payment.findUnique({ where: { idempotencyKey } }),
      ]);
      if (!settings?.zarinpalEnabled || !settings.zarinpalMerchantIdEncrypted) {
        return NextResponse.json({ error: "زرین‌پال هنوز توسط مدیر پیکربندی نشده است.", code: "ZARINPAL_NOT_CONFIGURED" }, { status: 503 });
      }
      if (!listing) return NextResponse.json({ error: "آگهی متعلق به حساب شما نیست یا یافت نشد." }, { status: 404 });
      if (listing.status !== "PENDING_PAYMENT" || listing.featured) {
        return NextResponse.json({ error: "این آگهی در انتظار پرداخت ویژه‌سازی نیست." }, { status: 409 });
      }
      const amount = BigInt(FEATURED_LISTING_PRICE_TOMAN);
      const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL || req.url).origin;
      const startFeaturedGateway = async (paymentId: string) => {
        const callback = new URL("/api/payments/gateway/callback", origin);
        callback.searchParams.set("paymentId", paymentId);
        const gateway = await requestPayment({
          amount: Number(amount), currency: "IRT",
          description: "ویژه‌سازی یک آگهی در هویکس",
          callbackUrl: callback.toString(), mobile: user.mobile ?? undefined, sandboxCallback: true,
        });
        await db.payment.update({ where: { id: paymentId }, data: { gateway: gateway.method, providerReference: gateway.authority } });
        return gateway;
      };
      if (existing) {
        if (existing.type !== "FEATURED_LISTING" || existing.gateway === "MANUAL" ||
          existing.userId !== user.id || existing.listingId !== listing.id || existing.amount !== amount) {
          return NextResponse.json({ error: "Idempotency key conflict" }, { status: 409 });
        }
        if (existing.status === "PAID") return NextResponse.json({ ok: true, paid: true, paymentId: existing.id });
        if (existing.status !== "PENDING") {
          return NextResponse.json({ error: "درخواست پرداخت قبلی ناموفق بود؛ دوباره تلاش کنید.", retryable: true }, { status: 409 });
        }
        if (existing.providerReference) {
          const gatewayUrl = existing.gateway === "MOCK"
            ? buildMockCallback(origin, existing.id, existing.providerReference)
            : `https://www.zarinpal.com/pg/StartPay/${encodeURIComponent(existing.providerReference)}`;
          return NextResponse.json({ ok: true, paymentId: existing.id, gatewayUrl, amount: existing.amount.toString() });
        }
        const gateway = await startFeaturedGateway(existing.id);
        return NextResponse.json({ ok: true, paymentId: existing.id, gatewayUrl: gateway.gatewayUrl, amount: existing.amount.toString(), currency: "IRT" });
      }
      const payment = await db.payment.create({ data: {
        userId: user.id, listingId: listing.id, subscriptionId: null, planCode: null, billingPeriod: null,
        amount, currency: "IRT", type: "FEATURED_LISTING", status: "PENDING",
        gateway: "ZARINPAL", idempotencyKey,
      }});
      try {
        const gateway = await startFeaturedGateway(payment.id);
        return NextResponse.json({ ok: true, paymentId: payment.id, gatewayUrl: gateway.gatewayUrl, amount: amount.toString(), currency: "IRT" });
      } catch (error) {
        await db.payment.updateMany({ where: { id: payment.id, status: "PENDING" }, data: { status: "FAILED" } });
        throw error;
      }
    }

    const planCode = typeof input.planCode === "string" ? input.planCode.trim().toUpperCase() : "";
    const billingPeriod = typeof input.billingPeriod === "string" ? input.billingPeriod.toUpperCase() : "";
    const listingId = typeof input.listingId === "string" ? input.listingId.trim() : "";
    if (!/^[A-Z0-9_-]{2,40}$/.test(planCode) || !["MONTHLY", "YEARLY"].includes(billingPeriod) ||
      (input.listingId !== undefined && (!listingId || listingId.length > 128))) {
      return NextResponse.json({ error: "Invalid plan or billing period" }, { status: 400 });
    }
    const idempotencyKey = req.headers.get("Idempotency-Key")?.trim() ?? "";
    if (idempotencyKey.length < 16 || idempotencyKey.length > 128) {
      return NextResponse.json({ error: "A valid Idempotency-Key header is required" }, { status: 400 });
    }

    const [plan, settings, listing] = await Promise.all([
      db.subscriptionPlan.findFirst({ where: { code: planCode, active: true } }),
      db.siteSettings.findUnique({ where: { id: "main" }, select: { zarinpalEnabled: true, zarinpalMerchantIdEncrypted: true } }),
      listingId ? db.listing.findFirst({ where: { id: listingId, sellerId: user.id }, select: { id: true, status: true } }) : Promise.resolve(null),
    ]);
    if (!settings?.zarinpalEnabled || !settings.zarinpalMerchantIdEncrypted) {
      return NextResponse.json({ error: "زرین‌پال هنوز توسط مدیر پیکربندی نشده است.", code: "ZARINPAL_NOT_CONFIGURED" }, { status: 503 });
    }
    if (listingId && !listing) return NextResponse.json({ error: "آگهی متعلق به حساب شما نیست یا یافت نشد." }, { status: 404 });
    if (listingId && listing?.status !== "PENDING_PAYMENT") {
      return NextResponse.json({ error: "این آگهی در انتظار پرداخت اشتراک نیست." }, { status: 409 });
    }
    if (!plan) return NextResponse.json({ error: "طرح انتخاب‌شده فعال نیست" }, { status: 404 });
    const amount = billingPeriod === "YEARLY" ? plan.priceYearly : plan.priceMonthly;
    if (amount === null || amount <= 0n) {
      return NextResponse.json({ error: "این طرح نیاز به پرداخت آنلاین ندارد" }, { status: 400 });
    }
    // The approved subscription catalogue is priced in Tomans. Legacy plan
    // rows may still carry the old IRR marker; normalize both supported values
    // to IRT at checkout and never send a Toman amount as default Rial.
    if (!["IRR", "IRT"].includes(plan.currency) || amount > BigInt(Number.MAX_SAFE_INTEGER)) {
      return NextResponse.json({ error: "واحد پول یا مبلغ این طرح برای درگاه پشتیبانی نمی‌شود" }, { status: 422 });
    }

    const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL || req.url).origin;
    const existing = await db.payment.findUnique({ where: { idempotencyKey } });
    const expectedSubscriptionId = `PLAN:${plan.id}:${billingPeriod}`;
    const description = `اشتراک ${plan.nameFa} هویکس - ${billingPeriod === "YEARLY" ? "سالانه" : "ماهانه"}`;
    const startGateway = async (paymentId: string) => {
      const callback = new URL("/api/payments/gateway/callback", origin);
      callback.searchParams.set("paymentId", paymentId);
      const gateway = await requestPayment({
        amount: Number(amount),
        currency: "IRT",
        description,
        callbackUrl: callback.toString(),
        mobile: user.mobile ?? undefined,
        sandboxCallback: true,
      });
      await db.payment.update({
        where: { id: paymentId },
        data: { gateway: gateway.method, providerReference: gateway.authority },
      });
      return gateway;
    };

    if (existing) {
      if (existing.type !== "SUBSCRIPTION" || existing.gateway === "MANUAL" ||
        (existing.gateway !== null && !["ZARINPAL", "MOCK"].includes(existing.gateway))) {
        return NextResponse.json({ error: "Idempotency key is already bound to another payment method" }, { status: 409 });
      }
      if (existing.userId !== user.id) return NextResponse.json({ error: "Idempotency key conflict" }, { status: 409 });
      if (existing.subscriptionId !== expectedSubscriptionId || existing.amount !== amount ||
        (listingId && existing.listingId !== listingId)) {
        return NextResponse.json({ error: "Idempotency key belongs to a different plan or billing period" }, { status: 409 });
      }
      if (existing.status === "PAID") {
        return NextResponse.json({ ok: true, paid: true, paymentId: existing.id });
      }
      // A pre-fix live request with currency=IRR was charged in Rials even
      // though the plan price is in Tomans. Never grant a subscription from it.
      if (existing.status === "PENDING" && existing.gateway !== "MOCK" && existing.currency !== "IRT") {
        await db.payment.updateMany({
          where: { id: existing.id, status: "PENDING" },
          data: { status: "FAILED" },
        });
        return NextResponse.json({
          error: "درخواست پرداخت قبلی با واحد پول قدیمی ثبت شده است؛ لطفاً دوباره اقدام کنید.",
          retryable: true,
        }, { status: 409 });
      }
      if (existing.status !== "PENDING") {
        return NextResponse.json({
          error: "درخواست پرداخت قبلی ناموفق بود؛ برای تلاش مجدد دوباره ثبت کنید.",
          retryable: existing.status === "FAILED",
        }, { status: 409 });
      }
      if (existing.providerReference) {
        const authority = existing.providerReference;
        const gatewayUrl = existing.gateway === "MOCK"
          ? buildMockCallback(origin, existing.id, authority)
          : `https://www.zarinpal.com/pg/StartPay/${encodeURIComponent(authority)}`;
        return NextResponse.json({ ok: true, paymentId: existing.id, gatewayUrl, amount: existing.amount.toString() });
      }
      try {
        const gateway = await startGateway(existing.id);
        return NextResponse.json({
          ok: true,
          paymentId: existing.id,
          gatewayUrl: gateway.gatewayUrl,
          amount: existing.amount.toString(),
          currency: "IRT",
        });
      } catch (error) {
        await db.payment.updateMany({
          where: { id: existing.id, status: "PENDING" },
          data: { status: "FAILED" },
        });
        throw error;
      }
    }

    const payment = await db.payment.create({
      data: {
        userId: user.id,
        subscriptionId: expectedSubscriptionId,
        amount,
        currency: "IRT",
        type: "SUBSCRIPTION",
        status: "PENDING",
        gateway: "ZARINPAL",
        listingId: listingId || null,
        planCode,
        billingPeriod,
        idempotencyKey,
      },
    });

    try {
      const gateway = await startGateway(payment.id);
      return NextResponse.json({
        ok: true,
        paymentId: payment.id,
        gatewayUrl: gateway.gatewayUrl,
        amount: amount.toString(),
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
    trackError(error, { endpoint: "POST /api/payments/create", userId: user.id });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "ایجاد درخواست پرداخت ناموفق بود.", retryable: true },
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
