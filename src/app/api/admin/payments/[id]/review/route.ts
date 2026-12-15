import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { checkCsrf } from "@/lib/csrf";
import { addSubscriptionPeriod } from "@/lib/subscription-period";
import { FEATURED_LISTING_PRICE_TOMAN } from "@/lib/featured-listing-payment";
import { SUBSCRIPTION_CHECKOUT_DISABLED_MESSAGE, SUBSCRIPTION_CHECKOUT_ENABLED } from "@/lib/subscription-billing-readiness";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Args = { params: Promise<{ id: string }> };

/** Review a seller-submitted card-transfer receipt; listing moderation remains separate. */
export async function POST(req: Request, { params }: Args) {
  const admin = await getCurrentUser();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(admin.id, "payment.manage"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!checkCsrf(req)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  try {
    const { id } = await params;
    const body: unknown = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const input = body as Record<string, unknown>;
    if (Object.keys(input).some((k) => !["decision", "reason"].includes(k))) return NextResponse.json({ error: "Unknown field" }, { status: 400 });
    const decision = typeof input.decision === "string" ? input.decision.toUpperCase() : "";
    const reason = typeof input.reason === "string" ? input.reason.trim() : "";
    if (!["APPROVE", "REJECT"].includes(decision) || reason.length < 5 || reason.length > 500) {
      return NextResponse.json({ error: "تصمیم یا دلیل بررسی معتبر نیست." }, { status: 400 });
    }

    const payment = await db.payment.findUnique({ where: { id } });
    if (!payment || !["SUBSCRIPTION", "FEATURED_LISTING"].includes(payment.type) || payment.gateway !== "MANUAL") {
      return NextResponse.json({ error: "پرداخت کارت‌به‌کارت آگهی یافت نشد." }, { status: 404 });
    }
    if (payment.status !== "PENDING" || !payment.receiptUrl || !payment.receiptSubmittedAt) {
      return NextResponse.json({ error: "پرداخت هنوز رسید قابل بررسی ندارد یا قبلاً بررسی شده است." }, { status: 409 });
    }
    const isFeaturedListingPayment = payment.type === "FEATURED_LISTING";
    let subscriptionPlan: Awaited<ReturnType<typeof db.subscriptionPlan.findUnique>> = null;
    let subscriptionPeriod = "";
    if (isFeaturedListingPayment) {
      if (!payment.listingId) return NextResponse.json({ error: "آگهی مرتبط با پرداخت ویژه‌سازی پیدا نشد." }, { status: 404 });
      if (payment.amount !== BigInt(FEATURED_LISTING_PRICE_TOMAN) || payment.subscriptionId || payment.planCode || payment.billingPeriod) {
        return NextResponse.json({ error: "مبلغ یا مشخصات پرداخت ویژه‌سازی معتبر نیست." }, { status: 422 });
      }
    } else {
      if (decision === "APPROVE" && !SUBSCRIPTION_CHECKOUT_ENABLED) {
        return NextResponse.json({ error: SUBSCRIPTION_CHECKOUT_DISABLED_MESSAGE, code: "SUBSCRIPTION_CHECKOUT_DISABLED" }, { status: 503 });
      }
      const [marker, planId, period] = (payment.subscriptionId ?? "").split(":");
      if (marker !== "PLAN" || !planId || !["MONTHLY", "YEARLY"].includes(period)) {
        return NextResponse.json({ error: "اطلاعات طرح پرداخت معتبر نیست." }, { status: 422 });
      }
      subscriptionPlan = await db.subscriptionPlan.findUnique({ where: { id: planId } });
      subscriptionPeriod = period;
      if (!subscriptionPlan || payment.planCode !== subscriptionPlan.code || payment.billingPeriod !== period) {
        return NextResponse.json({ error: "طرح یا دوره پرداخت با درخواست ثبت‌شده مطابقت ندارد." }, { status: 409 });
      }
    }

    const now = new Date();
    await db.$transaction(async (tx) => {
      const transitioned = await tx.payment.updateMany({
        where: { id: payment.id, status: "PENDING", gateway: "MANUAL", receiptUrl: payment.receiptUrl },
        data: {
          status: decision === "APPROVE" ? "PAID" : "FAILED",
          paidAt: decision === "APPROVE" ? now : null,
          reviewedAt: now,
          reviewedBy: admin.id,
          rejectionReason: decision === "REJECT" ? reason : null,
        },
      });
      if (transitioned.count !== 1) throw new Error("PAYMENT_REVIEW_CONFLICT");

      if (decision === "APPROVE") {
        // Both payment purposes release the linked listing only after money
        // settles. A featured top-up also activates the featured badge and
        // records the paid credit as consumed in the current quota period.
        if (isFeaturedListingPayment) {
          const released = await tx.listing.updateMany({
            where: { id: payment.listingId!, sellerId: payment.userId, status: "PENDING_PAYMENT", featured: false },
            data: {
              status: "PENDING",
              featured: true,
              featuredSource: "PAID",
              // The one-month featured period starts when moderation publishes the listing.
              featuredUntil: null,
            },
          });
          if (released.count !== 1) throw new Error("LISTING_PAYMENT_TRANSITION_CONFLICT");
          const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
          await tx.listingQuotaUsage.create({
            data: { sellerId: payment.userId, listingId: payment.listingId!, quotaType: "FEATURED", periodStart },
          });
        } else {
          if (payment.listingId) {
            const listing = await tx.listing.findFirst({
              where: { id: payment.listingId, sellerId: payment.userId },
              select: { status: true },
            });
            if (!listing) throw new Error("LISTING_PAYMENT_TRANSITION_CONFLICT");
            if (listing.status === "PENDING_PAYMENT") {
              const released = await tx.listing.updateMany({
                where: { id: payment.listingId, sellerId: payment.userId, status: "PENDING_PAYMENT" },
                data: { status: "PENDING" },
              });
              if (released.count !== 1) throw new Error("LISTING_PAYMENT_TRANSITION_CONFLICT");
            } else if (listing.status !== "PENDING") {
              throw new Error("LISTING_PAYMENT_TRANSITION_CONFLICT");
            }
          }

          const plan = subscriptionPlan!;
          const period = subscriptionPeriod;
          const current = await tx.premiumSubscription.findUnique({ where: { userId: payment.userId } });
          const canExtend = current?.status === "ACTIVE" && current.plan === plan.code &&
            current.expiresAt !== null && current.expiresAt.getTime() > now.getTime();
          const startsAt = canExtend ? current!.expiresAt! : now;
          const anchorDay = canExtend ? current!.startedAt.getUTCDate() : now.getUTCDate();
          const expiresAt = addSubscriptionPeriod(startsAt, period as "MONTHLY" | "YEARLY", anchorDay);
          await tx.premiumSubscription.upsert({
            where: { userId: payment.userId },
            create: {
              userId: payment.userId, plan: plan.code, status: "ACTIVE", startedAt: now, expiresAt,
              featuredCredits: plan.featuredCredits, analyticsAccess: plan.analyticsAccess,
              aiAssistantAccess: plan.aiAssistantAccess, priorityLeads: plan.priorityLeads,
              companyPage: plan.companyPage, amount: payment.amount, paymentRef: payment.id,
            },
            update: {
              plan: plan.code, status: "ACTIVE", startedAt: canExtend ? current!.startedAt : now, expiresAt,
              featuredCredits: plan.featuredCredits, analyticsAccess: plan.analyticsAccess,
              aiAssistantAccess: plan.aiAssistantAccess, priorityLeads: plan.priorityLeads,
              companyPage: plan.companyPage, amount: payment.amount, paymentRef: payment.id,
            },
          });
        }
      }

      await tx.auditLog.create({ data: {
        actorId: admin.id, actorType: "ADMIN",
        action: isFeaturedListingPayment
          ? (decision === "APPROVE" ? "payment.manual.featured_listing.approved" : "payment.manual.featured_listing.rejected")
          : (decision === "APPROVE" ? "payment.manual.subscription.approved" : "payment.manual.subscription.rejected"),
        entityType: "Payment", entityId: payment.id,
        beforeJson: JSON.stringify({ status: "PENDING", receiptSubmittedAt: payment.receiptSubmittedAt }),
        afterJson: JSON.stringify({ status: decision === "APPROVE" ? "PAID" : "FAILED", listingId: payment.listingId }),
        reason, ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        userAgent: req.headers.get("user-agent"), requestId: req.headers.get("x-request-id"),
      }});
    });
    return NextResponse.json({ ok: true, status: decision === "APPROVE" ? "PAID" : "FAILED" });
  } catch (error) {
    if (error instanceof Error && error.message === "PAYMENT_REVIEW_CONFLICT") return NextResponse.json({ error: "این پرداخت هم‌زمان توسط کاربر دیگری بررسی شده است." }, { status: 409 });
    if (error instanceof Error && error.message === "LISTING_PAYMENT_TRANSITION_CONFLICT") return NextResponse.json({ error: "وضعیت آگهی با وضعیت پرداخت سازگار نیست؛ پرداخت تأیید نشد." }, { status: 409 });
    console.error("[admin-payment-review] failed", { message: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "بررسی پرداخت ناموفق بود." }, { status: 500 });
  }
}
