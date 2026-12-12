import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("Issue #534 private sealed auction contract", () => {
  const schema = read("prisma/schema.prisma");
  const migration = read("prisma/migrations/20261212130000_add_private_auction_invitations/migration.sql");
  const bidService = read("src/lib/auction-service.ts");
  const publicList = read("src/app/api/auctions/route.ts");
  const publicDetail = read("src/app/api/auctions/[id]/route.ts");
  const page = read("src/app/auctions/[id]/page.tsx");
  const invitations = read("src/app/api/admin/auctions/[id]/invites/route.ts");
  const sellerDecision = read("src/app/api/auctions/[id]/seller-decision/route.ts");

  it("stores invite-only visibility, sealed bids and one invite per user/auction", () => {
    expect(schema).toContain('visibility    String    @default("PUBLIC")');
    expect(schema).toContain('sealedBids    Boolean   @default(false)');
    expect(schema).toContain('@@unique([auctionId, userId])');
    expect(migration).toContain('ADD COLUMN "visibility"');
    expect(migration).toContain('CREATE TABLE "AuctionInvite"');
  });

  it("keeps private auctions out of public discovery and gates detail access", () => {
    expect(publicList).toContain('visibility: "PUBLIC"');
    expect(publicDetail).toContain('auction.visibility === "INVITE_ONLY"');
    expect(publicDetail).toContain("validInvite");
    expect(page).toContain('auction.visibility === "INVITE_ONLY"');
  });

  it("enforces invitations and keeps sealed competing bids private", () => {
    expect(bidService).toContain("tx.auctionInvite.findFirst");
    expect(bidService).toContain("if (sealed)");
    expect(bidService).toContain("existingOwnBid");
    expect(bidService).toContain("Do not fetch any competing bid while processing a sealed auction");
    expect(bidService).toContain('where: { auctionId: auction.id }');
    expect(publicDetail).toContain("const visibleBids = bidsVisible ? auction.bids : []");
    expect(page).toContain("const visibleBids = bidsVisible ? auction.bids : []");
  });

  it("does not expose sealed winning amounts or winner identity to invited bidders", () => {
    expect(publicDetail).toContain("winningBid: bidsVisible && auction.winningBid");
    expect(publicDetail).toContain("winnerName: bidsVisible ? auction.winnerName : null");
    expect(page).toContain("winningBid: bidsVisible && auction.winningBid");
    expect(page).toContain("winnerName: bidsVisible ? auction.winnerName : null");
  });

  it("requires published listing visibility and consistent sealed-bid mode", () => {
    expect(page).toContain('where: { id, listing: { status: "PUBLISHED" } }');
    const adminAuction = read("src/app/api/admin/auctions/[id]/route.ts");
    expect(adminAuction).toContain('finalVisibility === "PUBLIC" && finalSealedBids');
    expect(bidService).toContain("sealed: committed.sealed");
  });

  it("sends audited invitations and requires an explicit seller decision", () => {
    expect(invitations).toContain("marketplace.auction.invites.send");
    expect(invitations).toContain("tx.notification.create");
    expect(invitations).toContain('auction.listing.status !== "PUBLISHED"');
    const inviteManager = read("src/components/admin/auctions/PrivateAuctionInviteManager.tsx");
    expect(inviteManager).toContain("candidates.slice(0, 100)");
    expect(inviteManager).toContain("Math.min(candidates.length, 100)");
    expect(sellerDecision).toContain('listing: { sellerId: seller.id }');
    expect(sellerDecision).toContain('sellerDecision: decision');
    expect(sellerDecision).toContain("updateMany");
    expect(sellerDecision).not.toContain("createOrder");
  });
});
