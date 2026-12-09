import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public, read-only catalogue used by the final listing step. */
export async function GET() {
  try {
    const plans = await db.subscriptionPlan.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        code: true,
        nameFa: true,
        description: true,
        priceMonthly: true,
        priceYearly: true,
        currency: true,
        featuredCredits: true,
        monthlyOrdinaryListings: true,
        maxListings: true,
        maxImages: true,
        featuresJson: true,
        popular: true,
      },
    });
    return NextResponse.json({
      ok: true,
      plans: plans.map((plan) => ({
        ...plan,
        currency: "IRT",
        priceMonthly: plan.priceMonthly.toString(),
        priceYearly: plan.priceYearly?.toString() ?? null,
      })),
    }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ ok: false, error: "بارگذاری طرح‌های اشتراک ناموفق بود." }, { status: 500 });
  }
}
