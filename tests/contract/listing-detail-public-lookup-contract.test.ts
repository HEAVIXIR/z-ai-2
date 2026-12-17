import { describe, expect, it } from "vitest";
import fs from "node:fs";

const source = fs.readFileSync("src/app/listings/[slug]/page.tsx", "utf8");
const metadataStart = source.indexOf("export async function generateMetadata");
const pageStart = source.indexOf("export default async function ListingDetailPage");
const metadata = source.slice(metadataStart, pageStart);
const page = source.slice(pageStart);
const detailLookupStart = page.indexOf("const loadListingWithoutExpiry");
const detailLookupEnd = page.indexOf("\n  if (!listing", detailLookupStart);
const detailLookup = page.slice(detailLookupStart, detailLookupEnd);

describe("public listing detail lookup contract", () => {
  it("uses a unique slug lookup and enforces public supply visibility after retrieval", () => {
    for (const section of [metadata, page]) {
      expect(section).toContain("db.listing.findUnique(");
      expect(section).toContain("where: { slug }");
      expect(section).toContain('listing.status !== "PUBLISHED"');
      expect(section).toContain("SUPPLY_LISTING_TYPES.includes(listing.listingType as");
    }
  });

  it("resolves the listing before parallel category and session queries", () => {
    const listingLookupPosition = page.indexOf("const loadListingWithoutExpiry");
    const parallelQueriesPosition = page.indexOf("const [headerCats, currentUser] = await Promise.all");

    expect(listingLookupPosition).toBeGreaterThan(-1);
    expect(parallelQueriesPosition).toBeGreaterThan(listingLookupPosition);
    expect(detailLookup).toContain("listingDetailSelectBase");
    expect(detailLookup).toContain("listingDetailSelectWithExpiry");
    expect(detailLookup).toContain("shouldSkipFeaturedExpiryColumnQuery");
    expect(detailLookup).toContain("select: listingDetailSelectBase");
    expect(detailLookup).not.toContain("db.listing.findFirst");
    expect(detailLookup).not.toContain("include: {");
  });

  it("marks missing listings as non-indexable", () => {
    expect(metadata).toContain('robots: { index: false, follow: false }');
  });
});
