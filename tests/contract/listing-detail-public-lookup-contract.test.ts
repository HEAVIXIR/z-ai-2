import { describe, expect, it } from "vitest";
import fs from "node:fs";

const source = fs.readFileSync("src/app/listings/[slug]/page.tsx", "utf8");

describe("public listing detail lookup contract", () => {
  it("uses a unique slug lookup for page rendering while preserving metadata lookup behavior", () => {
    expect((source.match(/db\.listing\.findUnique\(/g) ?? []).length).toBe(1);
    expect((source.match(/db\.listing\.findFirst\(/g) ?? []).length).toBe(1);
    expect(source).toContain("where: { slug }");
  });

  it("applies the canonical supply allowlist and published-state gate to page rendering", () => {
    expect(source).toContain("SUPPLY_LISTING_TYPES");
    expect(source).toContain('status: "PUBLISHED" as const');
    expect(source).toContain("listingType: { in: [...SUPPLY_LISTING_TYPES] }");
    expect(source).toContain('robots: { index: false, follow: false }');
  });

  it("does not make the detail lookup depend on optional seller/model joins", () => {
    const pageLookup = source.split("where: publicListingWhere(slug)")[2]?.split("getCurrentUser()")[0] ?? "";
    expect(pageLookup).not.toContain("seller:");
    expect(pageLookup).not.toContain("model:");
    expect(source).toContain("listing.modelId");
    expect(source).toContain("db.productModel.findUnique");
  });
});
