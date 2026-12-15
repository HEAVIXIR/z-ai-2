import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkCsrf } from "@/lib/csrf";
import { FEATURED_LISTING_PRICE_TOMAN } from "@/lib/featured-listing-payment";
import { SUBSCRIPTION_CHECKOUT_DISABLED_MESSAGE, SUBSCRIPTION_CHECKOUT_ENABLED } from "@/lib/subscription-billing-readiness";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Create a server-priced card-transfer payment for a subscription or one featured listing. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!checkCsrf(req)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ error: "Content-Type must be application/json" }, { status: 415 });
  }

  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > 8 * 1024) return NextResponse.json({ error: "Request body too large" }, { status: 413 });
    const body: unknown = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const input = body as Record<string, unknown>;
    if (Object.keys(input).some((key) => !["listingId", "planCode", "billingPeriod", "purpose"].includes(key))) {
      return NextResponse.json({ error: "Unknown payment field" }, { status: 400 });
    }
    if (input.purpose !== undefined && !["FEATURED_LISTING", "SUBSCRIPTION"].includes(String(input.purpose))) {
      return NextResponse.json({ error: "نوع پرداخت معتبر نیست." }, { status: 400 });
    }
    const purpose = input.purpose === "FEATURED_LISTING" ? "FEATURED_LISTING" : "SUBSCRIPTION";
    const listingId = typeof input.listingId === "string" ? input.listingId.trim() : "";
    const idempotencyKey = req.headers.get("Idempotency-Key")?.trim() ?? "";
    if ((purpose === "FEATURED_LISTING" && !listingId) || (listingId && listingId.length > 128) ||
      idempotencyKey.length < 16 || idempotencyKey.length > 128) {
      return NextResponse.json({ error: "اطلاعات پرداخت معتبر نیست." }, { status: 400 });
    }

    const settings = await db.siteSettings.findUnique({
      where: { id: "main" },
      select: { manualPaymentEnabled: true, manualPaymentCardNumber: true, manualPaymentCardholder: true },
    });
    if (!settings?.manualPaymentEnabled || !settings.manualPaymentCardNumber || !settings.manualPaymentCardholder) {
      return NextResponse.json({ error: "پرداخت کارت‌به‌کارت هنوز توسط مدیر پیکربندی نشده است." }, { status: 503 });
    }

    if (purpose === "FEATURED_LISTING") {
      if (input.planCode !== undefined || input.billingPeriod !== undefined) {
        return NextResponse.json({ error: "خرید آگهی ویژه نباید شامل انتخاب اشتراک باشد." }, { status: 400 });
      }
      const [listing, prior] = await Promise.all([
        db.listing.findFirst({
          where: { id: listingId, sellerId: user.id },
          select: { id: true, status: true, featured: true },
        }),
        db.payment.findUnique({ where: { idempotencyKey } }),
      ]);
      if (!listing) return NextResponse.json({ error: "آگهی متعلق به حساب شما نیست یا یافت نشد." }, { status: 404 });
      if (listing.status !== "PENDING_PAYMENT" || listing.featured) {
        return NextResponse.json({ error: "این آگهی در انتظار پرداخت ویژه‌سازی نیست." }, { status: 409 });
      }
      const amount = BigInt(FEATURED_LISTING_PRICE_TOMAN);
      if (prior) {
        if (prior.type !== "FEATURED_LISTING" || prior.gateway !== "MANUAL" ||
          prior.userId !== user.id || prior.listingId !== (listingId || null) || prior.amount !== amount) {
          return NextResponse.json({ error: "کلید تکرار قبلاً برای پرداخت دیگری استفاده شده است." }, { status: 409 });
        }
        return NextResponse.json({
          ok: true, paymentId: prior.id, amount: prior.amount.toString(), currency: "IRT",
          cardNumber: prior.manualCardNumberSnapshot, cardholder: prior.manualCardholderSnapshot, status: prior.status,
        });
      }
      const payment = await db.$transaction(async (tx) => {
        const created = await tx.payment.create({ data: {
          userId: user.id,
          listingId: listing.id,
          subscriptionId: null,
          planCode: null,
          billingPeriod: null,
          amount,
          currency: "IRT",
          type: "FEATURED_LISTING",
          status: "PENDING",
          gateway: "MANUAL",
          idempotencyKey,
          manualCardNumberSnapshot: settings.manualPaymentCardNumber,
          manualCardholderSnapshot: settings.manualPaymentCardholder,
        }});
        await tx.auditLog.create({ data: {
          actorId: user.id, actorType: "USER", action: "payment.manual.featured_listing.created",
          entityType: "Payment", entityId: created.id,
          afterJson: JSON.stringify({ listingId: listing.id, amount: amount.toString(), currency: "IRT", gateway: "MANUAL" }),
          reason: "Seller initiated one-off featured listing card-transfer payment",
          ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
          userAgent: req.headers.get("user-agent"),
        }});
        return created;
      });
      return NextResponse.json({
        ok: true, paymentId: payment.id, amount: amount.toString(), currency: "IRT",
        cardNumber: settings.manualPaymentCardNumber, cardholder: settings.manualPaymentCardholder, status: payment.status,
      });
    }

    if (!SUBSCRIPTION_CHECKOUT_ENABLED) {
      return NextResponse.json({ error: SUBSCRIPTION_CHECKOUT_DISABLED_MESSAGE, code: "SUBSCRIPTION_CHECKOUT_DISABLED" }, { status: 503 });
    }
    const planCode = typeof input.planCode === "string" ? input.planCode.trim().toUpperCase() : "";
    const period = typeof input.billingPeriod === "string" ? input.billingPeriod.toUpperCase() : "";
    if (!/^[A-Z0-9_-]{2,40}$/.test(planCode) || !["MONTHLY", "YEARLY"].includes(period)) {
      return NextResponse.json({ error: "اطلاعات پرداخت معتبر نیست." }, { status: 400 });
    }
    const [listing, plan, prior] = await Promise.all([
      listingId ? db.listing.findFirst({ where: { id: listingId, sellerId: user.id }, select: { id: true, status: true } }) : Promise.resolve(null),
      db.subscriptionPlan.findFirst({ where: { code: planCode, active: true } }),
      db.payment.findUnique({ where: { idempotencyKey } }),
    ]);
    if (listingId && !listing) return NextResponse.json({ error: "آگهی متعلق به حساب شما نیست یا یافت نشد." }, { status: 404 });
    if (listingId && listing?.status !== "PENDING_PAYMENT") return NextResponse.json({ error: "این آگهی در انتظار پرداخت اشتراک نیست." }, { status: 409 });
    if (!plan) return NextResponse.json({ error: "طرح انتخاب‌شده فعال نیست." }, { status: 404 });
    const amount = period === "YEARLY" ? plan.priceYearly : plan.priceMonthly;
    if (amount === null || amount <= 0n || amount > BigInt(Number.MAX_SAFE_INTEGER) || !["IRR", "IRT"].includes(plan.currency)) {
      return NextResponse.json({ error: "مبلغ این طرح برای پرداخت قابل استفاده نیست." }, { status: 422 });
    }
    const subscriptionId = `PLAN:${plan.id}:${period}`;
    if (prior) {
      if (prior.type !== "SUBSCRIPTION" || prior.gateway !== "MANUAL" ||
        prior.planCode !== planCode || prior.billingPeriod !== period ||
        prior.userId !== user.id || prior.listingId !== (listingId || null) ||
        prior.amount !== amount || prior.subscriptionId !== subscriptionId) {
        return NextResponse.json({ error: "کلید تکرار قبلاً برای پرداخت دیگری استفاده شده است." }, { status: 409 });
      }
      return NextResponse.json({
        ok: true, paymentId: prior.id, amount: prior.amount.toString(), currency: "IRT",
        cardNumber: prior.manualCardNumberSnapshot, cardholder: prior.manualCardholderSnapshot, status: prior.status,
      });
    }

    const payment = await db.$transaction(async (tx) => {
      const created = await tx.payment.create({ data: {
        userId: user.id, listingId: listingId || null, subscriptionId, planCode, billingPeriod: period,
        amount, currency: "IRT", type: "SUBSCRIPTION", status: "PENDING", gateway: "MANUAL", idempotencyKey,
        manualCardNumberSnapshot: settings.manualPaymentCardNumber,
        manualCardholderSnapshot: settings.manualPaymentCardholder,
      }});
      await tx.auditLog.create({ data: {
        actorId: user.id, actorType: "USER", action: "payment.manual.subscription.created",
        entityType: "Payment", entityId: created.id,
        afterJson: JSON.stringify({ listingId, planCode, billingPeriod: period, amount: amount.toString(), gateway: "MANUAL" }),
        reason: "Seller initiated card-transfer subscription checkout",
        ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        userAgent: req.headers.get("user-agent"),
      }});
      return created;
    });
    return NextResponse.json({
      ok: true, paymentId: payment.id, amount: amount.toString(), currency: "IRT",
      cardNumber: settings.manualPaymentCardNumber, cardholder: settings.manualPaymentCardholder, status: payment.status,
    });
  } catch (error) {
    console.error("[manual-payment] create failed", { message: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "ایجاد درخواست کارت‌به‌کارت ناموفق بود." }, { status: 500 });
  }
}
