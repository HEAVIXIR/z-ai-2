import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyPayment } from "@/lib/store-zarinpal";
import { addSubscriptionPeriod } from "@/lib/subscription-period";
import { trackError } from "@/lib/error-tracking";
import { SUBSCRIPTION_CHECKOUT_ENABLED } from "@/lib/subscription-billing-readiness";
import { FEATURED_LISTING_PRICE_TOMAN } from "@/lib/featured-listing-payment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Public provider callback. Authority must match a pending server-created
 * Payment row; price and subscription entitlements are loaded from the DB.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const publicOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL || req.url).origin;
  const paymentId = url.searchParams.get("paymentId") ?? "";
  const authority = url.searchParams.get("Authority") ?? "";
  const status = url.searchParams.get("Status") ?? "";
  const isMock = url.searchParams.get("payment") === "mock";
  const fail = () => NextResponse.redirect(new URL("/account/payments?payment=failed", publicOrigin));
  const success = () => NextResponse.redirect(new URL("/account/payments?payment=success", publicOrigin));

  if (!paymentId || paymentId.length > 128 || !authority || authority.length > 100) return fail();

  try {
    const payment = await db.payment.findUnique({ where: { id: paymentId } });
    if (!payment || !["SUBSCRIPTION", "FEATURED_LISTING"].includes(payment.type) || payment.providerReference !== authority ||
      !["ZARINPAL", "MOCK"].includes(payment.gateway ?? "")) return fail();
    if (payment.status === "PAID") return success();
    // Keep callback settlement behind the same server-owned release gate as
    // checkout creation; pending requests cannot activate while it is off.
    if (!SUBSCRIPTION_CHECKOUT_ENABLED) return fail();
    if (payment.status !== "PENDING") return fail();
    if (payment.gateway === "MOCK" && !isMock) return fail();
    if (payment.gateway !== "MOCK" && isMock) return fail();
    // Reject live pending payments created before the explicit IRT request
    // fix; those requests were interpreted as Rials and undercharged.
    if (payment.gateway !== "MOCK" && payment.currency !== "IRT") {
      await db.payment.updateMany({
        where: { id: payment.id, status: "PENDING", providerReference: authority },
        data: { status: "FAILED" },
      });
      return fail();
    }

    if (payment.type === "FEATURED_LISTING") {
      if (payment.amount !== BigInt(FEATURED_LISTING_PRICE_TOMAN) || payment.currency !== "IRT" || !payment.listingId ||
        payment.subscriptionId || payment.planCode || payment.billingPeriod) return fail();
      if (status !== "OK") {
        await db.payment.updateMany({
          where: { id: payment.id, status: "PENDING", providerReference: authority, type: "FEATURED_LISTING" },
          data: { status: "FAILED" },
        });
        return fail();
      }
      const amount = Number(payment.amount);
      if (!Number.isSafeInteger(amount) || amount !== FEATURED_LISTING_PRICE_TOMAN) return fail();
      const verified = await verifyPayment({ authority, status, amount });
      if (!verified.success || !verified.refId) return fail();

      const now = new Date();
      await db.$transaction(async (tx) => {
        const transitioned = await tx.payment.updateMany({
          where: { id: payment.id, status: "PENDING", providerReference: authority, type: "FEATURED_LISTING" },
          data: { status: "PAID", paidAt: now, trackingCode: verified.refId },
        });
        if (transitioned.count !== 1) throw new Error("FEATURED_LISTING_PAYMENT_CONFLICT");
        const released = await tx.listing.updateMany({
          where: { id: payment.listingId!, sellerId: payment.userId, status: "PENDING_PAYMENT", featured: false },
          data: {
            status: "PENDING",
            featured: true,
            featuredSource: "PAID",
            // The one-month featured period starts at content publication, not payment settlement.
            featuredUntil: null,
          },
        });
        if (released.count !== 1) throw new Error("FEATURED_LISTING_PAYMENT_CONFLICT");
        const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
        await tx.listingQuotaUsage.create({
          data: { sellerId: payment.userId, listingId: payment.listingId!, quotaType: "FEATURED", periodStart },
        });
      });
      const settled = await db.payment.findUnique({ where: { id: payment.id }, select: { status: true } });
      return settled?.status === "PAID" ? success() : fail();
    }

    const [marker, planId, period] = (payment.subscriptionId ?? "").split(":");
    if (marker !== "PLAN" || !planId || !["MONTHLY", "YEARLY"].includes(period)) return fail();
    const plan = await db.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!plan || payment.amount <= 0n || payment.planCode !== plan.code || payment.billingPeriod !== period) return fail();

    if (status !== "OK") {
      await db.payment.updateMany({
        where: { id: payment.id, status: "PENDING", providerReference: authority },
        data: { status: "FAILED" },
      });
      return fail();
    }

    const amount = Number(payment.amount);
    if (!Number.isSafeInteger(amount) || amount <= 0) return fail();
    const verified = await verifyPayment({ authority, status, amount });
    if (!verified.success || !verified.refId) return fail();

    const now = new Date();
    await db.$transaction(async (tx) => {
      const transitioned = await tx.payment.updateMany({
        where: {
          id: payment.id,
          status: "PENDING",
          providerReference: authority,
          type: "SUBSCRIPTION",
        },
        data: { status: "PAID", paidAt: now, trackingCode: verified.refId },
      });
      if (transitioned.count !== 1) return;

      const current = await tx.premiumSubscription.findUnique({ where: { userId: payment.userId } });
      const canExtend = current?.status === "ACTIVE" && current.plan === plan.code &&
        current.expiresAt !== null && current.expiresAt.getTime() > now.getTime();
      const startsAt = canExtend ? current!.expiresAt! : now;
      const anchorDay = canExtend ? current!.startedAt.getUTCDate() : now.getUTCDate();
      const expiresAt = addSubscriptionPeriod(startsAt, period as "MONTHLY" | "YEARLY", anchorDay);

      await tx.premiumSubscription.upsert({
        where: { userId: payment.userId },
        create: {
          userId: payment.userId,
          plan: plan.code,
          status: "ACTIVE",
          startedAt: now,
          expiresAt,
          featuredCredits: plan.featuredCredits,
          analyticsAccess: plan.analyticsAccess,
          aiAssistantAccess: plan.aiAssistantAccess,
          priorityLeads: plan.priorityLeads,
          companyPage: plan.companyPage,
          amount: payment.amount,
          paymentRef: payment.id,
        },
        update: {
          plan: plan.code,
          status: "ACTIVE",
          startedAt: canExtend ? current!.startedAt : now,
          expiresAt,
          featuredCredits: plan.featuredCredits,
          analyticsAccess: plan.analyticsAccess,
          aiAssistantAccess: plan.aiAssistantAccess,
          priorityLeads: plan.priorityLeads,
          companyPage: plan.companyPage,
          amount: payment.amount,
          paymentRef: payment.id,
        },
      });

      // A gateway-confirmed subscription releases its linked listing into
      // the separate moderation queue. Only the payment-gated state moves.
      if (payment.listingId) {
        await tx.listing.updateMany({
          where: { id: payment.listingId, sellerId: payment.userId, status: "PENDING_PAYMENT" },
          data: { status: "PENDING" },
        });
      }
    });

    const finalPayment = await db.payment.findUnique({ where: { id: payment.id }, select: { status: true } });
    return finalPayment?.status === "PAID" ? success() : fail();
  } catch (error) {
    trackError(error, { endpoint: "GET /api/payments/gateway/callback" });
    return NextResponse.redirect(new URL("/account/payments?payment=pending", publicOrigin));
  }
}
