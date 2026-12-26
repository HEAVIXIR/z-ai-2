import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const page = readFileSync(path.join(process.cwd(), "src/app/auctions/page.tsx"), "utf8");
const detail = readFileSync(path.join(process.cwd(), "src/app/auctions/[id]/page.tsx"), "utf8");

describe("Auction Preview schema compatibility", () => {
  it("only exposes public auctions with published listings", () => {
    expect(page).toContain('visibility: "PUBLIC"');
    expect(page).toContain('listing: { status: "PUBLISHED" }');
  });
  it("fails closed when private-auction columns are absent", () => {
    expect(page).toContain("isMissingPrivateAuctionSchema");
    expect(page).toContain("privateAuctionSchemaReady = false");
    expect(page).toContain("زیرساخت مزایده در حال آماده‌سازی است");
  });
  it("returns not-found when detail columns or invite table are absent", () => {
    expect(detail).toContain('error.code === "P2022"');
    expect(detail).toContain('error.code === "P2021"');
    expect(detail).toContain('if (!base || base.status === "CANCELLED") notFound()');
  });
  it("never grants invite-only access when invite storage is missing", () => {
    expect(detail).toContain("if (isMissingPrivateAuctionSchema(error)) return null");
    expect(detail).toContain("if (!isAdmin && !isSeller && !validInvite) notFound()");
  });
});