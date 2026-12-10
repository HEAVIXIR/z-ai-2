import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("HEAVIX listings explorer performance contract", () => {
  const page = readFileSync("src/app/listings/page.tsx", "utf8");
  const filterData = readFileSync("src/lib/listing-page-filters.ts", "utf8");

  it("loads shared category/location/industry metadata through the tagged cache", () => {
    expect(page).toContain("getListingPageFilterData()");
    expect(filterData).toContain("unstable_cache");
    expect(filterData).toContain("revalidate: 300");
    expect(filterData).toContain("HOMEPAGE_CACHE_TAGS.categories");
  });

  it("searches brands on demand instead of sending hundreds of options in initial HTML", () => {
    expect(page).toContain('type="search"');
    expect(page).toContain('name="brand"');
    expect(page).toContain("normalizedBrandSearch");
    expect(page).toContain("db.brand.findMany");
    expect(page).toContain('name: { contains: normalizedBrandSearch, mode: "insensitive" }');
    expect(page).not.toContain("allBrands");
    expect(filterData).not.toContain("db.brand.findMany");
  });

  it("selects only the fields rendered by listing cards", () => {
    const queryStart = page.indexOf("db.listing.findMany({");
    const queryEnd = page.indexOf("filterableAttrsPromise,", queryStart);
    expect(queryStart).toBeGreaterThan(-1);
    expect(queryEnd).toBeGreaterThan(queryStart);

    const query = page.slice(queryStart, queryEnd);
    expect(query).toContain("select: {");
    expect(query).not.toContain("include: {");
    for (const field of [
      "id: true",
      "slug: true",
      "title: true",
      "price: true",
      "priceType: true",
      "year: true",
      "city: true",
      "workingHours: true",
      "featured: true",
      "viewCount: true",
      "favoriteCount: true",
      "select: { url: true }",
    ]) {
      expect(query).toContain(field);
    }
  });

  it("bounds the initial listing render and provides stable pagination", () => {
    const queryStart = page.indexOf("db.listing.findMany({");
    const queryEnd = page.indexOf("filterableAttrsPromise,", queryStart);
    const query = page.slice(queryStart, queryEnd);

    expect(page).toContain("LISTINGS_PAGE_SIZE = 24");
    expect(query).toContain("skip: (currentPage - 1) * LISTINGS_PAGE_SIZE");
    expect(query).toContain("take: LISTINGS_PAGE_SIZE + 1");
    expect(query).toContain('{ id: "desc" }');
    expect(page).toContain("function buildPageUrl");
    expect(page).toContain('aria-label="صفحه‌بندی آگهی‌ها"');
    expect(page).toContain('copyListingSearchParams(params, sp, new Set(["page"]))');
    expect(page).toContain('new Set([removeKey, "page"');
  });

  it("uses the complete chip URL without adding a second listings prefix", () => {
    expect(page).toContain("href={buildChipUrl(sp, f.key)}");
    expect(page).not.toContain('href={`/listings?${buildChipUrl(sp, f.key)}`}');
  });

  it("does not copy unknown query keys into saved-search or filter links", () => {
    expect(page).toContain("function isListingSearchParam");
    expect(page).toContain("function copyListingSearchParams");
    expect(page).toContain("if (!isListingSearchParam(key)");
    expect(page).toContain('copyListingSearchParams(params, sp, new Set(["page"]))');
    expect(page).toContain('new Set(["transaction", "type", "page"])');
  });
});
