import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..", "..");
const page = fs.readFileSync(
  path.join(ROOT, "src/app/listings/[slug]/page.tsx"),
  "utf8",
);

describe("Public listing detail visibility contract", () => {
  it("uses one published-supply predicate for metadata and page rendering", () => {
    expect(page).toContain("function publicListingWhere(slug: string)");
    expect(page).toContain('status: "PUBLISHED" as const');
    expect(page).toContain("listingType: { in: [...SUPPLY_LISTING_TYPES] }");
    expect(page).toContain("where: publicListingWhere(slug)");
    expect((page.match(/where: publicListingWhere\(slug\)/g) ?? []).length).toBe(2);
  });

  it("does not use a separate unfiltered unique-slug lookup for the detail page", () => {
    expect(page).not.toContain("db.listing.findUnique({");
    expect(page).toContain("if (!listing) {\n    notFound();\n  }");
  });

  it("keeps unavailable or non-public listings out of the index", () => {
    expect(page).toContain('robots: { index: false, follow: false }');
  });
});
