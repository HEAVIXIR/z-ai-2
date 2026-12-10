import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { storeDb } from "@/lib/store-db";
import { requirePermission } from "@/lib/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ============================================================
   /api/admin/store/payments — HEAVIX payments list
   ============================================================ */

const STATUS_LABELS: Record<string, string> = {
  PENDING: "در انتظار بررسی",
  APPROVED: "تأییدشده",
  REJECTED: "ردشده",
  REFUNDED: "بازگشت‌خورده",
};

const METHOD_LABELS: Record<string, string> = {
  CARD: "کارت به کارت",
  WALLET: "کیف پول",
  CASH: "نقدی",
  GATEWAY: "درگاه آنلاین",
};

function maskPayerCard(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const digits = value.replace(/\D/g, "");
  if (!digits) return null;
  return `•••• ${digits.slice(-4)}`;
}

function serialize(p: any) {
  // Never spread a payment row: raw card data and internal reviewer/provider
  // metadata must not leak through admin collection or detail responses.
  return {
    id: p.id,
    orderId: p.orderId,
    customerId: p.customerId,
    amountIrr: p.amountIrr?.toString?.() ?? String(p.amountIrr ?? 0),
    amountUsd: p.amountUsd?.toString?.() ?? String(p.amountUsd ?? 0),
    method: p.method,
    status: p.status,
    statusLabel: STATUS_LABELS[p.status] ?? p.status,
    methodLabel: METHOD_LABELS[p.method] ?? p.method,
    receiptImageUrl: p.receiptImageUrl,
    referenceCode: p.referenceCode,
    payerName: p.payerName,
    payerCard: maskPayerCard(p.payerCard),
    note: p.note,
    gateway: p.gateway,
    authority: p.authority,
    refId: p.refId,
    gatewayUrl: p.gatewayUrl,
    reviewedAt: p.reviewedAt?.toISOString?.() ?? null,
    createdAt: p.createdAt?.toISOString?.() ?? null,
    updatedAt: p.updatedAt?.toISOString?.() ?? null,
    ...(p.order
      ? { order: { id: p.order.id, orderNumber: p.order.orderNumber, totalIrr: p.order.totalIrr?.toString?.() ?? String(p.order.totalIrr ?? 0), status: p.order.status } }
      : {}),
    ...(p.customer
      ? { customer: { id: p.customer.id, name: p.customer.name, family: p.customer.family, phone: p.customer.phone } }
      : {}),
  };
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    await requirePermission(user.id, 'store.read');
  } catch {
    return NextResponse.json({ error: "Forbidden: requires store.read" }, { status: 403 });
  }
  try {
    const url = new URL(req.url);
    const status = url.searchParams.get("status") || undefined;
    const method = url.searchParams.get("method") || undefined;
    const q = url.searchParams.get("q")?.trim() || undefined;
    const requestedLimit = Number(url.searchParams.get("limit") ?? 50);
    const requestedOffset = Number(url.searchParams.get("offset") ?? 0);
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(200, Math.max(1, Math.floor(requestedLimit)))
      : 50;
    const offset = Number.isFinite(requestedOffset)
      ? Math.max(0, Math.floor(requestedOffset))
      : 0;

    const where: any = {};
    if (status) where.status = status;
    if (method) where.method = method;
    if (q) {
      where.OR = [
        { referenceCode: { contains: q } },
        { payerName: { contains: q } },
        { order: { orderNumber: { contains: q } } },
        { customer: { phone: { contains: q } } },
      ];
    }

    const [items, total] = await Promise.all([
      storeDb.payment.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: offset,
        take: limit,
        include: {
          order: { select: { id: true, orderNumber: true, totalIrr: true, status: true } },
          customer: { select: { id: true, name: true, family: true, phone: true } },
        },
      }),
      storeDb.payment.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: items.map(serialize),
      total,
      offset,
      limit,
    });
  } catch (e: any) {
    console.error("[store/payments GET] error:", e);
    return NextResponse.json(
      { success: false, error: e?.message ?? "Internal error" },
      { status: 500 },
    );
  }
}
