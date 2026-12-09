import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("public listing detail slug lookup", () => {
  it("uses the unique slug index for metadata and page data, then checks visibility", () => {
    const page = read("src/app/listings/[slug]/page.tsx");
    expect((page.match(/db\.listing\.findUnique\(/g) ?? []).length).toBe(2);
    expect(page).toContain("normalizeListingSlug");
    expect(page).toContain('listing.status !== "PUBLISHED"');
    expect(page).toContain("SUPPLY_LISTING_TYPES.includes(listing.listingType as");
    expect(page).not.toContain('listingType: { in: [...SUPPLY_LISTING_TYPES] }');
  });
});
