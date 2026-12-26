import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (file: string) =>
  readFileSync(path.join(process.cwd(), file), "utf8");

const categoriesRoute = read("src/app/api/taxonomy/categories/route.ts");
const categoryDetailRoute = read("src/app/api/taxonomy/categories/[id]/route.ts");
const locationsRoute = read("src/app/api/locations/route.ts");
const locationsMutations = read("src/app/api/locations/[id]/route.ts");
const locationCache = read("src/lib/location-cache.ts");
const listingTaxonomy = read("src/lib/listing-taxonomy.ts");
const serviceTypesCache = read("src/lib/service-type-cache.ts");
const transactionTypesRoute = read("src/app/api/transaction-types/route.ts");
const listingEditForm = read("src/app/admin/listings/[id]/edit/ListingEditForm.tsx");
const productList = read("src/app/admin/products/ProductsAdminClient.tsx");
const productEdit = read("src/app/admin/products/[id]/edit/ProductEditForm.tsx");

describe("Worker CPU-sensitive catalog API cache contract", () => {
  it("caches full and compact category catalog queries and keeps the full response contract", () => {
    expect(categoriesRoute).toContain("readFullCategoryRows = unstable_cache");
    expect(categoriesRoute).toContain("readCompactCategoryRows = unstable_cache");
    expect(categoriesRoute).toContain('searchParams.get("compact") === "1"');
    expect(categoriesRoute).toContain('searchParams.get("maxLevel")');
    expect(categoriesRoute).toContain("HOMEPAGE_CACHE_TAGS.categories");
    expect(categoryDetailRoute).toContain("readCategoryDetail = unstable_cache");
  });

  it("uses compact depth-limited category payloads in listing and product pickers", () => {
    expect(listingEditForm).toContain("/api/taxonomy/categories?layer=CATALOG&maxLevel=2&compact=1");
    expect(productList).toContain("/api/taxonomy/categories?layer=CATALOG&maxLevel=2&compact=1");
    expect(productEdit).toContain("/api/taxonomy/categories?layer=CATALOG&maxLevel=2&compact=1");
  });

  it("caches location lookups and invalidates after admin mutations", () => {
    expect(locationCache).toContain("unstable_cache");
    expect(locationCache).toContain('LOCATION_CACHE_TAG = "locations"');
    expect(locationsRoute).toContain("getCachedDefaultLocationBundle");
    expect(locationsRoute).toContain("safelyInvalidateLocationCache()");
    expect(locationsMutations).toContain("safelyInvalidateLocationCache()");
    expect(locationsRoute).toContain('s-maxage=300');
  });

  it("shares cached service types with listing taxonomy and keeps transaction types edge-cacheable", () => {
    expect(listingTaxonomy).toContain("readListingTaxonomy = unstable_cache");
    expect(listingTaxonomy).toContain("SERVICE_TYPES_CACHE_TAG");
    expect(serviceTypesCache).toContain("readActiveServiceTypes = unstable_cache");
    expect(transactionTypesRoute).toContain('s-maxage=60');
  });
});
