import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/authorization";
import { checkCsrf } from "@/lib/csrf";
import { trackError } from "@/lib/error-tracking";
import { activateFeaturedListing } from "@/lib/featured-listing-payment";
import { addSubscriptionPeriod } from "@/lib/subscription-period";
import { SUBSCRIPTION_CHECKOUT_DISABLED_MESSAGE, SUBSCRIPTION_CHECKOUT_ENABLED } from "@/lib/subscription-billing-readiness";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = new Set(["PAID", "FAILED"]);
const MAX_TRACKING_CODE_LENGTH = 100;
const MAX_REASON_LENGTH = 500;

class PaymentNotFoundError extends Error {}
class PaymentStateConflictError extends Error {}
class SubscriptionCheckoutDisabledError extends Error {}

/**
 * POST /api/payments/[id]/verify
 *
 * Privileged manual reconciliation only. This is NOT a public gateway
 * callback. Gateway callbacks must use provider-side verification.
 *
 * Financial invariants:
 * - Only PENDING payments may transition through this endpoint.
 * - PAID + audit record commit atomically for non-subscription payments.
 * - Subscription payments fail closed until canonical amount/term snapshots exist.
 * - Conditional updateMany is the authoritative concurrency/CAS guard.
 * - Refunds are unavailable until an evidence-backed refund workflow exists.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await requirePermission(user.id, "payment.manage");
  } catch {
    return NextResponse.json(
      { error: "Forbidden: requires 'payment.manage' permission" },
      { status: 403 },
    );
  }

  try {
    const { id } = await params;
    if (!id || id.length > 128) {
      return NextResponse.json({ error: "Invalid payment id" }, { status: 400 });
    }

    if (!checkCsrf(req)) {
      return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
    }
    if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
      return NextResponse.json({ error: "Content-Type must be application/json" }, { status: 415 });
    }
    const rawBody = await req.text();
    if (new TextEncoder().encode(rawBody).byteLength > 8 * 1024) {
      return NextResponse.json({ error: "Request body too large" }, { status: 413 });
    }
    let payload: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json({ error: "Request body must be an object" }, { status: 400 });
      }
      payload = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    const allowedFields = new Set(["status", "trackingCode", "reason"]);
    if (Object.keys(payload).some((key) => !allowedFields.has(key))) {
      return NextResponse.json({ error: "Unknown payment verification field" }, { status: 400 });
    }
    const status = typeof payload.status === "string" ? payload.status.toUpperCase() : "";
    if (!ALLOWED_STATUSES.has(status)) {
      return NextResponse.json(
        { error: "status must be PAID or FAILED; refunds are currently unavailable pending evidence-backed reconciliation" },
        { status: 400 },
      );
    }

    if (
      payload.trackingCode !== undefined &&
      payload.trackingCode !== null &&
      typeof payload.trackingCode !== "string"
    ) {
      return NextResponse.json({ error: "trackingCode must be a string" }, { status: 400 });
    }
    const trackingCode =
      payload.trackingCode === undefined || payload.trackingCode === null
        ? undefined
        : payload.trackingCode.trim();
    if (trackingCode !== undefined && trackingCode.length > MAX_TRACKING_CODE_LENGTH) {
      return NextResponse.json({ error: "trackingCode is too long" }, { status: 400 });
    }

    if (typeof payload.reason !== "string") {
      return NextResponse.json({ error: "reason must be a string" }, { status: 400 });
    }
    const reason = payload.reason.trim();
    if (reason.length < 5 || reason.length > MAX_REASON_LENGTH) {
      return NextResponse.json({ error: "A reason of 5–500 characters is required" }, { status: 400 });
    }

    const result = await db.$transaction(async (tx) => {
      const before = await tx.payment.findUnique({ where: { id } });
      if (!before) throw new PaymentNotFoundError("Payment not found");
      if (status === "PAID" && before.type === "SUBSCRIPTION" && !SUBSCRIPTION_CHECKOUT_ENABLED) {
        throw new SubscriptionCheckoutDisabledError(SUBSCRIPTION_CHECKOUT_DISABLED_MESSAGE);
      }
      if (before.status !== "PENDING") {
        throw new PaymentStateConflictError(
          `Payment cannot transition from ${before.status}; only PENDING is eligible`,
        );
      }
      if (before.type === "FEATURED_LISTING" && before.gateway !== "MANUAL") {
        throw new PaymentStateConflictError(
          "Only card-transfer featured listing payments can be manually reconciled.",
        );
      }

      let subscriptionPlan: Awaited<ReturnType<typeof tx.subscriptionPlan.findUnique>> = null;
      let subscriptionPeriod: "MONTHLY" | "YEARLY" | null = null;
      if (status === "PAID" && before.type === "SUBSCRIPTION") {
        if (before.gateway !== "MANUAL") {
          throw new PaymentStateConflictError("Only card-transfer subscription payments can be manually reconciled.");
        }
        const [marker, planId, period] = (before.subscriptionId ?? "").split(":");
        if (marker !== "PLAN" || !planId || !["MONTHLY", "YEARLY"].includes(period)) {
          throw new PaymentStateConflictError("Subscription payment snapshot is incomplete.");
        }
        subscriptionPeriod = period as "MONTHLY" | "YEARLY";
        subscriptionPlan = await tx.subscriptionPlan.findUnique({ where: { id: planId } });
        const expectedAmount = subscriptionPeriod === "YEARLY"
          ? subscriptionPlan?.priceYearly
          : subscriptionPlan?.priceMonthly;
        if (
          !subscriptionPlan?.active ||
          subscriptionPlan.code !== before.planCode ||
          before.billingPeriod !== subscriptionPeriod ||
          before.amount !== expectedAmount ||
          before.currency !== "IRT" ||
          subscriptionPlan.currency !== "IRT"
        ) {
          throw new PaymentStateConflictError("Subscription payment amount or plan snapshot does not match the active catalogue.");
        }
      }

      const paidAt = status === "PAID" ? new Date() : null;
      const transition = await tx.payment.updateMany({
        where: { id, status: "PENDING" },
        data: {
          status,
          ...(paidAt ? { paidAt } : {}),
          ...(trackingCode !== undefined ? { trackingCode } : {}),
        },
      });
      if (transition.count !== 1) {
        throw new PaymentStateConflictError("Payment was changed by another request");
      }

      if (status === "PAID" && before.type === "FEATURED_LISTING") {
        await activateFeaturedListing(tx, before, paidAt ?? new Date());
      }

      if (status === "PAID" && before.type === "SUBSCRIPTION" && subscriptionPlan && subscriptionPeriod) {
        const now = paidAt ?? new Date();
        const current = await tx.premiumSubscription.findUnique({ where: { userId: before.userId } });
        const canExtend = current?.status === "ACTIVE" && current.plan === subscriptionPlan.code &&
          current.expiresAt !== null && current.expiresAt.getTime() > now.getTime();
        const startsAt = canExtend ? current!.expiresAt! : now;
        const anchorDay = canExtend ? current!.startedAt.getUTCDate() : now.getUTCDate();
        const expiresAt = addSubscriptionPeriod(startsAt, subscriptionPeriod, anchorDay);
        await tx.premiumSubscription.upsert({
          where: { userId: before.userId },
          create: {
            userId: before.userId,
            plan: subscriptionPlan.code,
            status: "ACTIVE",
            startedAt: now,
            expiresAt,
            featuredCredits: subscriptionPlan.featuredCredits,
            analyticsAccess: subscriptionPlan.analyticsAccess,
            aiAssistantAccess: subscriptionPlan.aiAssistantAccess,
            priorityLeads: subscriptionPlan.priorityLeads,
            companyPage: subscriptionPlan.companyPage,
            amount: before.amount,
            paymentRef: before.id,
          },
          update: {
            plan: subscriptionPlan.code,
            status: "ACTIVE",
            startedAt: canExtend ? current!.startedAt : now,
            expiresAt,
            featuredCredits: subscriptionPlan.featuredCredits,
            analyticsAccess: subscriptionPlan.analyticsAccess,
            aiAssistantAccess: subscriptionPlan.aiAssistantAccess,
            priorityLeads: subscriptionPlan.priorityLeads,
            companyPage: subscriptionPlan.companyPage,
            amount: before.amount,
            paymentRef: before.id,
          },
        });
      }

      const after = await tx.payment.findUnique({ where: { id } });
      if (!after) throw new PaymentNotFoundError("Payment disappeared during verification");

      // Critical payment audit is part of the same transaction. If audit
      // persistence fails, payment state and its audit record roll back.
      await tx.auditLog.create({
        data: {
          actorId: user.id,
          actorType: "ADMIN",
          action: "payment.verify",
          entityType: "Payment",
          entityId: id,
          beforeJson: JSON.stringify({
            status: before.status,
            type: before.type,
            userId: before.userId,
            amount: before.amount.toString(),
            subscriptionId: before.subscriptionId,
          }),
          afterJson: JSON.stringify({
            status: after.status,
            type: after.type,
            userId: after.userId,
            amount: after.amount.toString(),
            subscriptionId: after.subscriptionId,
            paidAt: after.paidAt?.toISOString() ?? null,
          }),
          reason,
          ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
          userAgent: req.headers.get("user-agent"),
        },
      });

      return after;
    });

    return NextResponse.json({
      ok: true,
      payment: { ...result, amount: result.amount.toString() },
    });
  } catch (err: unknown) {
    if (err instanceof PaymentNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof PaymentStateConflictError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    if (err instanceof SubscriptionCheckoutDisabledError) {
      return NextResponse.json({ error: err.message, code: "SUBSCRIPTION_CHECKOUT_DISABLED" }, { status: 503 });
    }
    trackError(err, { endpoint: "POST /api/payments/[id]/verify", userId: user.id });
    return NextResponse.json({ error: "Payment verification failed" }, { status: 500 });
  }
}
