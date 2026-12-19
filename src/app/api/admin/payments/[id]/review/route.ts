import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { checkCsrf } from "@/lib/csrf";
import { addSubscriptionPeriod } from "@/lib/subscription-period";
import { SUBSCRIPTION_CHECKOUT_DISABLED_MESSAGE, SUBSCRIPTION_CHECKOUT_ENABLED } from "@/lib/subscription-billing-readiness";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const MAX_REVIEW_BODY_BYTES = 8 * 1024;
type Args = { params: Promise<{ id: string }> };

/** Review a seller-submitted card-transfer receipt; listing moderation remains separate. */
export async function POST(req: Request, { params }: Args) {
  const admin = await getCurrentUser();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(admin.id, "payment.manage"))) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!checkCsrf(req)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  try {
    if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
      return NextResponse.json({ error: "Content-Type must be application/json" }, { status: 415 });
    }
    const rawBody = await req.text();
    if (new TextEncoder().encode(rawBody).byteLength > MAX_REVIEW_BODY_BYTES) {
      return NextResponse.json({ error: "Request body too large" }, { status: 413 });
    }
    let body: unknown;
    try { body = JSON.parse(rawBody); } catch {
      return NextResponse.json({ error: "Invalid JSON request" }, { status: 400 });
    }
    const { id } = await params;
    if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const input = body as Record<string, unknown>;
    if (Object.keys(input).some((k) => !["decision", "reason"].includes(k))) return NextResponse.json({ error: "Unknown field" }, { status: 400 });
    const decision = typeof input.decision === "string" ? input.decision.toUpperCase() : "";
    const reason = typeof input.reason === "string" ? input.reason.trim() : "";
    if (!["APPROVE", "REJECT"].includes(decision) || reason.length < 5 || reason.length > 500) {
      return NextResponse.json({ error: "تصمیم یا دلیل بررسی معتبر نیست." }, { status: 400 });
    }

    if (decision === "APPROVE" && !SUBSCRIPTION_CHECKOUT_ENABLED) {
      return NextResponse.json({ error: SUBSCRIPTION_CHECKOUT_DISABLED_MESSAGE, code: "SUBSCRIPTION_CHECKOUT_DISABLED" }, { status: 503 });
    }

    const payment = await db.payment.findUnique({ where: { id } });
    if (!payment || payment.type !== "SUBSCRIPTION" || payment.gateway !== "MANUAL") {
      return NextResponse.json({ error: "پرداخت کارت‌به‌کارت یافت نشد." }, { status: 404 });
    }
    if (payment.status !== "PENDING" || !payment.receiptUrl || !payment.receiptSubmittedAt) {
      return NextResponse.json({ error: "پرداخت هنوز رسید قابل بررسی ندارد یا قبلاً بررسی شده است." }, { status: 409 });
    }
    const [marker, planId, period] = (payment.subscriptionId ?? "").split(":");
    if (marker !== "PLAN" || !planId || !["MONTHLY", "YEARLY"].includes(period)) {
      return NextResponse.json({ error: "اطلاعات طرح پرداخت معتبر نیست." }, { status: 422 });
    }
    const plan = await db.subscriptionPlan.findUnique({ where: { id: planId } });
    const expectedAmount = period === "YEARLY" ? plan?.priceYearly : plan?.priceMonthly;
    if (!plan?.active || plan.currency !== "IRT" || payment.planCode !== plan.code ||
      payment.billingPeriod !== period || payment.currency !== "IRT" || expectedAmount === null ||
      expectedAmount === undefined || expectedAmount <= 0n || payment.amount !== expectedAmount) {
      return NextResponse.json({ error: "طرح، مبلغ یا ارز پرداخت با درخواست ثبت‌شده مطابقت ندارد." }, { status: 409 });
    }

    const now = new Date();
    await db.$transaction(async (tx) => {
      const currentPlan = await tx.subscriptionPlan.findUnique({ where: { id: planId } });
      const currentExpectedAmount = period === "YEARLY" ? currentPlan?.priceYearly : currentPlan?.priceMonthly;
      if (!currentPlan?.active || currentPlan.currency !== "IRT" || currentPlan.code !== payment.planCode ||
        payment.billingPeriod !== period || payment.currency !== "IRT" || currentExpectedAmount !== payment.amount) {
        throw new Error("PAYMENT_REVIEW_PLAN_CONFLICT");
      }
      const transitioned = await tx.payment.updateMany({
        where: { id: payment.id, status: "PENDING", gateway: "MANUAL", type: "SUBSCRIPTION", amount: payment.amount, currency: "IRT", planCode: payment.planCode, billingPeriod: payment.billingPeriod, receiptUrl: payment.receiptUrl, receiptSubmittedAt: payment.receiptSubmittedAt },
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
        const current = await tx.premiumSubscription.findUnique({ where: { userId: payment.userId } });
        const canExtend = current?.status === "ACTIVE" && current.plan === currentPlan.code &&
          current.expiresAt !== null && current.expiresAt.getTime() > now.getTime();
        const startsAt = canExtend ? current!.expiresAt! : now;
        const anchorDay = canExtend ? current!.startedAt.getUTCDate() : now.getUTCDate();
        const expiresAt = addSubscriptionPeriod(startsAt, period as "MONTHLY" | "YEARLY", anchorDay);
        await tx.premiumSubscription.upsert({
          where: { userId: payment.userId },
          create: {
            userId: payment.userId, plan: currentPlan.code, status: "ACTIVE", startedAt: now, expiresAt,
            featuredCredits: currentPlan.featuredCredits, analyticsAccess: currentPlan.analyticsAccess,
            aiAssistantAccess: currentPlan.aiAssistantAccess, priorityLeads: currentPlan.priorityLeads,
            companyPage: currentPlan.companyPage, amount: payment.amount, paymentRef: payment.id,
          },
          update: {
            plan: currentPlan.code, status: "ACTIVE", startedAt: canExtend ? current!.startedAt : now, expiresAt,
            featuredCredits: currentPlan.featuredCredits, analyticsAccess: currentPlan.analyticsAccess,
            aiAssistantAccess: currentPlan.aiAssistantAccess, priorityLeads: currentPlan.priorityLeads,
            companyPage: currentPlan.companyPage, amount: payment.amount, paymentRef: payment.id,
          },
        });
      }

      await tx.auditLog.create({ data: {
        actorId: admin.id, actorType: "ADMIN",
        action: decision === "APPROVE" ? "payment.manual.subscription.approved" : "payment.manual.subscription.rejected",
        entityType: "Payment", entityId: payment.id,
        beforeJson: JSON.stringify({ status: "PENDING", receiptSubmittedAt: payment.receiptSubmittedAt }),
        afterJson: JSON.stringify({ status: decision === "APPROVE" ? "PAID" : "FAILED", listingId: payment.listingId }),
        reason, ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        userAgent: req.headers.get("user-agent"), requestId: req.headers.get("x-request-id"),
      }});
    });
    return NextResponse.json({ ok: true, status: decision === "APPROVE" ? "PAID" : "FAILED" });
  } catch (error) {
    if (error instanceof Error && ["PAYMENT_REVIEW_CONFLICT", "PAYMENT_REVIEW_PLAN_CONFLICT"].includes(error.message)) return NextResponse.json({ error: "اطلاعات پرداخت یا طرح در زمان بررسی تغییر کرده است؛ فهرست را تازه‌سازی کنید." }, { status: 409 });
    console.error("[admin-payment-review] failed", { message: error instanceof Error ? error.message : "unknown" });
    return NextResponse.json({ error: "بررسی پرداخت ناموفق بود." }, { status: 500 });
  }
}
