import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const read = (file: string) => readFileSync(resolve(process.cwd(), file), "utf8");

describe("public listings directory Worker CPU contract", () => {
  it("uses shared cached filter data instead of issuing repeated metadata queries during SSR", () => {
    const page = read("src/app/listings/page.tsx");
    const cache = read("src/lib/listing-directory-cache.ts");
    expect(page).toContain("normalizedBrandSearch");
    expect(page).toContain("normalizedBrandSearch\n      ? db.brand.findMany");
    expect(page).not.toContain("getCachedListingDirectoryBrands()");
    expect(page).toContain("getCachedListingDirectoryCategories()");
    expect(page).toContain("getCachedListingDirectoryIran()");
    expect(page).toContain("getCachedListingDirectoryIndustries()");
    expect(page).toContain("getCachedListingIndustryCategoryRows(sp.industry)");
    expect(page).toContain("getCachedListingProvince(sp.province)");
    expect(page).toContain("getCachedListingFilterableAttributes(cat.id)");
    expect(page).toContain("getCachedListingAttributeDefinitions(keys)");
    expect(page).not.toContain("db.category.findMany");
    expect(page).not.toContain("db.country.findFirst");
    expect(page).not.toContain("db.applicationIndustry.findMany");
    expect(page).not.toContain("db.categoryAttribute.findMany");
    expect(page).not.toContain("db.attributeDefinition.findMany");
    expect(cache.match(/unstable_cache\(/g)?.length).toBe(8);
    expect(cache).toContain("revalidate: 300");
  });

  it("defers the nonessential header catalog tree until user interaction", () => {
    const page = read("src/app/listings/page.tsx");
    expect(page).toContain('<Header categories={[]} deferNonessentialDataUntilInteraction />');
    expect(page).not.toContain("headerCatalogRoots");
    expect(page).not.toContain("HeaderCategoryNode");
  });
});
