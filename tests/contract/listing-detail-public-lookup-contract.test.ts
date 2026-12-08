import { describe, expect, it } from "vitest";
import fs from "node:fs";

const source = fs.readFileSync("src/app/listings/[slug]/page.tsx", "utf8");

describe("public listing detail lookup contract", () => {
  it("uses the unique canonical slug lookup for both metadata and page rendering", () => {
    expect((source.match(/db\.listing\.findUnique\(/g) ?? []).length).toBe(2);
    expect(source).not.toContain("db.listing.findFirst(");
    expect(source).toContain("where: { slug }");
  });

  it("applies the same publication and supply-type policy after lookup", () => {
    expect((source.match(/!isSupplyListingType\(listing\.listingType\)/g) ?? []).length).toBe(2);
    expect(source).toContain('listing.status !== "PUBLISHED"');
    expect(source).toContain('robots: { index: false, follow: false }');
  });

  it("does not make the listing lookup depend on optional seller/model joins", () => {
    const pageLookup = source.split("db.listing.findUnique({")[2]?.split("db.category.findMany")[0] ?? "";
    expect(pageLookup).not.toContain("seller:");
    expect(pageLookup).not.toContain("model:");
    expect(source).toContain("listing.modelId");
    expect(source).toContain("db.productModel.findUnique");
  });
});
