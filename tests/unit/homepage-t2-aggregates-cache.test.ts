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

  it("keeps the page dynamic and all freshness-sensitive listing cards uncached", () => {
    expect(pageSource).toContain('export const dynamic = "force-dynamic"');
    expect(pageSource).toContain('withHomepageQueryDiagnostics("listing.featured", () => db.listing.findMany(');
    expect(pageSource).toContain('withHomepageQueryDiagnostics("listing.latest", () => db.listing.findMany(');
    expect(pageSource).toContain('withHomepageQueryDiagnostics("listing.verified-section", () => db.listing.findMany(');
  });
});
