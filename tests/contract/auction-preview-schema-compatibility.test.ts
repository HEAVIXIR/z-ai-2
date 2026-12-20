import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const page = readFileSync(
  path.join(process.cwd(), "src/app/auctions/page.tsx"),
  "utf8",
);

describe("Auction listing Preview schema compatibility", () => {
  it("uses an explicit scalar allowlist instead of selecting every Auction column", () => {
    const queryStart = page.indexOf("db.auction.findMany({");
    const queryEnd = page.indexOf("\n    }),", queryStart);
    expect(queryStart).toBeGreaterThanOrEqual(0);
    expect(queryEnd).toBeGreaterThan(queryStart);
    const query = page.slice(queryStart, queryEnd);

    expect(query).toContain("select: {");
    expect(query).not.toContain("include: {");
    for (const field of ["id", "title", "startPrice", "minIncrement", "startDate", "endDate", "status"]) {
      expect(query).toMatch(new RegExp("\\b" + field + ":\\s*true"));
    }
  });

  it("does not request private-auction columns before their separately gated migration", () => {
    const queryStart = page.indexOf("db.auction.findMany({");
    const queryEnd = page.indexOf("\n    }),", queryStart);
    const query = page.slice(queryStart, queryEnd);
    for (const field of ["visibility", "sealedBids", "sellerDecision", "sellerDecisionAt", "sellerDecisionById"]) {
      expect(query).not.toMatch(new RegExp("\\b" + field + "\\s*:"));
    }
    expect(query).toContain("listing: {");
    expect(query).toContain("bids: {");
    expect(query).toContain("_count: {");
  });
});
