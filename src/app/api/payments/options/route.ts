import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public capability flags only. Never expose card data or provider credentials here. */
export async function GET() {
  try {
    const settings = await db.siteSettings.findUnique({
      where: { id: "main" },
      select: {
        manualPaymentEnabled: true,
        manualPaymentCardNumber: true,
        manualPaymentCardholder: true,
        zarinpalEnabled: true,
        zarinpalMerchantIdEncrypted: true,
      },
    });
    const manualAvailable = settings?.manualPaymentEnabled === true &&
      !!settings.manualPaymentCardNumber && !!settings.manualPaymentCardholder;
    const zarinpalAvailable = settings?.zarinpalEnabled === true &&
      !!settings.zarinpalMerchantIdEncrypted;
    return NextResponse.json({
      ok: true,
      methods: {
        manual: { available: manualAvailable },
        zarinpal: { available: zarinpalAvailable, status: zarinpalAvailable ? "ACTIVE" : "COMING_SOON" },
      },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ ok: false, error: "دریافت روش‌های پرداخت ممکن نیست." }, { status: 503 });
  }
}
