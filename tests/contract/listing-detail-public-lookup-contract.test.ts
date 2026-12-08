import { describe, expect, it } from "vitest";
import fs from "node:fs";

const source = fs.readFileSync("src/app/listings/[slug]/page.tsx", "utf8");
const metadataStart = source.indexOf("export async function generateMetadata");
const pageStart = source.indexOf("export default async function ListingDetailPage");
const metadata = source.slice(metadataStart, pageStart);
const page = source.slice(pageStart);
const detailLookupStart = page.indexOf("db.listing.findFirst");
const detailLookupEnd = page.indexOf("db.category.findMany", detailLookupStart);
const detailLookup = page.slice(detailLookupStart, detailLookupEnd);

describe("public listing detail lookup contract", () => {
  it("uses the same published slug eligibility filters for metadata and page rendering", () => {
    for (const query of [metadata, detailLookup]) {
      expect(query).toContain('status: "PUBLISHED"');
      expect(query).toContain("listingType: { in: [...SUPPLY_LISTING_TYPES] }");
      expect(query).toContain("slug");
    }
  });

  it("uses an explicit select for the detail query, not findUnique with nested include", () => {
    expect(detailLookup).toContain("db.listing.findFirst");
    expect(detailLookup).toContain("select: {");
    expect(detailLookup).not.toContain("db.listing.findUnique");
    expect(detailLookup).not.toContain("include: {");
  });

  it("marks missing listings as non-indexable", () => {
    expect(metadata).toContain('robots: { index: false, follow: false }');
  });
});
