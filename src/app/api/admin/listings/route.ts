// HEAVIX Marketplace admin (Phase MARKETPLACE-2C: type-safe, no @ts-nocheck)
import { HOMEPAGE_CACHE_TAGS } from '@/lib/homepage-cache-tags';
import { revalidateTag } from 'next/cache';
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkCsrf } from "@/lib/csrf";
import { logAudit } from "@/lib/audit";
import { deleteListingMediaAssets } from "@/lib/media-service";
import { hasPermission } from "@/lib/rbac";
import { isAdmin } from "@/lib/authorization";
import { parseBig, parseBool, parseNumber } from "@/lib/api-helpers";

// STEP 11.32 NEW-C1 FIX: these legacy admin routes are ADMIN-ONLY.
// A SELLER with listing.read/listing.publish could previously access
// ALL listings (cross-tenant) via these routes — bypassing the
// tenant-scoped Universal Resource API (/api/admin/resources/listings)
// fixed in PR #11 (PR-SC-00). Now we require the ADMIN role: sellers
// use the Universal API (tenant-scoped) or /api/listings/* (authorize()-checked).
async function requireAdminRole(userId: string): Promise<boolean> {
  return await isAdmin(userId);
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function serialize(l: any) {
  const { _count, ...listing } = l;
  return {
    ...listing,
    price: l.price != null ? l.price.toString() : null,
    imageCount: Number(_count?.images ?? l.images?.length ?? 0),
    images: (l.images ?? []).map((i: any) => ({ ...i })),
  };
}

/* GET /api/admin/listings — list with filters + stats. */
export async function GET(req: Request) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  // STEP 11.32 NEW-C1 FIX: ADMIN-ONLY. Sellers use /api/admin/resources/listings (tenant-scoped).
  if (!(await requireAdminRole(sessionUser.id))) {
    return NextResponse.json(
      { error: "Forbidden: admin access required" },
      { status: 403 },
    );
  }
  if (!(await hasPermission(sessionUser.id, "listing.read"))) {
    return NextResponse.json(
      { error: "Forbidden: missing permission 'listing.read'" },
      { status: 403 },
    );
  }
  try {
    const url = new URL(req.url);
    const q = url.searchParams.get("q")?.trim() || undefined;
    const status = url.searchParams.get("status") || undefined;
    const brandId = url.searchParams.get("brandId") || undefined;
    const categoryId = url.searchParams.get("categoryId") || undefined;
    const featured = url.searchParams.get("featured");
    const verified = url.searchParams.get("verified");
    const showInLatest = url.searchParams.get("showInLatest");
    const sort = url.searchParams.get("sort") || "newest";
    const requestedLimit = parseNumber(url.searchParams.get("limit")) ?? 25;
    const limit = Math.min(Math.max(Math.floor(requestedLimit), 1), 50);
    const requestedOffset = parseNumber(url.searchParams.get("offset")) ?? 0;
    const offset = Math.max(Math.floor(requestedOffset), 0);

    const where: any = {};
    if (q) {
      where.OR = [
        { title: { contains: q } },
        { description: { contains: q } },
        { shortDesc: { contains: q } },
        { sellerName: { contains: q } },
        { sellerPhone: { contains: q } },
      ];
    }
    if (status) where.status = status;
    if (brandId) where.brandId = brandId;
    if (categoryId) where.categoryId = categoryId;
    if (featured !== null && featured !== undefined && featured !== "")
      where.featured = parseBool(featured);
    if (verified) where.verified = parseBool(verified);
    if (showInLatest) where.showInLatest = parseBool(showInLatest);

    let orderBy: any = { createdAt: "desc" };
    if (sort === "oldest") orderBy = { createdAt: "asc" };
    else if (sort === "price_desc") orderBy = { price: "desc" };
    else if (sort === "price_asc") orderBy = { price: "asc" };
    else if (sort === "views" || sort === "viewCount") orderBy = { viewCount: "desc" };
    else if (sort === "title") orderBy = { title: "asc" };

    // Explicit projection avoids selecting newly-added columns that may not
    // exist in a not-yet-migrated Preview database, and keeps list payloads small.
    const listings = await db.listing.findMany({
      where,
      select: {
        id: true,
        slug: true,
        title: true,
        shortDesc: true,
        price: true,
        priceType: true,
        listingType: true,
        status: true,
        featured: true,
        verified: true,
        showInLatest: true,
        condition: true,
        province: true,
        city: true,
        year: true,
        workingHours: true,
        viewCount: true,
        favoriteCount: true,
        sellerPhone: true,
        sellerName: true,
        sourceUrl: true,
        sourceSite: true,
        adminNotes: true,
        sellIn7DaysOptIn: true,
        termsAcceptedAt: true,
        termsVersion: true,
        publishedAt: true,
        expiresAt: true,
        soldAt: true,
        createdAt: true,
        brand: { select: { id: true, name: true } },
        category: { select: { id: true, name: true, icon: true } },
        _count: { select: { images: true } },
        images: {
          orderBy: { sortOrder: "asc" },
          take: 1,
          select: { id: true, url: true, isPrimary: true, sortOrder: true },
        },
      },
      orderBy,
      take: limit,
      skip: offset,
    });

    // Counts and global stats are supplementary. A failure in either must not
    // turn a successfully fetched listing page into an HTTP 500/empty screen.
    const [totalResult, statsResult] = await Promise.allSettled([
      db.listing.count({ where }),
      db.$queryRaw<Array<{
        total: number;
        featured: number;
        verified: number;
        published: number;
        sold: number;
        pending: number;
        draft: number;
        paused: number;
        hiddenFromLatest: number;
        totalViews: bigint;
      }>>`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE "featured" = true)::int AS featured,
          COUNT(*) FILTER (WHERE "verified" = true)::int AS verified,
          COUNT(*) FILTER (WHERE "status" = 'PUBLISHED')::int AS published,
          COUNT(*) FILTER (WHERE "status" = 'SOLD')::int AS sold,
          COUNT(*) FILTER (WHERE "status" = 'PENDING')::int AS pending,
          COUNT(*) FILTER (WHERE "status" = 'DRAFT')::int AS draft,
          COUNT(*) FILTER (WHERE "status" = 'PAUSED')::int AS paused,
          COUNT(*) FILTER (WHERE "showInLatest" = false)::int AS "hiddenFromLatest",
          COALESCE(SUM("viewCount"), 0)::bigint AS "totalViews"
        FROM "Listing"
      `,
    ]);
    const total = totalResult.status === "fulfilled" ? totalResult.value : listings.length;
    const aggregate = statsResult.status === "fulfilled" ? statsResult.value[0] : null;
    if (totalResult.status === "rejected" || statsResult.status === "rejected") {
      console.warn("[admin/listings] optional count/stat query failed", {
        countFailed: totalResult.status === "rejected",
        statsFailed: statsResult.status === "rejected",
      });
    }
    const stats = aggregate ? {
      total: aggregate.total,
      featured: aggregate.featured,
      verified: aggregate.verified,
      published: aggregate.published,
      sold: aggregate.sold,
      pending: aggregate.pending,
      draft: aggregate.draft,
      paused: aggregate.paused,
      hiddenFromLatest: aggregate.hiddenFromLatest,
      totalViews: Number(aggregate.totalViews ?? 0),
    } : null;

    return NextResponse.json({
      listings: listings.map(serialize),
      total,
      stats,
      partial: totalResult.status !== "fulfilled" || statsResult.status !== "fulfilled",
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (err: any) {
    console.error("[admin/listings] GET failed", err);
    return NextResponse.json(
      { error: "بارگذاری آگهی‌های مدیریت ناموفق بود." },
      { status: 500, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}

/* POST /api/admin/listings — bulk actions. (P0-RBAC: requires listing.publish) */
export async function POST(req: Request) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  // STEP 11.32 NEW-C1 FIX: ADMIN-ONLY. Sellers cannot bulk-modify other sellers' listings.
  if (!(await requireAdminRole(sessionUser.id))) {
    return NextResponse.json(
      { error: "Forbidden: admin access required" },
      { status: 403 },
    );
  }
  if (!(await hasPermission(sessionUser.id, "listing.publish"))) {
    return NextResponse.json(
      { error: "Forbidden: missing permission 'listing.publish'" },
      { status: 403 },
    );
  }

  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "");
    const ids: string[] = Array.isArray(body.ids) ? body.ids : [];

    if (ids.length === 0) {
      return NextResponse.json({ error: "ids is required" }, { status: 400 });
    }

    const now = new Date();
    const EXTEND_DAYS = 30;
    const extendedAt = new Date(now.getTime() + EXTEND_DAYS * 24 * 60 * 60 * 1000);

    let data: any = {};
    switch (action) {
      case "feature": data = { featured: true }; break;
      case "unfeature": data = { featured: false }; break;
      case "verify": data = { verified: true }; break;
      case "unverify": data = { verified: false }; break;
      case "showInLatest": data = { showInLatest: true }; break;
      case "hideFromLatest": data = { showInLatest: false }; break;
      case "publish": data = { status: "PUBLISHED", publishedAt: now }; break;
      case "pause": data = { status: "PAUSED" }; break;
      case "extend": data = { expiresAt: extendedAt }; break;
      case "markSold": data = { status: "SOLD", soldAt: now }; break;
      case "delete": {
        const uniqueIds = [...new Set(ids.map(String))];
        if (uniqueIds.length !== ids.length || uniqueIds.length > 100) {
          return NextResponse.json({ error: "برای حذف گروهی حداکثر ۱۰۰ آگهی یکتا ارسال کنید." }, { status: 400 });
        }
        const listingsToDelete = await db.listing.findMany({
          where: { id: { in: uniqueIds } },
          select: { id: true, images: { select: { url: true } } },
        });
        if (listingsToDelete.length !== uniqueIds.length) {
          return NextResponse.json({ error: "یک یا چند آگهی یافت نشد." }, { status: 404 });
        }
        for (const listing of listingsToDelete) {
          const mediaCleanup = await deleteListingMediaAssets({
            urls: listing.images.map((image) => image.url),
            listingId: listing.id,
            actorId: sessionUser.id,
            actorType: "ADMIN",
          });
          if (!mediaCleanup.ok) {
            return NextResponse.json(
              { error: "پاک‌سازی رسانهٔ یکی از آگهی‌ها کامل نشد؛ حذف گروهی متوقف شد.", listingId: listing.id, mediaCleanup },
              { status: 503 },
            );
          }
        }
        await db.listing.deleteMany({ where: { id: { in: uniqueIds } } });
        await logAudit({
          actorId: sessionUser.id,
          actorType: "ADMIN",
          action: "marketplace.listing.bulk_deleteMany",
          entityType: "Listing",
          after: { bulk: true, count: uniqueIds.length },
        });
        // STEP 15-B.5.4-C.2-P3: Invalidate Homepage cache
        try { revalidateTag(HOMEPAGE_CACHE_TAGS.listings, 'default'); } catch (e) { console.error('[admin/listings] revalidateTag failed:', e); }

        return NextResponse.json({ ok: true, action, count: uniqueIds.length });
      }
      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }

    const result = await db.listing.updateMany({
      where: { id: { in: ids } },
      data,
    });
    await logAudit({
      actorId: sessionUser?.id ?? null,
      actorType: 'ADMIN',
      action: 'marketplace.listing.bulk_deleteMany',
      entityType: 'Listing',
      after: { bulk: true },
    });

    await logAudit({
      actorId: sessionUser?.id ?? null,
      actorType: 'ADMIN',
      action: 'marketplace.listing.bulk_updateMany',
      entityType: 'Listing',
      after: { bulk: true },
    });


    // STEP 15-B.5.4-C.2-P3: Invalidate Homepage cache
    try { revalidateTag(HOMEPAGE_CACHE_TAGS.listings, 'default'); } catch (e) { console.error('[admin/listings] revalidateTag failed:', e); }

    return NextResponse.json({ ok: true, action, updated: result.count });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}
