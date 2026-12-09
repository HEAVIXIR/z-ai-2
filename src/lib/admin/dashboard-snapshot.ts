import { db } from "@/lib/db";
import { withHomepageQueryDiagnostics } from "@/lib/homepage-query-diagnostics";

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

/**
 * Minimal Admin Command Center snapshot.
 *
 * Only select values rendered by /admin/dashboard are queried. Earlier
 * revisions also aggregated AI logs, catalog issues, RFQs, offers and every
 * feature flag even though the page did not render those fields. Those
 * unconsumed aggregates increased database work and Worker JSON processing
 * on a CPU-constrained runtime.
 */
async function queryAdminDashboardSnapshot(): Promise<AdminDashboardSnapshot> {
  const rows = await withHomepageQueryDiagnostics(
    "admin.dashboard-snapshot",
    () => db.$queryRaw<Array<{ dashboard: unknown }>>`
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
    `,
  );

  const dashboard = rows[0]?.dashboard as DashboardJson | undefined;
  if (!dashboard) {
    throw new Error("Admin dashboard snapshot query returned no row.");
  }

  return {
    ...dashboard,
    totalViews: { _sum: { viewCount: Number(dashboard.totalViews) } },
  };
}

// Module-local cache for the same global, non-user-specific admin snapshot.
// A short TTL reduces repeat Postgres Gateway calls and coalesces concurrent
// dashboard opens without introducing a second query or a Next cache runtime
// dependency. Tests bypass it to keep each assertion isolated.
let cachedDashboardSnapshot: AdminDashboardSnapshot | null = null;
let cachedDashboardSnapshotAt = 0;
let dashboardSnapshotInFlight: Promise<AdminDashboardSnapshot> | null = null;

export async function getAdminDashboardSnapshot(): Promise<AdminDashboardSnapshot> {
  if (process.env.NODE_ENV === "test" || process.env.VITEST) {
    return queryAdminDashboardSnapshot();
  }

  const now = Date.now();
  if (cachedDashboardSnapshot && now - cachedDashboardSnapshotAt < 30_000) {
    return cachedDashboardSnapshot;
  }
  if (dashboardSnapshotInFlight) return dashboardSnapshotInFlight;

  dashboardSnapshotInFlight = queryAdminDashboardSnapshot();
  try {
    const snapshot = await dashboardSnapshotInFlight;
    cachedDashboardSnapshot = snapshot;
    cachedDashboardSnapshotAt = Date.now();
    return snapshot;
  } finally {
    dashboardSnapshotInFlight = null;
  }
}
