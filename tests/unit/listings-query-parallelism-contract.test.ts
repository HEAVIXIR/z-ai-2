import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const source = readFileSync(
  path.join(process.cwd(), "src/app/listings/page.tsx"),
  "utf8",
);
const cache = readFileSync(
  path.join(process.cwd(), "src/lib/listing-directory-cache.ts"),
  "utf8",
);

describe("listings page query parallelism contract", () => {
  it("limits the initial category payload to the catalog layer through the shared cache", () => {
    expect(source).toContain("getCachedListingDirectoryCategories()");
    expect(cache).toContain('where: { active: true, layer: "CATALOG" }');
  });

  it("loads the selected province and its cities in the initial Promise.all through the shared cache", () => {
    expect(source).toContain("industryCategoryRows, selectedProvince, brandMatches] = await Promise.all([");
    expect(source).toContain("sp.province ? getCachedListingProvince(sp.province) : Promise.resolve(null)");
    expect(cache).toContain("async (provinceId: string) => db.province.findUnique(");
    expect(source).toContain("const cities = selectedProvince?.cities ?? []");
    expect(source).not.toContain("const province = await db.province.findUnique(");
  });

  it("loads category filter metadata concurrently with the listing rows", () => {
    expect(source).toContain("const filterableAttrsPromise: Promise<FilterableAttr[]>");
    expect(source).toContain("const [fetchedRows, filterableAttrs] = await Promise.all([");
    expect(source).toContain("filterableAttrsPromise,");
  });
});


describe("public listings query boundaries", () => {
  it("limits the public catalog to supply transaction types", () => {
    const page = readFileSync("src/app/listings/page.tsx", "utf8");
    expect(page).toContain("listingType: { in: [...SUPPLY_LISTING_TYPES] }");
    expect(page).toContain("isSupplyListingType(normalizedTxKey)");
    expect(page).toContain('{ in: [] }');
    expect(page).not.toContain('{ key: "WANTED", label: "درخواست" }');
    expect(page).toContain('{ key: "SERVICE_OFFER", label: "ارائه خدمت" }');
  });

  it("projects only the fields required by listing cards and the first image", () => {
    const page = readFileSync("src/app/listings/page.tsx", "utf8");
    expect(page).toContain("favoriteCount: true");
    expect(page).toContain("select: { url: true }");
    expect(page).not.toContain("include: {\n        brand:");
  });
});
