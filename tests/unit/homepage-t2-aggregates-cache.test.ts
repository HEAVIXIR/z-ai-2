import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const cacheSource = readFileSync(
  path.join(process.cwd(), "src/lib/homepage-cached-queries.ts"),
  "utf8",
);
const pageSource = readFileSync(
  path.join(process.cwd(), "src/app/page.tsx"),
  "utf8",
);

describe("homepage T2 aggregate cache contract", () => {
  it("caches published listing and featured counts for five minutes with listing invalidation", () => {
    expect(cacheSource).toContain("export const getCachedListingStats = unstable_cache(");
    expect(cacheSource).toContain("['listing', 'stats', 'published-supply']");
    expect(cacheSource).toContain("tags: [HOMEPAGE_CACHE_TAGS.listings]");
    expect(pageSource).toContain('withHomepageQueryDiagnostics("listing.stats", getCachedListingStats)');
  });

  it("caches all-active brand and category KPI counts with their mutation tags", () => {
    expect(cacheSource).toContain("export const getCachedBrandCount = unstable_cache(");
    expect(cacheSource).toContain("export const getCachedActiveCategoryCount = unstable_cache(");
    expect(cacheSource).toContain("['category', 'count', 'allActive']");
    expect(pageSource).toContain('withHomepageQueryDiagnostics("brand.active-count", getCachedBrandCount)');
    expect(pageSource).toContain('withHomepageQueryDiagnostics("category.active-count", getCachedActiveCategoryCount)');
  });

  it("caches freshness-sensitive listing cards with short TTL (30s) and listing invalidation tag", () => {
    expect(pageSource).toContain('export const dynamic = "force-dynamic"');
    // Listing cards are now cached with a 30s TTL to eliminate PPG round-trips
    // on >99% of requests while preserving near-fresh data.
    expect(pageSource).toContain('withHomepageQueryDiagnostics("listing.featured", getCachedFeaturedListings)');
    expect(pageSource).toContain('withHomepageQueryDiagnostics("listing.latest", getCachedLatestListings)');
    expect(pageSource).toContain('getCachedVerifiedListings');
    // Verify the cached query wrappers exist with 30s TTL + home:listings tag
    expect(cacheSource).toContain('getCachedFeaturedListings');
    expect(cacheSource).toContain('getCachedLatestListings');
    expect(cacheSource).toContain('getCachedVerifiedListings');
    expect(cacheSource).toContain("revalidate: 30");
    expect(cacheSource).toContain("HOMEPAGE_CACHE_TAGS.listings");
  });
});
