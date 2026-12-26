import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getDataSource, getWidget } from "../../src/lib/admin/page-builder/widget-registry";

const root = process.cwd();
const homepageSource = readFileSync(path.join(root, "src/app/page.tsx"), "utf8");
const cachedQueriesSource = readFileSync(path.join(root, "src/lib/homepage-cached-queries.ts"), "utf8");

describe("public homepage renderer contracts", () => {
  it("uses the canonical database-backed homepage composition and cached independent sources", () => {
    expect(homepageSource).toContain('withHomepageFallback("homepage.sections", getCachedHomePageSections');
    expect(homepageSource).toContain('withHomepageFallback("category.catalog", getCachedCatalogCategories');
    expect(homepageSource).toContain('withHomepageFallback("brand.top", getCachedTopBrands');
    expect(homepageSource).toContain('withHomepageFallback("request.active", getCachedActiveRequests');
    expect(homepageSource).toContain('withHomepageFallback("article.published", getCachedArticles');
    expect(homepageSource).toContain("async function withHomepageFallback");
    expect(homepageSource).toContain("withHomepageQueryDiagnostics(queryName, operation)");
    expect(homepageSource).toContain("[homepage-section-fallback]");
    expect(homepageSource).toContain("db.listing.findMany");
    expect(homepageSource).toContain('withHomepageFallback("listing.stats", getCachedListingStats');
    expect(cachedQueriesSource).toContain('db.listing.groupBy({');
    expect(homepageSource).toContain('withHomepageFallback("brand.active-count", getCachedBrandCount');
    expect(homepageSource).toContain('withHomepageFallback("category.active-count", getCachedActiveCategoryCount');
    expect(cachedQueriesSource).toContain("getCachedActiveCategoryCount");
    expect(homepageSource).not.toContain('withHomepageQueryDiagnostics("listing.published-count"');
    expect(homepageSource).not.toContain('withHomepageQueryDiagnostics("listing.featured-count"');
    expect(homepageSource).not.toContain('withHomepageQueryDiagnostics("category.root-count"');
    expect(cachedQueriesSource).toContain("export const getCachedBrandCount = unstable_cache(");
    expect(homepageSource).toContain("getActiveStats");

    expect(cachedQueriesSource).toContain("db.homePageSection.findMany");
    expect(cachedQueriesSource).toContain("db.category.findMany");
    expect(cachedQueriesSource).toContain("db.brand.findMany");
    expect(cachedQueriesSource).toContain("db.buyRequest.findMany");
    expect(cachedQueriesSource).toContain("db.article.findMany");
  });

  it("keeps PageBuilder data sources registered for custom pages and preview flows", () => {
    const featured = getDataSource("listing.featured");
    expect(featured?.apiPath).toBe("/api/listings?sort=featured&limit=8");
    expect(featured?.permissions).toEqual([]);

    const categories = getDataSource("taxonomy.categories");
    expect(categories?.apiPath).toBe("/api/taxonomy/categories?root=true&layer=CATALOG&compact=1");
    expect(categories?.permissions).toEqual([]);
    expect(getWidget("category-grid")?.defaultDataSource).toBe("taxonomy.categories");
  });


  it("provides safe public sources while retaining permission-gated admin sources", () => {
    const expected = ["listing.latest.public", "taxonomy.categories", "brand.popular.public", "article.latest.public", "service.all.public"];
    for (const key of expected) expect(getDataSource(key)?.permissions).toEqual([]);
    expect(getDataSource("brand.popular.public")?.apiPath).toBe("/api/taxonomy/brands/public?sort=featured&limit=12");
    expect(getDataSource("article.latest.public")?.apiPath).toBe("/api/articles?limit=6");
    expect(getDataSource("service.all.public")?.apiPath).toBe("/api/services?limit=12");
    expect(getDataSource("brand.popular")?.permissions).toContain("brand.read");
    expect(getDataSource("article.latest")?.permissions).toContain("content.read");
    expect(getDataSource("service.all")?.permissions).toContain("content.read");
    expect(getWidget("listing-grid")?.defaultDataSource).toBe("listing.latest.public");
    expect(getWidget("article-list")?.defaultDataSource).toBe("article.latest.public");
    expect(getWidget("brand-grid")?.defaultDataSource).toBe("brand.popular.public");
    expect(getWidget("service-grid")?.defaultDataSource).toBe("service.all.public");
  });

  it("does not call admin-only APIs or mutate homepage configuration during public rendering", () => {
    expect(homepageSource).not.toContain("/api/admin/");
    expect(homepageSource).not.toMatch(/db\.homePageSection\.(create|createMany|update|updateMany|upsert|delete|deleteMany)\s*\(/);
  });

  it("does not call an admin-only site statistics endpoint from the public homepage", () => {
    expect(homepageSource).not.toContain("/api/admin/site-stats");
    expect(homepageSource).not.toContain("fetch('/api/site-stats");
    expect(homepageSource).toContain("getActiveStats");
    expect(homepageSource).not.toContain("31 استان");
  });
});
