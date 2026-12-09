import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";

type RecentListing = {
  id: string;
  title: string;
  viewCount: number;
  featured: boolean;
  brand: { name: string } | null;
  category: { icon: string | null } | null;
};

type RecentRequest = {
  id: string;
  title: string;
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
 * Shared, short-lived snapshot for the admin command center.
 *
 * The previous single raw-SQL statement scanned Listing and joined several
 * tables on every request. It also made the entire dashboard fail if any
 * optional recent-request relation/table was temporarily out of sync.
 *
 * The aggregate reads are now issued concurrently and cached for 30 seconds.
 * Only the fields rendered by the page are selected. No user/session data is
 * part of this cache, so it is safe to share between authorized admins.
 */
const getCachedAdminDashboardSnapshot = unstable_cache(
  async (): Promise<AdminDashboardSnapshot> => {
    const [
      totalListings,
      publishedListings,
      featuredListings,
      totalBrands,
      totalCategories,
      views,
      recentListings,
      recentRequests,
    ] = await Promise.all([
      db.listing.count(),
      db.listing.count({ where: { status: "PUBLISHED" } }),
      db.listing.count({ where: { status: "PUBLISHED", featured: true } }),
      db.brand.count(),
      db.category.count({ where: { parentId: null } }),
      db.listing.aggregate({ _sum: { viewCount: true } }),
      db.listing.findMany({
        orderBy: { createdAt: "desc" },
        take: 6,
        select: {
          id: true,
          title: true,
          viewCount: true,
          featured: true,
          brand: { select: { name: true } },
          category: { select: { icon: true } },
        },
      }),
      db.buyRequest.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: { id: true, title: true },
      }),
    ]);

    return {
      totalListings,
      publishedListings,
      featuredListings,
      totalBrands,
      totalCategories,
      totalViews: { _sum: { viewCount: views._sum.viewCount ?? 0 } },
      recentListings: recentListings as RecentListing[],
      recentRequests: recentRequests as RecentRequest[],
    };
  },
  ["admin-dashboard-snapshot-v3"],
  { revalidate: 30 },
);

export async function getAdminDashboardSnapshot(): Promise<AdminDashboardSnapshot> {
  return getCachedAdminDashboardSnapshot();
}
