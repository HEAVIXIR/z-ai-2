import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (relativePath: string) =>
  readFileSync(path.join(process.cwd(), relativePath), "utf8");

describe("header taxonomy query contract", () => {
  it("requests only the catalog tree needed by the global header", () => {
    const header = read("src/components/layout/Header.tsx");
    const route = read("src/app/api/taxonomy/route.ts");
    expect(header).toContain('fetch("/api/taxonomy?scope=header"');
    expect(route).toContain('searchParams.get("scope") === "header"');
    const taxonomy = read("src/lib/listing-taxonomy.ts");
    expect(route).toContain("getHeaderCatalogRoots()");
    expect(taxonomy).toContain("const readHeaderCatalogRoots = unstable_cache(");
    expect(taxonomy).toContain('where: { active: true, layer: "CATALOG", level: { lte: 2 } }');
  });

  it("preserves machinery L2 families and other catalog roots", () => {
    const route = read("src/app/api/taxonomy/route.ts");
    const taxonomy = read("src/lib/listing-taxonomy.ts");
    expect(taxonomy).toContain('withGrandchildren && node.children.length > 0');
    expect(taxonomy).toContain('node.children.map((child) => toChild(child, root.slug === "machinery"))');
    expect(taxonomy).toContain('.filter((root) => root.layer === layer)');
    expect(taxonomy).toContain('catalogRoots: byLayer("CATALOG")');
    expect(route).toContain("return NextResponse.json(\n        { catalogRoots }");
  });

  it("uses a short shared edge cache while keeping browser responses revalidated", () => {
    const route = read("src/app/api/taxonomy/route.ts");
    expect(route).toContain("PUBLIC_TAXONOMY_CACHE_CONTROL");
    expect(route).toContain("public, max-age=0, s-maxage=60, stale-while-revalidate=300");
    expect(route.match(/PUBLIC_TAXONOMY_CACHE_CONTROL/g)?.length).toBe(4);
  });

  it("does not fetch transaction, service or industry tables in the header scope", () => {
    const route = read("src/app/api/taxonomy/route.ts");
    const start = route.indexOf('searchParams.get("scope") === "header"');
    const end = route.indexOf('searchParams.get("scope") === "listing"', start);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const headerScope = route.slice(start, end);
    expect(headerScope).not.toContain("db.transactionType");
    expect(headerScope).not.toContain("db.serviceType");
    expect(headerScope).not.toContain("db.applicationIndustry");
  });
});
