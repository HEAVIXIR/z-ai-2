import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("HEAVIX listings explorer performance contract", () => {
  const page = readFileSync("src/app/listings/page.tsx", "utf8");
  const filterData = readFileSync("src/lib/listing-page-filters.ts", "utf8");

  it("loads shared brand/category/location/industry metadata through the tagged cache", () => {
    expect(page).toContain("getListingPageFilterData()");
    expect(filterData).toContain("unstable_cache");
    expect(filterData).toContain("revalidate: 300");
    expect(filterData).toContain("HOMEPAGE_CACHE_TAGS.brands");
    expect(filterData).toContain("HOMEPAGE_CACHE_TAGS.categories");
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

  it("does not copy unknown query keys into saved-search or filter links", () => {
    expect(page).toContain("function isListingSearchParam");
    expect(page).toContain("function copyListingSearchParams");
    expect(page).toContain("if (!isListingSearchParam(key)");
    expect(page).toContain("copyListingSearchParams(params, sp)");
    expect(page).toContain('new Set(["transaction", "type"])');
  });
});
