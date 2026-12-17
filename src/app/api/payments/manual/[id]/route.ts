import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Args = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Args) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await params;
    const payment = await db.payment.findFirst({
      where: { id, userId: user.id, type: { in: ["SUBSCRIPTION", "FEATURED_LISTING"] }, gateway: "MANUAL" },
      select: {
        id: true, listingId: true, type: true, amount: true, currency: true, status: true, planCode: true,
        billingPeriod: true, receiptUrl: true, receiptSubmittedAt: true,
        trackingCode: true, rejectionReason: true, manualCardNumberSnapshot: true, manualCardholderSnapshot: true, createdAt: true,
      },
    });
    if (!payment) return new NextResponse(null, { status: 404 });
    return NextResponse.json({
      ok: true,
      payment: { ...payment, amount: payment.amount.toString() },
      card: payment.manualCardNumberSnapshot && payment.manualCardholderSnapshot ? {
        number: payment.manualCardNumberSnapshot,
        holder: payment.manualCardholderSnapshot,
      } : null,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "دریافت اطلاعات پرداخت ناموفق بود." }, { status: 500 });
  }
}
