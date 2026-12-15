import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/authorization";
import { getListingImagePolicy } from "@/lib/listing-image-policy";
import { isListingQuotaSchemaUnavailable } from "@/lib/listing-quota-schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/listings/quota — authenticated, server-derived monthly quota snapshot. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "برای مشاهده سهمیه باید وارد شوید." }, { status: 401 });

  try {
    const isQuotaExempt = await isAdmin(user.id);
    const now = new Date();
    const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    const policy = await getListingImagePolicy(user.id);
    const [ordinaryUsed, featuredUsed, purchasedFeaturedCredits, currentSubscription] = await Promise.all([
      db.listingQuotaUsage.count({
        where: { sellerId: user.id, periodStart, quotaType: "ORDINARY" },
      }),
      db.listingQuotaUsage.count({
        where: { sellerId: user.id, periodStart, quotaType: "FEATURED" },
      }),
      db.listingQuotaUsage.count({
        where: { sellerId: user.id, periodStart, quotaType: "FEATURED_PURCHASE" },
      }),
      db.premiumSubscription.findUnique({
        where: { userId: user.id },
        select: { plan: true, status: true, expiresAt: true },
      }),
    ]);
    const subscriptionActive = currentSubscription?.status === "ACTIVE" &&
      (!currentSubscription.expiresAt || currentSubscription.expiresAt.getTime() > now.getTime());
    const planCode = subscriptionActive ? currentSubscription!.plan.trim().toUpperCase() : "BASIC";
    // Use a finite JSON-safe sentinel for clients that perform numeric
    // remaining checks; the UI renders this as “unlimited”.
    const ordinaryLimit = isQuotaExempt ? Number.MAX_SAFE_INTEGER : policy.monthlyOrdinaryListings;
    const featuredLimit = isQuotaExempt
      ? Number.MAX_SAFE_INTEGER
      : policy.monthlyFeaturedListings + purchasedFeaturedCredits;
    return NextResponse.json({
      success: true,
      isQuotaExempt,
      planCode,
      period: { startsAt: periodStart.toISOString(), endsAt: periodEnd.toISOString(), timeZone: "UTC" },
      quotas: {
        ordinary: { limit: ordinaryLimit, used: ordinaryUsed, remaining: Math.max(0, ordinaryLimit - ordinaryUsed) },
        featured: {
          baseLimit: isQuotaExempt ? Number.MAX_SAFE_INTEGER : policy.monthlyFeaturedListings,
          purchasedCredits: purchasedFeaturedCredits,
          limit: featuredLimit,
          used: featuredUsed,
          remaining: Math.max(0, featuredLimit - featuredUsed),
          durationMonths: 1,
        },
      },
      activeListings: { limit: isQuotaExempt ? Number.MAX_SAFE_INTEGER : policy.maxListings, unlimited: isQuotaExempt },
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (isListingQuotaSchemaUnavailable(error)) {
      return NextResponse.json({
        success: false,
        code: "LISTING_QUOTA_SCHEMA_UNAVAILABLE",
        error: "سامانه سهمیه‌بندی آگهی هنوز در این محیط همگام نشده است.",
      }, { status: 503, headers: { "Cache-Control": "private, no-store" } });
    }
    return NextResponse.json({
      success: false,
      code: "LISTING_QUOTA_UNAVAILABLE",
      error: "دریافت سهمیه آگهی‌ها ناموفق بود.",
    }, { status: 500, headers: { "Cache-Control": "private, no-store" } });
  }
}
