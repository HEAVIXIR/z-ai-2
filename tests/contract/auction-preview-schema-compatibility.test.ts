import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const page = readFileSync(
  path.join(process.cwd(), "src/app/auctions/page.tsx"),
  "utf8",
);
const detailPage = readFileSync(
  path.join(process.cwd(), "src/app/auctions/[id]/page.tsx"),
  "utf8",
);

describe("Auction listing Preview schema compatibility", () => {
  it("uses an explicit scalar allowlist rather than selecting every Auction column", () => {
    const queryStart = page.indexOf("db.auction.findMany({");
    const queryEnd = page.indexOf("\n    });", queryStart);
    expect(queryStart).toBeGreaterThanOrEqual(0);
    expect(queryEnd).toBeGreaterThan(queryStart);
    const query = page.slice(queryStart, queryEnd);
    const select = query.slice(query.indexOf("select: {"));

    expect(query).toContain("select: {");
    expect(query).not.toContain("include: {");
    for (const field of ["id", "title", "startPrice", "minIncrement", "startDate", "endDate", "status"]) {
      expect(select).toMatch(new RegExp("\\b" + field + ":\\s*true"));
    }
  });

  it("filters public auctions and published listings and verifies the full private-auction schema", () => {
    expect(page).toContain('visibility: "PUBLIC"');
    expect(page).toContain('listing: { status: "PUBLISHED" }');
    const queryStart = page.indexOf("db.auction.findMany({");
    const queryEnd = page.indexOf("\n    });", queryStart);
    const select = page.slice(page.indexOf("select: {", queryStart), queryEnd);
    for (const field of ["visibility", "sealedBids", "sellerDecision", "sellerDecisionAt", "sellerDecisionById"]) {
      expect(select).toMatch(new RegExp("\\b" + field + ":\\s*true"));
    }
  });

  it("fails closed when any private-auction column is not yet migrated", () => {
    expect(page).toContain("isMissingPrivateAuctionSchema");
    expect(page).toContain('error.code === "P2022"');
    expect(page).toContain("if (!isMissingPrivateAuctionSchema(error)) throw error");
    expect(page).toContain("privateAuctionSchemaReady = false");
    expect(page).toContain("زیرساخت مزایده در حال آماده‌سازی است");
  });

  it("returns not-found rather than a 500 when private-auction columns or invite table are absent", () => {
    expect(detailPage).toContain("isMissingPrivateAuctionSchema");
    expect(detailPage).toContain('error.code === "P2022"');
    expect(detailPage).toContain('error.code === "P2021"');
    expect(detailPage).toContain("if (isMissingPrivateAuctionSchema(error)) return null");
    expect(detailPage).toContain('if (!base || base.status === "CANCELLED") notFound()');
  });

  it("keeps the listing, bid and count projections required by the UI", () => {
    const queryStart = page.indexOf("db.auction.findMany({");
    const queryEnd = page.indexOf("\n    });", queryStart);
    const query = page.slice(queryStart, queryEnd);
    expect(query).toContain("listing: {");
    expect(query).toContain("bids: {");
    expect(query).toContain("_count: {");
  });
});
