import { describe, expect, it } from "vitest";
import { getAdminDashboardSnapshot } from "@/lib/admin/dashboard-snapshot";

const HAS_POSTGRES =
  process.env.DATABASE_URL?.startsWith("postgresql://") ||
  process.env.DATABASE_URL?.startsWith("postgres://");

describe.skipIf(!HAS_POSTGRES)("Admin dashboard PostgreSQL snapshot", () => {
  it("executes the bounded single-query snapshot against the real test schema", async () => {
    const snapshot = await getAdminDashboardSnapshot();

    expect(snapshot.totalListings).toEqual(expect.any(Number));
    expect(snapshot.publishedListings).toEqual(expect.any(Number));
    expect(snapshot.featuredListings).toEqual(expect.any(Number));
    expect(snapshot.totalBrands).toEqual(expect.any(Number));
    expect(snapshot.totalCategories).toEqual(expect.any(Number));
    expect(snapshot.totalViews._sum.viewCount).toEqual(expect.any(Number));

    expect(Array.isArray(snapshot.recentListings)).toBe(true);
    expect(snapshot.recentListings.length).toBeLessThanOrEqual(6);
    expect(Array.isArray(snapshot.recentRequests)).toBe(true);
    expect(snapshot.recentRequests.length).toBeLessThanOrEqual(5);

    for (const listing of snapshot.recentListings) {
      expect(typeof listing.id).toBe("string");
      expect(typeof listing.title).toBe("string");
      expect(typeof listing.viewCount).toBe("number");
    }
    for (const request of snapshot.recentRequests) {
      expect(typeof request.id).toBe("string");
      expect(typeof request.title).toBe("string");
    }
  });
});
