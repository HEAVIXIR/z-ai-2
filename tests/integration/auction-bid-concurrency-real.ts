/**
 * Real PostgreSQL acceptance for public and sealed auction bid concurrency.
 *
 * Run:
 *   bunx vitest run --config vitest.integration.config.ts tests/integration/auction-bid-concurrency-real.ts
 *
 * The suite is skipped unless DATABASE_URL points to a PostgreSQL test database.
 * It creates isolated fixtures and removes them in afterAll; it never runs migrations.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
const { mockGetCurrentUser, mockGetCurrentUserId } = vi.hoisted(() => ({
  mockGetCurrentUser: vi.fn(),
  mockGetCurrentUserId: vi.fn(),
}));
vi.mock("@/lib/auth", () => ({
  getCurrentUser: mockGetCurrentUser,
  getCurrentUserId: mockGetCurrentUserId,
}));
vi.mock("@/lib/csrf", () => ({ checkCsrf: () => true }));
import { db } from "@/lib/db";
import { endAuction, placeBid } from "@/lib/auction-service";
import { POST as sellerDecisionPost } from "@/app/api/auctions/[id]/seller-decision/route";

const RUN =
  process.env.DATABASE_URL?.startsWith("postgresql://") ||
  process.env.DATABASE_URL?.startsWith("postgres://");

const suffix = `auction-concurrency-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const userIds: string[] = [];
const auctionIds: string[] = [];
const listingIds: string[] = [];
const auditEntityIds: string[] = [];

async function createUser(label: string) {
  const index = userIds.length + 1;
  const user = await db.user.create({
    data: {
      firstName: "Auction",
      lastName: label,
      email: `${suffix}-${label.toLowerCase()}-${index}@example.test`,
      mobile: `09${String(Date.now()).slice(-8)}${index}`,
      passwordHash: "integration-test-only",
      status: "ACTIVE",
      role: label === "Seller" ? "SELLER" : "BUYER",
    },
    select: { id: true, firstName: true, lastName: true, mobile: true },
  });
  userIds.push(user.id);
  return user;
}

async function createAuction(
  sellerId: string,
  visibility: "PUBLIC" | "INVITE_ONLY",
  sealedBids = false,
) {
  const listing = await db.listing.create({
    data: {
      slug: `${suffix}-${visibility.toLowerCase()}-${Date.now()}`,
      title: `Integration ${visibility} auction listing`,
      sellerId,
      sellerName: "Auction Seller",
      status: "PUBLISHED",
      listingType: "AUCTION",
    },
    select: { id: true },
  });
  listingIds.push(listing.id);

  const now = new Date();
  const auction = await db.auction.create({
    data: {
      listingId: listing.id,
      title: `Integration ${visibility} auction`,
      startPrice: 1_000n,
      minIncrement: 100n,
      startDate: new Date(now.getTime() - 60_000),
      endDate: new Date(now.getTime() + 60 * 60_000),
      status: "LIVE",
      visibility,
      sealedBids,
    },
    select: { id: true },
  });
  auctionIds.push(auction.id);
  return auction.id;
}

describe.skipIf(!RUN)("real PostgreSQL auction bid concurrency", () => {
  let seller: Awaited<ReturnType<typeof createUser>>;
  let bidderA: Awaited<ReturnType<typeof createUser>>;
  let bidderB: Awaited<ReturnType<typeof createUser>>;
  let uninvited: Awaited<ReturnType<typeof createUser>>;
  let publicAuctionId: string;
  let sealedAuctionId: string;
  let racingAuctionId: string;

  beforeAll(async () => {
    seller = await createUser("Seller");
    bidderA = await createUser("BidderA");
    bidderB = await createUser("BidderB");
    uninvited = await createUser("Uninvited");
    publicAuctionId = await createAuction(seller.id, "PUBLIC");
    sealedAuctionId = await createAuction(seller.id, "INVITE_ONLY", true);
    racingAuctionId = await createAuction(seller.id, "PUBLIC");
    auditEntityIds.push(sealedAuctionId);

    const expiresAt = new Date(Date.now() + 60 * 60_000);
    await db.auctionInvite.createMany({
      data: [bidderA, bidderB].map((bidder) => ({
        auctionId: sealedAuctionId,
        userId: bidder.id,
        status: "INVITED",
        expiresAt,
      })),
    });
  });

  afterAll(async () => {
    // Capture bid IDs before cascade deletion so their audit rows can also be removed.
    const bids = auctionIds.length
      ? await db.auctionBid.findMany({
          where: { auctionId: { in: auctionIds } },
          select: { id: true },
        }).catch(() => [])
      : [];
    auditEntityIds.push(...auctionIds, ...bids.map((bid) => bid.id));

    const errors: unknown[] = [];
    const cleanup = [
      () => auditEntityIds.length
        ? db.auditLog.deleteMany({ where: { entityId: { in: auditEntityIds } } })
        : Promise.resolve(),
      () => userIds.length && auctionIds.length
        ? db.notification.deleteMany({
            where: { userId: userIds[0], link: { in: auctionIds.map((id) => `/auctions/${id}`) } },
          })
        : Promise.resolve(),
      () => auctionIds.length
        ? db.auction.deleteMany({ where: { id: { in: auctionIds } } })
        : Promise.resolve(),
      () => listingIds.length
        ? db.listing.deleteMany({ where: { id: { in: listingIds } } })
        : Promise.resolve(),
      () => userIds.length
        ? db.user.deleteMany({ where: { id: { in: userIds } } })
        : Promise.resolve(),
    ];
    for (const operation of cleanup) {
      try { await operation(); } catch (error) { errors.push(error); }
    }
    if (errors.length) throw new AggregateError(errors, "Auction integration fixture cleanup failed");
  });

  it("serializes two identical public bids to exactly one winner", async () => {
    const results = await Promise.allSettled([
      placeBid(publicAuctionId, bidderA.id, 1_100n),
      placeBid(publicAuctionId, bidderB.id, 1_100n),
    ]);

    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter((result) => result.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const bids = await db.auctionBid.findMany({
      where: { auctionId: publicAuctionId },
      orderBy: { createdAt: "asc" },
    });
    expect(bids).toHaveLength(1);
    expect(bids[0].amount).toBe(1_100n);
    expect(bids.filter((bid) => bid.isWinning)).toHaveLength(1);
    expect(bids[0].isWinning).toBe(true);
  });

  it("retries a serializable end-auction conflict and never leaves an ended auction with an unranked bid", async () => {
    const results = await Promise.allSettled([
      placeBid(racingAuctionId, bidderA.id, 1_100n),
      endAuction(racingAuctionId, seller.id),
    ]);
    expect(results[1].status).toBe("fulfilled");

    const [auction, bids] = await Promise.all([
      db.auction.findUnique({
        where: { id: racingAuctionId },
        select: { status: true, winnerId: true, winningBid: true },
      }),
      db.auctionBid.findMany({ where: { auctionId: racingAuctionId } }),
    ]);
    expect(auction?.status).toBe("ENDED");
    if (bids.length === 0) {
      expect(auction?.winnerId).toBeNull();
      expect(auction?.winningBid).toBeNull();
    } else {
      expect(bids).toHaveLength(1);
      expect(auction?.winnerId).toBe(bids[0].bidderId);
      expect(auction?.winningBid).toBe(bids[0].amount);
      expect(bids[0].isWinning).toBe(true);
    }
  });

  it("keeps private sealed bids independent and permits only each bidder to revise their own offer", async () => {
    const [resultA, resultB] = await Promise.all([
      placeBid(sealedAuctionId, bidderA.id, 1_300n),
      placeBid(sealedAuctionId, bidderB.id, 1_400n),
    ]);

    expect(resultA.isWinning).toBe(false);
    expect(resultB.isWinning).toBe(false);
    expect(resultA.minimumNextBid).toBe("1000");
    expect(resultB.minimumNextBid).toBe("1000");

    const revised = await placeBid(sealedAuctionId, bidderA.id, 1_500n);
    expect(revised.id).toBe(resultA.id);

    const bids = await db.auctionBid.findMany({
      where: { auctionId: sealedAuctionId },
      orderBy: { bidderId: "asc" },
    });
    expect(bids).toHaveLength(2);
    expect(bids.find((bid) => bid.bidderId === bidderA.id)?.amount).toBe(1_500n);
    expect(bids.find((bid) => bid.bidderId === bidderB.id)?.amount).toBe(1_400n);
    expect(bids.every((bid) => !bid.isWinning)).toBe(true);
  });

  it("requires the seller's explicit decision after a private auction ends and never creates a deal automatically", async () => {
    const makeRequest = (decision: "ACCEPTED" | "REJECTED") =>
      new Request(`https://heavix.test/api/auctions/${sealedAuctionId}/seller-decision`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ decision }),
      });
    const params = { params: Promise.resolve({ id: sealedAuctionId }) };

    mockGetCurrentUser.mockResolvedValue({ id: seller.id });
    const beforeEnd = await sellerDecisionPost(makeRequest("ACCEPTED"), params);
    expect(beforeEnd.status).toBe(409);

    await db.auction.update({
      where: { id: sealedAuctionId },
      data: { endDate: new Date(Date.now() - 1_000) },
    });
    await endAuction(sealedAuctionId, seller.id);

    const ended = await db.auction.findUnique({
      where: { id: sealedAuctionId },
      select: { status: true, sellerDecision: true, winnerId: true, winningBid: true },
    });
    expect(ended?.status).toBe("ENDED");
    expect(ended?.sellerDecision).toBe("PENDING");
    expect(ended?.winnerId).toBeTruthy();
    expect(ended?.winningBid).toBe(1_500n);
    expect(await db.deal.count({ where: { listingId: listingIds[1] } })).toBe(0);

    mockGetCurrentUser.mockResolvedValue({ id: bidderA.id });
    const nonSeller = await sellerDecisionPost(makeRequest("ACCEPTED"), params);
    expect(nonSeller.status).toBe(403);

    mockGetCurrentUser.mockResolvedValue({ id: seller.id });
    const accepted = await sellerDecisionPost(makeRequest("ACCEPTED"), params);
    expect(accepted.status).toBe(200);
    const finalAuction = await db.auction.findUnique({
      where: { id: sealedAuctionId },
      select: { sellerDecision: true, sellerDecisionById: true },
    });
    expect(finalAuction?.sellerDecision).toBe("ACCEPTED");
    expect(finalAuction?.sellerDecisionById).toBe(seller.id);
    expect(await db.deal.count({ where: { listingId: listingIds[1] } })).toBe(0);
  });

  it("rejects a bidder who has no valid invitation to a private auction", async () => {
    await expect(placeBid(sealedAuctionId, uninvited.id, 1_600n)).rejects.toMatchObject({
      status: 403,
    });
    const bidCount = await db.auctionBid.count({ where: { auctionId: sealedAuctionId } });
    expect(bidCount).toBe(2);
  });
});
