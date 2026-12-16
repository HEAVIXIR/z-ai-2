import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
const read = (file: string) => fs.readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("listing explorer pagination and query performance", () => {
  it("uses bounded deterministic pagination while preserving the supply-only listing contract", () => {
    const page = read("src/app/listings/page.tsx");
    expect(page).toContain("const LISTINGS_PAGE_SIZE = 24");
    expect(page).toContain("const MAX_LISTINGS_PAGE = 500");
    expect(page).toContain("skip: (currentPage - 1) * LISTINGS_PAGE_SIZE");
    expect(page).toContain("take: LISTINGS_PAGE_SIZE + 1");
    expect(page).toContain('orderBy: [{ featured: "desc" }, { publishedAt: { sort: "desc", nulls: "last" } }, { id: "desc" }]');
    expect(page).toContain("hasNextPage = currentPage < MAX_LISTINGS_PAGE && fetchedRows.length > LISTINGS_PAGE_SIZE");
    expect(page).toContain("buildPageUrl(sp, currentPage + 1)");
    expect(page).toContain("SUPPLY_LISTING_TYPES");
    expect(page).toContain("isSupplyListingType");
  });

  it("does not render the full brand catalog and searches matching active brands on demand", () => {
    const page = read("src/app/listings/page.tsx");
    expect(page).not.toContain("getCachedListingDirectoryBrands()");
    expect(page).toContain("normalizedBrandSearch");
    expect(page).toContain("db.brand.findMany");
    expect(page).toContain('nameEn: { contains: normalizedBrandSearch, mode: "insensitive" }');
    expect(page).toContain('type="search"');
    expect(page).toContain('where.brandId = { in: brandMatches.map((brand) => brand.id) }');
  });

  it("resets page offsets when filters change and preserves supported query params", () => {
    const page = read("src/app/listings/page.tsx");
    expect(page).toContain('new Set(["page"])');
    expect(page).toContain('new Set(["transaction", "type", "page"])');
    expect(page).toContain('new Set([removeKey, "page"');
    expect(page).toContain('href={buildChipUrl(sp, f.key)}');
    expect(page).toContain('params.set("page", String(page))');
  });
});

describe("header taxonomy cache", () => {
  it("uses a shared tagged cache for the narrow catalog header tree", () => {
    const helper = read("src/lib/listing-taxonomy.ts");
    const route = read("src/app/api/taxonomy/route.ts");
    expect(helper).toContain('["header-catalog-taxonomy-v1"]');
    expect(helper).toContain('{ revalidate: 300, tags: ["listing-directory", "taxonomy"] }');
    expect(route).toContain("getHeaderCatalogRoots");
    expect(route).toContain("const catalogRoots = await getHeaderCatalogRoots()");
  });
});
