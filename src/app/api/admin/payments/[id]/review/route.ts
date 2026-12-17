import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { checkCsrf } from "@/lib/csrf";
import { addSubscriptionPeriod } from "@/lib/subscription-period";
import { activateFeaturedListing, FEATURED_LISTING_PRICE_TOMAN } from "@/lib/featured-listing-payment";
import { SUBSCRIPTION_CHECKOUT_DISABLED_MESSAGE, SUBSCRIPTION_CHECKOUT_ENABLED } from "@/lib/subscription-billing-readiness";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_REVIEW_BODY_BYTES = 8 * 1024;
type Args = { params: Promise<{ id: string }> };

/** Review a seller-submitted receipt. Payment settlement and listing moderation remain separate. */
export async function POST(req: Request, { params }: Args) {
  const admin = await getCurrentUser();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(admin.id, "payment.manage"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!checkCsrf(req)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });

  try {
    const contentType = req.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().startsWith("application/json")) {
      return NextResponse.json({ error: "Content-Type must be application/json" }, { status: 415 });
    }

    const declaredLength = Number(req.headers.get("content-length"));
    if (Number.isFinite(declaredLength) && declaredLength > MAX_REVIEW_BODY_BYTES) {
      return NextResponse.json({ error: "Request body is too large" }, { status: 413 });
    }

    const reader = req.body?.getReader();
    if (!reader) return NextResponse.json({ error: "Request body is required" }, { status: 400 });

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > MAX_REVIEW_BODY_BYTES) {
          await reader.cancel().catch(() => undefined);
          return NextResponse.json({ error: "Request body is too large" }, { status: 413 });
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }

    const bodyBytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      bodyBytes.set(chunk, offset);
      offset += chunk.byteLength;
    }

    let body: unknown;
    try {
      body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bodyBytes));
    } catch {
      return NextResponse.json({ error: "Invalid JSON request" }, { status: 400 });
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const input = body as Record<string, unknown>;
    if (Object.keys(input).some((key) => !["decision", "reason"].includes(key))) return NextResponse.json({ error: "Unknown field" }, { status: 400 });
    const decision = typeof input.decision === "string" ? input.decision.toUpperCase() : "";
    const reason = typeof input.reason === "string" ? input.reason.trim() : "";
    if (!["APPROVE", "REJECT"].includes(decision) || reason.length < 5 || reason.length > 500) {
      return NextResponse.json({ error: "تصمیم یا دلیل بررسی معتبر نیست." }, { status: 400 });
    }

    const { id } = await params;
    const payment = await db.payment.findUnique({ where: { id } });
    if (!payment || !["SUBSCRIPTION", "FEATURED_LISTING"].includes(payment.type) || payment.gateway !== "MANUAL") {
      return NextResponse.json({ error: "پرداخت کارت‌به‌کارت یافت نشد." }, { status: 404 });
    }
    if (payment.status !== "PENDING" || !payment.receiptUrl || !payment.receiptSubmittedAt) {
      return NextResponse.json({ error: "پرداخت هنوز رسید قابل بررسی ندارد یا قبلاً بررسی شده است." }, { status: 409 });
    }

    const isFeaturedListingPayment = payment.type === "FEATURED_LISTING";
    let subscriptionPlan: Awaited<ReturnType<typeof db.subscriptionPlan.findUnique>> = null;
    let subscriptionPeriod = "";

    if (isFeaturedListingPayment) {
      if (!payment.listingId || payment.amount !== FEATURED_LISTING_PRICE_TOMAN ||
        payment.currency !== "IRT" || payment.subscriptionId || payment.planCode || payment.billingPeriod) {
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
      if (!subscriptionPlan || payment.planCode !== subscriptionPlan.code ||
        payment.billingPeriod !== period || payment.currency !== "IRT" || payment.amount <= 0n) {
        return NextResponse.json({ error: "طرح، مبلغ یا ارز پرداخت با درخواست ثبت‌شده مطابقت ندارد." }, { status: 409 });
      }
    }

    const now = new Date();
    await db.$transaction(async (tx) => {
      const transitioned = await tx.payment.updateMany({
        where: {
          id: payment.id,
          status: "PENDING",
          gateway: "MANUAL",
          receiptUrl: payment.receiptUrl,
          receiptSubmittedAt: payment.receiptSubmittedAt,
        },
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
        if (isFeaturedListingPayment) {
          // Listing stays in moderation's normal PENDING lifecycle. The
          // promotion period begins only when moderation publishes it.
          await activateFeaturedListing(tx, payment, now);
        } else {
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
        actorId: admin.id,
        actorType: "ADMIN",
        action: isFeaturedListingPayment
          ? (decision === "APPROVE" ? "payment.manual.featured_listing.approved" : "payment.manual.featured_listing.rejected")
          : (decision === "APPROVE" ? "payment.manual.subscription.approved" : "payment.manual.subscription.rejected"),
        entityType: "Payment",
        entityId: payment.id,
        beforeJson: JSON.stringify({ status: "PENDING", receiptSubmittedAt: payment.receiptSubmittedAt }),
        afterJson: JSON.stringify({ status: decision === "APPROVE" ? "PAID" : "FAILED", listingId: payment.listingId }),
        reason,
        ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        userAgent: req.headers.get("user-agent"),
        requestId: req.headers.get("x-request-id"),
      }});
    });
    return NextResponse.json({ ok: true, status: decision === "APPROVE" ? "PAID" : "FAILED" });
  } catch (error) {
    if (error instanceof Error && error.message === "PAYMENT_REVIEW_CONFLICT") {
      return NextResponse.json({ error: "این پرداخت هم‌زمان توسط کاربر دیگری بررسی شده است." }, { status: 409 });
    }
    console.error("[admin-payment-review] failed", { message: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "بررسی پرداخت ناموفق بود." }, { status: 500 });
  }
}
