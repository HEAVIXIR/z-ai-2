import { db } from "@/lib/db";
import { sanitizeHomepageQueryError } from "@/lib/homepage-query-diagnostics";

type RecentListing = {
  id: string;
  title: string;
  viewCount: number;
  featured: boolean;
  createdAt: string;
  brand: { name: string } | null;
  category: { icon: string | null } | null;
};

type RecentRequest = {
  id: string;
  title: string;
  category: string | null;
  city: string | null;
  createdAt: string;
};

type DashboardJson = {
  totalListings: number;
  publishedListings: number;
  featuredListings: number;
  totalBrands: number;
  totalCategories: number;
  totalViews: number;
  recentListings: RecentListing[];
  recentRequests: RecentRequest[];
};

export interface AdminDashboardSnapshot {
  totalListings: number;
  publishedListings: number;
  featuredListings: number;
  totalBrands: number;
  totalCategories: number;
  totalViews: { _sum: { viewCount: number } };
  recentListings: RecentListing[];
  recentRequests: RecentRequest[];
}

async function getFallbackAdminDashboardSnapshot(): Promise<AdminDashboardSnapshot> {
  const [totalListings, publishedListings, featuredListings, totalBrands, totalCategories, views, recentListings, recentRequests] = await Promise.all([
    db.listing.count(),
    db.listing.count({ where: { status: "PUBLISHED" } }),
    db.listing.count({ where: { status: "PUBLISHED", featured: true } }),
    db.brand.count(),
    db.category.count({ where: { parentId: null } }),
    db.listing.aggregate({ _sum: { viewCount: true } }),
    db.listing.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, title: true, viewCount: true, featured: true, createdAt: true, brand: { select: { name: true } }, category: { select: { icon: true } } },
    }).catch(() => []),
    db.buyRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, title: true, category: true, city: true, createdAt: true },
    }).catch(() => []),
  ]);
  return {
    totalListings, publishedListings, featuredListings, totalBrands, totalCategories,
    totalViews: { _sum: { viewCount: views._sum.viewCount ?? 0 } },
    recentListings: recentListings as RecentListing[],
    recentRequests: recentRequests as RecentRequest[],
  };
}

/**
 * Minimal Admin Command Center snapshot.
 *
 * Only select values rendered by /admin/dashboard are queried. Earlier
 * revisions also aggregated AI logs, catalog issues, RFQs, offers and every
 * feature flag even though the page did not render those fields. Those
 * unconsumed aggregates increased database work and Worker JSON processing
 * on a CPU-constrained runtime.
 */
export async function getAdminDashboardSnapshot(): Promise<AdminDashboardSnapshot> {
  let rows: Array<{ dashboard: unknown }>;
  try {
    rows = await db.$queryRaw<Array<{ dashboard: unknown }>>`
    WITH listing_stats AS (
      SELECT
        COUNT(*)::int AS total_listings,
        COUNT(*) FILTER (WHERE status = 'PUBLISHED')::int AS published_listings,
        COUNT(*) FILTER (WHERE status = 'PUBLISHED' AND featured = true)::int AS featured_listings,
        COALESCE(SUM("viewCount"), 0)::double precision AS total_views
      FROM "Listing"
    )
    SELECT jsonb_build_object(
      'totalListings', listing_stats.total_listings,
      'publishedListings', listing_stats.published_listings,
      'featuredListings', listing_stats.featured_listings,
      'totalBrands', (SELECT COUNT(*)::int FROM "Brand"),
      'totalCategories', (SELECT COUNT(*)::int FROM "Category" WHERE "parentId" IS NULL),
      'totalViews', listing_stats.total_views,
      'recentListings', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'id', recent.id,
          'title', recent.title,
          'viewCount', recent."viewCount",
          'featured', recent.featured,
          'createdAt', recent."createdAt",
          'brand', CASE
            WHEN recent.brand_name IS NULL THEN NULL
            ELSE jsonb_build_object('name', recent.brand_name)
          END,
          'category', CASE
            WHEN recent.category_icon IS NULL THEN NULL
            ELSE jsonb_build_object('icon', recent.category_icon)
          END
        ) ORDER BY recent."createdAt" DESC)
        FROM (
          SELECT
            listing.id,
            listing.title,
            listing."viewCount",
            listing.featured,
            listing."createdAt",
            brand.name AS brand_name,
            category.icon AS category_icon
          FROM "Listing" listing
          LEFT JOIN "Brand" brand ON brand.id = listing."brandId"
          LEFT JOIN "Category" category ON category.id = listing."categoryId"
          ORDER BY listing."createdAt" DESC
          LIMIT 6
        ) recent
      ), '[]'::jsonb),
      'recentRequests', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'id', recent.id,
          'title', recent.title,
          'category', recent.category,
          'city', recent.city,
          'createdAt', recent."createdAt"
        ) ORDER BY recent."createdAt" DESC)
        FROM (
          SELECT id, title, category, city, "createdAt"
          FROM "BuyRequest"
          ORDER BY "createdAt" DESC
          LIMIT 5
        ) recent
      ), '[]'::jsonb)
    ) AS dashboard
    FROM listing_stats
    `;
  } catch (error) {
    const diagnostic = sanitizeHomepageQueryError("admin.dashboard-snapshot", error);
    console.error("[admin-dashboard-snapshot-fallback]", {
      databaseCode: diagnostic.databaseCode,
      column: diagnostic.column,
      classification: diagnostic.classification,
    });
    return getFallbackAdminDashboardSnapshot();
  }

  const dashboard = rows[0]?.dashboard as DashboardJson | undefined;
  if (!dashboard) {
    throw new Error("Admin dashboard snapshot query returned no row.");
  }

  return {
    ...dashboard,
    totalViews: { _sum: { viewCount: Number(dashboard.totalViews) } },
  };
}
