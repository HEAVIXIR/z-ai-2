import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { trackError } from "@/lib/error-tracking";
import { hasPermission } from "@/lib/rbac";
import { checkCsrf } from "@/lib/csrf";
import { parseManualPaymentAmount } from "@/lib/payments/manual-payment-validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function serialize(p: any) {
  // Keep provider references and idempotency keys out of list responses.
  return {
    id: p.id,
    amount: p.amount == null ? null : p.amount.toString(),
    currency: p.currency,
    type: p.type,
    status: p.status,
    gateway: p.gateway,
    trackingCode: p.trackingCode,
    paidAt: p.paidAt,
    listingId: p.listingId,
    planCode: p.planCode,
    billingPeriod: p.billingPeriod,
    receiptUrl: p.receiptUrl,
    receiptSubmittedAt: p.receiptSubmittedAt,
    rejectionReason: p.rejectionReason,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    ...(p.user
      ? {
          user: {
            id: p.user.id,
            firstName: p.user.firstName,
            lastName: p.user.lastName,
            mobile: p.user.mobile,
            email: p.user.email,
          },
        }
      : {}),
  };
}

/* GET /api/admin/payments
   --------------------------------
   Admin-only. Lists all payments, newest first. Supports:
     ?status=PENDING|PAID|FAILED|REFUNDED
     ?type=SUBSCRIPTION|FEATURED_LISTING|PROMOTION|LEAD_FEE|INSPECTION_FEE
     ?userId=<id>
     ?take=<n>  (default 100, max 500)

   Includes the user's name/mobile for the admin table. */
export async function GET(req: Request) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await hasPermission(sessionUser.id, "payment.read"))) {
    return NextResponse.json(
      { error: "Forbidden: requires payment.read" },
      { status: 403 },
    );
  }
  try {
    const url = new URL(req.url);
    const rawTake = url.searchParams.get("take");
    const take = rawTake === null ? 100 : Number(rawTake);
    if (!Number.isSafeInteger(take) || take < 1 || take > 500) {
      return NextResponse.json(
        { error: "take must be an integer between 1 and 500" },
        { status: 400 },
      );
    }

    const status = url.searchParams.get("status")?.trim().toUpperCase() || null;
    const type = url.searchParams.get("type")?.trim().toUpperCase() || null;
    const userId = url.searchParams.get("userId")?.trim() || null;
    const allowedStatuses = new Set(["PENDING", "PAID", "FAILED", "REFUNDED"]);
    const allowedTypes = new Set([
      "SUBSCRIPTION",
      "FEATURED_LISTING",
      "PROMOTION",
      "LEAD_FEE",
      "INSPECTION_FEE",
    ]);
    if (status && !allowedStatuses.has(status)) {
      return NextResponse.json({ error: "Invalid payment status filter" }, { status: 400 });
    }
    if (type && !allowedTypes.has(type)) {
      return NextResponse.json({ error: "Invalid payment type filter" }, { status: 400 });
    }
    if (userId && userId.length > 128) {
      return NextResponse.json({ error: "userId filter is too long" }, { status: 400 });
    }

    const where: any = {};
    if (status) where.status = status;
    if (type) where.type = type;
    if (userId) where.userId = userId;

    const [
      items,
      total,
      pending,
      paid,
      failed,
      refunded,
      pendingByCurrency,
      paidByCurrency,
      manualReceiptPendingByCurrency,
    ] = await Promise.all([
      db.payment.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              mobile: true,
              email: true,
            },
          },
        },
      }),
      db.payment.count({ where }),
      db.payment.count({ where: { status: "PENDING" } }),
      db.payment.count({ where: { status: "PAID" } }),
      db.payment.count({ where: { status: "FAILED" } }),
      db.payment.count({ where: { status: "REFUNDED" } }),
      db.payment.groupBy({
        by: ["currency"],
        where: { status: "PENDING" },
        _count: { _all: true },
        _sum: { amount: true },
      }),
      db.payment.groupBy({
        by: ["currency"],
        where: { status: "PAID" },
        _count: { _all: true },
        _sum: { amount: true },
      }),
      db.payment.groupBy({
        by: ["currency"],
        where: { status: "PENDING", gateway: "MANUAL", receiptSubmittedAt: { not: null } },
        _count: { _all: true },
        _sum: { amount: true },
      }),
    ]);
    const serializeCurrencyTotals = (groups: Array<{
      currency: string;
      _count: { _all: number };
      _sum: { amount: bigint | null };
    }>) => Object.fromEntries(groups.map((group) => [group.currency, {
      count: group._count._all,
      amount: group._sum.amount?.toString() ?? "0",
    }]));
    const stats = {
      pending,
      paid,
      failed,
      refunded,
      pendingByCurrency: serializeCurrencyTotals(pendingByCurrency),
      paidByCurrency: serializeCurrencyTotals(paidByCurrency),
      manualReceiptPendingByCurrency: serializeCurrencyTotals(manualReceiptPendingByCurrency),
    };

    return NextResponse.json({
      payments: items.map(serialize),
      total,
      stats,
    });
  } catch (err: any) {
    trackError(err, { endpoint: "GET /api/admin/payments" });
    return NextResponse.json(
      { error: "Unable to load payments" },
      { status: 500 },
    );
  }
}

