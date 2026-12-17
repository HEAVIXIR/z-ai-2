import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isListingQuotaSchemaUnavailable } from "@/lib/listing-quota-schema";
import { SUBSCRIPTION_CHECKOUT_ENABLED } from "@/lib/subscription-billing-readiness";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public, read-only catalogue used by the final listing step. */
export async function GET() {
  try {
    const plans = await db.subscriptionPlan.findMany({
      where: { active: true, currency: "IRT" },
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
      checkoutEnabled: SUBSCRIPTION_CHECKOUT_ENABLED,
      plans: plans.map((plan) => ({
        ...plan,
        currency: plan.currency,
        priceMonthly: plan.priceMonthly.toString(),
        priceYearly: plan.priceYearly?.toString() ?? null,
      })),
    }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300" } });
  } catch (error) {
    if (isListingQuotaSchemaUnavailable(error)) {
      return NextResponse.json({
        ok: false,
        checkoutEnabled: false,
        code: "SUBSCRIPTION_PLAN_SCHEMA_UNAVAILABLE",
        error: "کاتالوگ اشتراک تا همگام‌سازی ساختار دیتابیس در دسترس نیست.",
      }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
    }
    return NextResponse.json({
      ok: false,
      checkoutEnabled: false,
      code: "SUBSCRIPTION_PLAN_CATALOG_UNAVAILABLE",
      error: "بارگذاری طرح‌های اشتراک ناموفق بود.",
    }, { status: 500, headers: { "Cache-Control": "private, no-store" } });
  }
}
