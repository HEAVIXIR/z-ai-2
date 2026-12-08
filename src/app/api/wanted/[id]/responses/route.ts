// @ts-nocheck — HEAVIX Legacy: Owner=Migration, Scope=OldAdmin, Ticket=STEP-14.6-LEGACY
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { getClientIp } from "@/lib/request-context";
import { checkCsrf } from "@/lib/csrf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}


/* GET /api/wanted/[id]/responses — get seller responses (quotes) for a wanted request.
 * Only the buyer can see all responses. Sellers can see their own.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const userId = await getCurrentUserId();

    const wanted = await db.buyRequest.findUnique({
      where: { id },
      select: { userId: true, status: true, publishedAt: true, expiresAt: true },
    });

    if (!wanted) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Get RFQ quotes linked to this request via RFQ
    const rfqs = await db.rFQ.findMany({
      where: { buyRequestId: id },
      select: { id: true },
    });

    if (rfqs.length === 0) {
      return NextResponse.json({ responses: [] });
    }

    const rfqIds = rfqs.map(r => r.id);
    const quotes = await db.rFQQuote.findMany({
      where: { rfqId: { in: rfqIds } },
      include: {
        seller: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    // Filter: buyer sees all, seller sees only own
    const filtered = userId && wanted.userId === userId
      ? quotes
      : quotes.filter(q => q.sellerId === userId);

    return NextResponse.json({
      responses: filtered.map(q => ({
        id: q.id,
        price: q.price ? q.price.toString() : null,
        currency: q.currency,
        deliveryDays: q.deliveryDays,
        notes: q.notes,
        status: q.status,
        createdAt: q.createdAt,
        seller: q.seller ? {
          id: q.seller.id,
          name: `${q.seller.firstName} ${q.seller.lastName}`.trim(),
        } : null,
      })),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Server error" }, { status: 500 });
  }
}

/* POST /api/wanted/[id]/responses — seller submits a quote/response.
 * Body: { price, currency?, deliveryDays?, notes?, validityUntil? }
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const userId = await getCurrentUserId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const wanted = await db.buyRequest.findUnique({
      where: { id },
      select: { userId: true, status: true, publishedAt: true, expiresAt: true },
    });

    if (!wanted) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (wanted.userId === userId) return NextResponse.json({ error: "You cannot respond to your own request" }, { status: 403 });
    const now = new Date();
    if (wanted.status !== "ACTIVE" || !wanted.publishedAt || wanted.publishedAt > now || (wanted.expiresAt && wanted.expiresAt <= now)) {
      return NextResponse.json({ error: "Request is not publicly available" }, { status: 404 });
    }
    if (!checkCsrf(req)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const { price, currency, deliveryDays, notes, validityUntil } = body;

    const normalizedPrice = normalizeDigits(String(price ?? "")).replace(/[^\d]/g, "");
    if (!/^\d+$/.test(normalizedPrice) || BigInt(normalizedPrice || "0") <= 0n) {
      return NextResponse.json({ error: "A positive price is required" }, { status: 400 });
    }
    const normalizedDeliveryDays = deliveryDays === null || deliveryDays === undefined || deliveryDays === "" ? null : Number(normalizeDigits(String(deliveryDays)));
    if (normalizedDeliveryDays !== null && (!Number.isInteger(normalizedDeliveryDays) || normalizedDeliveryDays < 1 || normalizedDeliveryDays > 3650)) {
      return NextResponse.json({ error: "deliveryDays must be an integer between 1 and 3650" }, { status: 400 });
    }

    const normalizedCurrency = String(currency || "IRR").toUpperCase();
    if (!["IRR", "USD"].includes(normalizedCurrency)) {
      return NextResponse.json({ error: "Unsupported currency" }, { status: 400 });
    }

    // Find or create an RFQ for this BuyRequest
    let rfq = await db.rFQ.findFirst({ where: { buyRequestId: id } });
    if (!rfq) {
      rfq = await db.rFQ.create({
        data: {
          buyRequestId: id,
          status: "QUOTING",
        },
      });
    }

    const quote = await db.rFQQuote.create({
      data: {
        rfqId: rfq.id,
        sellerId: userId,
        price: BigInt(normalizedPrice),
        currency: normalizedCurrency,
        deliveryDays: normalizedDeliveryDays,
        notes: notes ? String(notes).slice(0, 1000) : null,
        validityUntil: validityUntil ? new Date(validityUntil) : null,
        status: "SUBMITTED",
      },
    });

    await logAudit({
      actorId: userId,
      actorType: "USER",
      action: "wanted.quote",
      entityType: "RFQQuote",
      entityId: quote.id,
      after: { rfqId: rfq.id, price: String(price), status: "SUBMITTED" },
      ip: getClientIp(req),
    }).catch(() => {});

    return NextResponse.json({ ok: true, id: quote.id, status: quote.status });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Server error" }, { status: 500 });
  }
}
