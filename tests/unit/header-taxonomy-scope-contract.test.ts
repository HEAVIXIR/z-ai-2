import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (relativePath: string) =>
  readFileSync(path.join(process.cwd(), relativePath), "utf8");

describe("header taxonomy query contract", () => {
  it("uses the shared five-minute catalog cache for the global header", () => {
    const route = read("src/app/api/taxonomy/route.ts");
    const taxonomy = read("src/lib/listing-taxonomy.ts");
    expect(route).toContain('searchParams.get("scope") === "header"');
    expect(route).toContain("getHeaderCatalogRoots()");
    const start = route.indexOf('searchParams.get("scope") === "header"');
    const end = route.indexOf('searchParams.get("scope") === "listing"', start);
    const headerScope = route.slice(start, end);
    expect(headerScope).not.toContain("db.category.findMany");
    expect(taxonomy).toContain('["header-catalog-taxonomy-v1"]');
    expect(taxonomy).toContain("revalidate: 300");
    expect(taxonomy).toContain("HOMEPAGE_CACHE_TAGS.categories");
    expect(taxonomy).toContain('layer: "CATALOG"');
    expect(taxonomy).toContain("level: { lte: 2 }");
  });

  it("preserves machinery L2 families and other catalog roots", () => {
    const taxonomy = read("src/lib/listing-taxonomy.ts");
    expect(taxonomy).toContain('root.slug === "machinery" && child.children.length > 0');
    expect(taxonomy).toContain("return roots.map((root) => ({");
    expect(taxonomy).toContain("imageUrl: root.imageUrl");
    expect(taxonomy).toContain("sortOrder: root.sortOrder");
  });

  it("keeps the header scope limited to catalog data, not transaction/service/industry tables", () => {
    const route = read("src/app/api/taxonomy/route.ts");
    const taxonomy = read("src/lib/listing-taxonomy.ts");
    const start = route.indexOf('searchParams.get("scope") === "header"');
    const end = route.indexOf('searchParams.get("scope") === "listing"', start);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const headerScope = route.slice(start, end);
    expect(headerScope).not.toContain("db.transactionType");
    expect(headerScope).not.toContain("db.serviceType");
    expect(headerScope).not.toContain("db.applicationIndustry");

    const cacheStart = taxonomy.indexOf("const readHeaderCatalogRoots");
    const cacheEnd = taxonomy.indexOf("export async function getHeaderCatalogRoots", cacheStart);
    const cachedQuery = taxonomy.slice(cacheStart, cacheEnd);
    expect(cachedQuery).not.toContain("db.transactionType");
    expect(cachedQuery).not.toContain("getActiveServiceTypes");
    expect(cachedQuery).not.toContain("db.applicationIndustry");
  });
});