/* POST /api/admin/payments
   --------------------------------
   Admin-only. Creates a MANUAL payment row on behalf of a user
   (for offline / cash / bank-transfer payments). Subscription payment creation is disabled
   until plan amount, currency, and billing term are server-derived. Body:
     {
       userId:        string  (required)
       amount:        string|number  (required, IRR)
       type:          "PROMOTION" | "LEAD_FEE" | "INSPECTION_FEE"
       gateway?:      "MANUAL" (default)
       trackingCode?: string  (e.g. bank receipt number)
       markPaid?:     boolean (default true — admin is creating
                              an already-paid offline payment)
     }

   The payment is created with gateway="MANUAL" and (by default)
   status=PAID + paidAt=now, because the typical flow is: user
   pays offline → admin records the payment as already-settled.
   Pass `markPaid: false` to create a PENDING manual payment
   (e.g. awaiting bank confirmation). */
export async function POST(req: Request) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await hasPermission(sessionUser.id, "payment.manage"))) {
    return NextResponse.json(
      { error: "Forbidden: requires payment.manage" },
      { status: 403 },
    );
  }
  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }

  try {
    if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
      return NextResponse.json({ error: "Content-Type must be application/json" }, { status: 415 });
    }
    const rawBody = await req.text();
    if (new TextEncoder().encode(rawBody).byteLength > 16 * 1024) {
      return NextResponse.json({ error: "Request body too large" }, { status: 413 });
    }
    let body: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(rawBody);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json({ error: "Request body must be an object" }, { status: 400 });
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    const allowedFields = new Set(["userId", "amount", "type", "subscriptionId", "currency", "reason", "markPaid", "gateway", "trackingCode"]);
    if (Object.keys(body).some((key) => !allowedFields.has(key))) {
      return NextResponse.json({ error: "Unknown payment field" }, { status: 400 });
    }
    if (typeof body.type !== "string") {
      return NextResponse.json({ error: "type must be a string" }, { status: 400 });
    }
    const type = body.type.toUpperCase();
    if (type === "SUBSCRIPTION") {
      return NextResponse.json(
        {
          error: "Manual subscription payments are unavailable until canonical plan amount, currency, and term snapshots are implemented",
          code: "SUBSCRIPTION_BILLING_UNAVAILABLE",
        },
        { status: 409 },
      );
    }
    const ALLOWED = ["PROMOTION", "LEAD_FEE", "INSPECTION_FEE"];
    if (!ALLOWED.includes(type)) {
      return NextResponse.json(
        { error: "نوع پرداخت ویژه‌سازی باید از مسیر آگهی و رسید اختصاصی انجام شود؛ انواع مجاز: " + ALLOWED.join(", ") },
        { status: 400 },
      );
    }
    if (body.subscriptionId !== undefined && body.subscriptionId !== null && typeof body.subscriptionId !== "string") {
      return NextResponse.json({ error: "subscriptionId must be a string" }, { status: 400 });
    }
    if (body.subscriptionId !== undefined && body.subscriptionId !== null && body.subscriptionId.trim()) {
      return NextResponse.json(
        { error: "subscriptionId cannot be supplied for non-subscription payment types" },
        { status: 400 },
      );
    }

    if (typeof body.userId !== "string" || body.userId.trim().length > 128) {
      return NextResponse.json({ error: "userId must be a valid string" }, { status: 400 });
    }
    const userId = body.userId.trim();
    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }
    const amount = parseManualPaymentAmount(body.amount);
    if (amount === null) {
      return NextResponse.json(
        { error: "amount must be a positive whole number of IRR within the supported range" },
        { status: 400 },
      );
    }
    if (body.currency !== undefined && typeof body.currency !== "string") {
      return NextResponse.json({ error: "currency must be a string" }, { status: 400 });
    }
    const currency = (body.currency ?? "IRR").toUpperCase();
    if (currency !== "IRR") {
      return NextResponse.json({ error: "Manual payments currently support IRR only" }, { status: 400 });
    }
    if (typeof body.reason !== "string") {
      return NextResponse.json({ error: "reason must be a string" }, { status: 400 });
    }
    const reason = body.reason.trim();
    if (reason.length < 5 || reason.length > 500) {
      return NextResponse.json({ error: "A reason of 5–500 characters is required" }, { status: 400 });
    }
    if (body.markPaid !== undefined && typeof body.markPaid !== "boolean") {
      return NextResponse.json({ error: "markPaid must be a boolean" }, { status: 400 });
    }
    const markPaid = body.markPaid ?? true;

    if (body.gateway !== undefined && typeof body.gateway !== "string") {
      return NextResponse.json({ error: "gateway must be a string" }, { status: 400 });
    }
    const gateway = body.gateway ? body.gateway.toUpperCase() : "MANUAL";
    if (gateway !== "MANUAL") {
      return NextResponse.json(
        { error: "This endpoint records offline/manual payments only; online gateways require verified provider callbacks" },
        { status: 400 },
      );
    }
    if (body.trackingCode !== undefined && body.trackingCode !== null && typeof body.trackingCode !== "string") {
      return NextResponse.json({ error: "trackingCode must be a string" }, { status: 400 });
    }
    const trackingCode = typeof body.trackingCode === "string" && body.trackingCode.trim()
      ? body.trackingCode.trim()
      : null;
    if (trackingCode && trackingCode.length > 100) {
      return NextResponse.json({ error: "trackingCode is too long" }, { status: 400 });
    }

    const payment = await db.$transaction(async (tx) => {
      const targetUser = await tx.user.findUnique({ where: { id: userId }, select: { id: true } });
      if (!targetUser) throw new Error("PAYMENT_USER_NOT_FOUND");

      const created = await tx.payment.create({
        data: {
          userId,
          subscriptionId: null,
          amount,
          currency,
          type,
          status: markPaid ? "PAID" : "PENDING",
          gateway,
          trackingCode,
          paidAt: markPaid ? new Date() : null,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: sessionUser.id,
          actorType: "ADMIN",
          action: "payment.create_manual",
          entityType: "Payment",
          entityId: created.id,
          afterJson: JSON.stringify({
            userId,
            amount: amount.toString(),
            type,
            gateway,
            status: created.status,
            subscriptionId: null,
          }),
          reason,
          ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
          userAgent: req.headers.get("user-agent"),
        },
      });

      return created;
    });

    return NextResponse.json({ ok: true, payment: serialize(payment) });
  } catch (err: any) {
    if (err?.message === "PAYMENT_USER_NOT_FOUND") {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    trackError(err, { endpoint: "POST /api/admin/payments" });
    return NextResponse.json(
      { error: "Manual payment creation failed" },
      { status: 500 },
    );
  }
}
