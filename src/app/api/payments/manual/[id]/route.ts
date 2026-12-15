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
      where: { id, userId: user.id, type: "SUBSCRIPTION", gateway: "MANUAL" },
      select: {
        id: true, listingId: true, amount: true, currency: true, status: true, planCode: true,
        billingPeriod: true, receiptUrl: true, receiptSubmittedAt: true,
        trackingCode: true, createdAt: true,
      },
    });
    if (!payment) return new NextResponse(null, { status: 404 });
    const settings = await db.siteSettings.findUnique({
      where: { id: "main" },
      select: { manualPaymentEnabled: true, manualPaymentCardNumber: true, manualPaymentCardholder: true },
    });
    return NextResponse.json({
      ok: true,
      payment: { ...payment, amount: payment.amount.toString() },
      card: settings?.manualPaymentEnabled ? {
        number: settings.manualPaymentCardNumber,
        holder: settings.manualPaymentCardholder,
      } : null,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "دریافت اطلاعات پرداخت ناموفق بود." }, { status: 500 });
  }
}
