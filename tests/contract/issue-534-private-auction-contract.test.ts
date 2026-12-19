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

  it("bounds admin auction create/update JSON bodies before parsing", () => {
    const createRoute = read("src/app/api/admin/auctions/route.ts");
    const updateRoute = read("src/app/api/admin/auctions/[id]/route.ts");
    expect(createRoute).toContain("readBoundedJson<Record<string, unknown>>(req, 16 * 1024)");
    expect(updateRoute).toContain("readBoundedJson<Record<string, unknown>>(req, 16 * 1024)");
    expect(createRoute).not.toContain("req.json().catch");
    expect(updateRoute).not.toContain("req.json().catch");
    expect(createRoute).toContain('typeof body.startDate === "string" ? new Date(body.startDate) : null');
    expect(updateRoute).toContain('typeof body.startDate !== "string"');
    expect(updateRoute).toContain('typeof body.endDate !== "string"');
  });

  it("does not turn auction API failures into a false empty state in the admin panel", () => {
    const adminPage = read("src/app/admin/auctions/page.tsx");
    expect(adminPage).toContain("const [loadError, setLoadError]");
    expect(adminPage).toContain("!res.ok || !json?.success || !Array.isArray(json.data)");
    expect(adminPage).toContain('role="alert"');
    expect(adminPage).toContain("اطلاعات قبلی نمایش داده می‌شود");
    expect(adminPage).toContain("onClick={load}");
    expect(adminPage).not.toContain("/* ignore */");
  });

  it("stores invite-only visibility, sealed bids and one invite per user/auction", () => {
    expect(schema).toContain('visibility    String    @default("PUBLIC")');
    expect(schema).toContain('sealedBids    Boolean   @default(false)');
    expect(schema).toContain('@@unique([auctionId, userId])');
    expect(migration).toMatch(/ADD COLUMN IF NOT EXISTS "visibility"/);
    expect(migration).toMatch(/CREATE TABLE IF NOT EXISTS "AuctionInvite"/);
    expect(migration).toContain("AuctionInvite_auctionId_userId_key");
  });

  it("keeps private auctions out of public discovery and gates detail access", () => {
    expect(publicList).toContain('visibility: "PUBLIC"');
    expect(publicDetail).toContain('if (base.visibility === "INVITE_ONLY")');
    expect(publicDetail).toContain("validInvite");
    expect(page).toContain('if (base.visibility === "INVITE_ONLY")');
    expect(publicDetail).toContain('where: { id, visibility: "PUBLIC", listing: { status: "PUBLISHED" } }');
    expect(page).toContain('where: { id, visibility: "PUBLIC", listing: { status: "PUBLISHED" } }');
    expect(publicDetail).toContain("buildPrivateAuctionDto");
    expect(page).toContain("PrivateAuctionDetailClient");
  });

  it("enforces invitations and keeps sealed competing bids private", () => {
    expect(bidService).toContain("tx.auctionInvite.findFirst");
    expect(bidService).toContain("if (sealed)");
    expect(bidService).toContain("existingOwnBid");
    expect(bidService).toContain("Do not fetch any competing bid while processing a sealed auction");
    expect(bidService).toContain('where: { auctionId: auction.id }');
    expect(publicDetail).toContain("const visibleBids = bidsVisible ? auction.bids : []");
    expect(page).toContain("const visibleBids = bidsVisible ? auction.bids : []");
    expect(bidService).toContain("minimumNextBid: committed.sealed ? undefined");
    expect(read("src/app/api/auctions/[id]/bids/route.ts")).toContain('typeof bid.minimumNextBid === "string"');
  });

  it("does not expose sealed winning amounts or winner identity to invited bidders", () => {
    const privateDto = read("src/lib/private-auction-dto.ts");
    expect(privateDto).toContain("viewerMode: \"INVITEE\" | \"SELLER\" | \"ADMIN\"");
    expect(privateDto).toContain("ownOffer");
    expect(privateDto).toContain("rankedOffers");
    expect(privateDto).not.toContain("bidderName:");
    expect(privateDto).not.toContain("sellerPhone:");
    expect(publicDetail).toContain("sellerExpectedPrice: base.listing.price");
    expect(publicDetail).not.toContain("listing: {\n          ...base.listing");
  });

  it("requires published listing visibility and consistent sealed-bid mode", () => {
    expect(page).toContain('where: { id, listing: { status: "PUBLISHED" } }');
    const adminAuction = read("src/app/api/admin/auctions/[id]/route.ts");
    expect(adminAuction).toContain('finalVisibility === "PUBLIC" && finalSealedBids');
    expect(bidService).toContain("sealed: true");
    expect(bidService).toContain("minimumNextBid: committed.sealed ? undefined");
  });

  it("sends audited invitations and requires an explicit seller decision", () => {
    expect(invitations).toContain("logAuditStrict");
    expect(invitations).toContain("marketplace.auction.invites.send");
    expect(bidService).toContain("logAuditStrict");
    expect(read("src/app/api/admin/auctions/route.ts")).toContain("logAuditStrict");
    expect(read("src/app/api/admin/auctions/[id]/route.ts")).toContain("logAuditStrict");

    expect(invitations).toContain("tx.notification.create");
    expect(invitations).toContain("برای شرکت در یک حراجی خصوصی HEAVIX دعوت شده‌اید");
    expect(invitations).not.toContain("auction.listing.title +");

    expect(invitations).toContain('auction.listing.status !== "PUBLISHED"');
    const inviteManager = read("src/components/admin/auctions/PrivateAuctionInviteManager.tsx");
    expect(inviteManager).toContain("candidates.slice(0, 100)");
    expect(inviteManager).toContain("Math.min(candidates.length, 100)");
    expect(sellerDecision).toContain('listing: { sellerId: seller.id }');
    expect(sellerDecision).toContain('sellerDecision: decision');
    expect(sellerDecision).toContain("logAuditStrict");
    expect(sellerDecision).toContain("updateMany");
    expect(sellerDecision).not.toContain("createOrder");
  });
});
