import { describe, expect, it } from "vitest";
import fs from "node:fs";

const source = fs.readFileSync("src/app/listings/[slug]/page.tsx", "utf8");

describe("public listing detail lookup contract", () => {
  it("uses the same published-supply slug predicate for metadata and page rendering", () => {
    expect((source.match(/db\\.listing\\.findFirst\\(/g) ?? []).length).toBe(2);
    expect((source.match(/where: publicListingWhere\\(slug\\)/g) ?? []).length).toBe(2);
    expect(source).toContain("function publicListingWhere(slug: string)");
    expect(source).not.toContain("db.listing.findUnique({");
  });

  it("applies the canonical supply allowlist and published-state gate to both lookups", () => {
    expect(source).toContain("SUPPLY_LISTING_TYPES");
    expect(source).toContain('status: "PUBLISHED" as const');
    expect(source).toContain("listingType: { in: [...SUPPLY_LISTING_TYPES] }");
    expect(source).toContain('robots: { index: false, follow: false }');
  });

  it("does not make the detail lookup depend on optional seller/model joins", () => {
    expect(source).toContain("listing.modelId");
    expect(source).toContain("db.productModel.findUnique");
    expect(source).toContain("getCurrentUser()");
  });
});
