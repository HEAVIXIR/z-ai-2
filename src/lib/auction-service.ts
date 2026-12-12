/**
 * HEAVIX — Auction Service Layer (PHASE-P8-TRANSACTION)
 * ------------------------------------------------------------
 * Extracted business logic for the AUCTION domain — the existing
 * Auction + AuctionBid models (main HEAVIX schema, BigInt prices).
 *
 * Responsibilities:
 *   - createAuction({ listingId, startTime, endTime, startPrice,
 *       reservePrice?, userId })
 *       Create an Auction in SCHEDULED state against an existing
 *       Listing. Maps the task-spec field names (startTime/endTime)
 *       onto the actual schema fields (startDate/endDate). Computes
 *       a sensible minIncrement from startPrice (10% by default).
 *       Audited as `marketplace.auction.create`.
 *
 *   - placeBid(auctionId, bidderId, amount)
 *       Validate the auction is LIVE + amount > current leading bid +
 *       persist (demote prior leading bid). Audited as
 *       `marketplace.auction.bid`.
 *
 *   - endAuction(auctionId, userId)
 *       Find highest bid; if it >= reservePrice, set winner + winningBid
 *       + flag the bid `isWinning=true`; flip auction status to ENDED.
 *       No-reserve: highest bid always wins. No-bids: status → ENDED
 *       with no winner. Audited as `marketplace.auction.end`.
 *
 *   - getAuctionDetail(auctionId)
 *       Return auction + listing + bids (ordered desc by amount).
 *
 * Audit conventions (mirror wanted-service.ts):
 *   - Action keys: `marketplace.auction.create` | `marketplace.auction.bid`
 *     | `marketplace.auction.end`.
 *   - entityType: `Auction`.
 *   - actorType: `ADMIN` for create/end; `USER` for bid.
 *   - Auction close audit is strict and shares the serializable transaction.
 *     Create/bid audits retain their existing best-effort compatibility path.
 *
 * All DB calls go through the main HEAVIX PrismaClient (db) — the
 * Auction model lives in the main schema, NOT in store-schema.
 */

import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { logAudit, logAuditStrict } from "@/lib/audit";
import { getCurrentUser } from "@/lib/auth";

// ── Service error (maps to HTTP status in route handler) ──
export class AuctionServiceError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'AuctionServiceError';
  }
}

// ── Serializer (BigInt → string for JSON transport) ────
function serializeAuction(a: any) {
  return {
    ...a,
    startPrice: a.startPrice?.toString?.() ?? null,
    reservePrice: a.reservePrice?.toString?.() ?? null,
    minIncrement: a.minIncrement?.toString?.() ?? null,
    winningBid: a.winningBid?.toString?.() ?? null,
    startDate: a.startDate?.toISOString?.() ?? null,
    endDate: a.endDate?.toISOString?.() ?? null,
    createdAt: a.createdAt?.toISOString?.() ?? null,
    updatedAt: a.updatedAt?.toISOString?.() ?? null,
    bids: (a.bids ?? []).map((b: any) => ({
      ...b,
      amount: b.amount?.toString?.() ?? null,
      createdAt: b.createdAt?.toISOString?.() ?? null,
    })),
    listing: a.listing
      ? {
          ...a.listing,
          price: a.listing.price ? a.listing.price.toString() : null,
        }
      : a.listing,
  };
}

// ── Helper: coerce a value into a BigInt (or null on failure) ──
function toBigInt(v: unknown): bigint | null {
  if (v === null || v === undefined || v === '') return null;
  try {
    if (typeof v === 'bigint') return v;
    if (typeof v === 'number') return BigInt(Math.trunc(v));
    const s = String(v).replace(/[^\d-]/g, '');
    if (s === '' || s === '-') return null;
    return BigInt(s);
  } catch {
    return null;
  }
}

// ── createAuction ──────────────────────────────────────────
/**
 * Create a new Auction (status=SCHEDULED) against an existing Listing.
 *
 * Field mapping (task-spec → schema):
 *   - listingId    → Auction.listingId (required, references Listing)
 *   - startTime    → Auction.startDate (the schema field is `startDate`
 *                    but it's a DateTime; we treat it as the auction's
 *                    start time-of-day too)
 *   - endTime      → Auction.endDate
 *   - startPrice   → Auction.startPrice (BigInt)
 *   - reservePrice → Auction.reservePrice (BigInt?, optional)
 *   - userId       → actorId on the audit log
 *
 * We also synthesize:
 *   - title       = Listing.title (the schema requires a title)
 *   - minIncrement = max(100, ceil(startPrice * 0.1)) — a sensible
 *                   default of 10% of start price, min 100 Toman.
 *
 * @throws AuctionServiceError(400) on validation/lookup failure.
 * @throws AuctionServiceError(404) when listing doesn't exist.
 */
export async function createAuction(params: {
  listingId: string;
  startTime: Date;
  endTime: Date;
  startPrice: bigint | number | string;
  reservePrice?: bigint | number | string | null;
  userId: string;
}): Promise<any> {
  const {
    listingId,
    startTime,
    endTime,
    startPrice,
    reservePrice = null,
    userId,
  } = params;

  if (!listingId) {
    throw new AuctionServiceError(400, 'listingId الزامی است');
  }
  if (!userId) {
    throw new AuctionServiceError(400, 'userId الزامی است');
  }
  if (!startTime || !endTime || isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
    throw new AuctionServiceError(400, 'زمان شروع/پایان نامعتبر است');
  }
  if (endTime <= startTime) {
    throw new AuctionServiceError(
      400,
      'زمان پایان باید بعد از زمان شروع باشد',
    );
  }
  const sp = toBigInt(startPrice);
  if (sp === null || sp <= 0n) {
    throw new AuctionServiceError(400, 'قیمت شروع نامعتبر است');
  }
  const rp = reservePrice === null || reservePrice === undefined ? null : toBigInt(reservePrice);
  if (rp !== null && rp < 0n) {
    throw new AuctionServiceError(400, 'قیمت رزرو نامعتبر است');
  }

  const listing = await db.listing.findUnique({
    where: { id: listingId },
    select: { id: true, title: true, price: true, status: true },
  });
  if (!listing) {
    throw new AuctionServiceError(404, 'آگهی یافت نشد');
  }

  // minIncrement = max(100, ceil(startPrice * 0.1))
  const minIncrement = (() => {
    const tenPct = (sp * 10n) / 100n;
    return tenPct < 100n ? 100n : tenPct;
  })();

  const auction = await db.auction.create({
    data: {
      listingId,
      title: listing.title,
      description: null,
      startPrice: sp,
      reservePrice: rp,
      minIncrement,
      startDate: startTime,
      endDate: endTime,
      status: 'SCHEDULED',
    },
    include: {
      listing: { select: { id: true, title: true, slug: true, price: true } },
    },
  });

  await logAudit({
    actorId: userId,
    actorType: 'ADMIN',
    action: 'marketplace.auction.create',
    entityType: 'Auction',
    entityId: auction.id,
    after: {
      listingId,
      startDate: startTime.toISOString(),
      endDate: endTime.toISOString(),
      startPrice: sp.toString(),
      reservePrice: rp ? rp.toString() : null,
      minIncrement: minIncrement.toString(),
      status: 'SCHEDULED',
    },
    reason: `ایجاد مزایده برای آگهی ${listing.title}`,
  });

  return serializeAuction(auction);
}

// ── placeBid ──────────────────────────────────────────────
/**
 * Place a bid on an auction. Validates:
 *   - auction exists + status is LIVE (SCHEDULED/ENDED/CANCELLED refused)
 *   - current time is within [startDate, endDate]
 *   - amount > current leading bid (or startPrice if no bids) + minIncrement
 *   - bidder is resolved from the session (bidderId is the User.id)
 *
 * Demotes any prior `isWinning=true` bid + flags the new bid as winning.
 * Audited as `marketplace.auction.bid`.
 *
 * @throws AuctionServiceError(400) on validation/state-machine failure.
 * @throws AuctionServiceError(404) when auction doesn't exist.
 */
export async function placeBid(
  auctionId: string,
  bidderId: string,
  amount: bigint | number | string,
): Promise<any> {
  if (!auctionId) {
    throw new AuctionServiceError(400, 'auctionId الزامی است');
  }
  if (!bidderId) {
    throw new AuctionServiceError(401, 'برای شرکت در مزایده باید وارد شوید');
  }
  const amt = toBigInt(amount);
  if (amt === null || amt <= 0n) {
    throw new AuctionServiceError(400, 'مبلغ پیشنهاد نامعتبر است');
  }

  // Bids must be serialized: two buyers may submit at the same time.
  // Serializable isolation ensures only one transaction can advance the
  // leading amount from a given snapshot. Retry PostgreSQL serialization
  // conflicts so the losing request re-reads the new minimum and is rejected
  // with the correct next-bid amount instead of creating a second winner.
  let committed: {
    bid: { id: string; amount: bigint; createdAt: Date; isWinning: boolean };
    minimumNextBid: bigint;
    previousHigh: bigint;
    requiredMinimum: bigint;
    sealed: boolean;
  } | null = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      committed = await db.$transaction(async (tx) => {
        // Do not fetch any competing bid while processing a sealed auction.
        // Public-auction leader lookup happens only after the sealed branch below.
        const auction = await tx.auction.findUnique({
          where: { id: auctionId },
        });
        if (!auction) {
          throw new AuctionServiceError(404, 'مزایده یافت نشد');
        }

        const now = new Date();
        if (auction.status === 'CANCELLED') {
          throw new AuctionServiceError(400, 'این مزایده لغو شده است');
        }
        if (auction.status === 'ENDED' || now >= auction.endDate) {
          throw new AuctionServiceError(400, 'مزایده پایان یافته است');
        }
        if (now < auction.startDate) {
          throw new AuctionServiceError(400, 'مزایده هنوز آغاز نشده است');
        }

        const inviteOnly = auction.visibility === "INVITE_ONLY";
        const sealed = inviteOnly && auction.sealedBids;
        if (inviteOnly) {
          const invite = await tx.auctionInvite.findFirst({
            where: {
              auctionId: auction.id,
              userId: bidderId,
              status: { in: ["INVITED", "ACCEPTED"] },
              expiresAt: { gt: now },
            },
            select: { id: true },
          });
          if (!invite) {
            throw new AuctionServiceError(403, "برای شرکت در این مزایده دعوت معتبر ندارید");
          }
        }

        let bidderName = '';
        let bidderPhone = '';
        const user = await tx.user.findUnique({
          where: { id: bidderId },
          select: { id: true, firstName: true, lastName: true, mobile: true },
        });
        if (user) {
          bidderName = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || user.mobile || '';
          bidderPhone = user.mobile || '';
        }

        if (sealed) {
          // A sealed bid is private to its bidder. Participants may revise their
          // own offer until the deadline; no competing amount is read or exposed.
          if (amt < auction.startPrice) {
            throw new AuctionServiceError(
              400,
              `مبلغ پیشنهاد باید حداقل ${auction.startPrice.toLocaleString('fa-IR')} تومان باشد`,
            );
          }
          const existingOwnBid = await tx.auctionBid.findFirst({
            where: { auctionId: auction.id, bidderId },
            orderBy: { createdAt: "desc" },
            select: { id: true, amount: true },
          });
          const bid = existingOwnBid
            ? await tx.auctionBid.update({
                where: { id: existingOwnBid.id },
                data: { amount: amt, bidderName: bidderName || `کاربر ${bidderId.slice(-6)}`, bidderPhone: bidderPhone || "", isWinning: false },
                select: { id: true, amount: true, createdAt: true, isWinning: true },
              })
            : await tx.auctionBid.create({
                data: {
                  auctionId: auction.id,
                  bidderName: bidderName || `کاربر ${bidderId.slice(-6)}`,
                  bidderPhone: bidderPhone || "",
                  bidderId,
                  amount: amt,
                  isWinning: false,
                },
                select: { id: true, amount: true, createdAt: true, isWinning: true },
              });
          const previousHigh = existingOwnBid?.amount ?? auction.startPrice;
          await logAuditStrict({
            actorId: bidderId,
            actorType: "USER",
            action: "marketplace.auction.bid",
            entityType: "AuctionBid",
            entityId: bid.id,
            after: {
              auctionId,
              bidderId,
              amount: amt.toString(),
              previousHigh: previousHigh.toString(),
              minNext: auction.startPrice.toString(),
              isWinning: false,
              sealed: true,
            },
            reason: "پیشنهاد محرمانه برای حراجی خصوصی",
          }, tx);
          return {
            bid,
            previousHigh,
            requiredMinimum: auction.startPrice,
            minimumNextBid: auction.startPrice,
            sealed: true,
          };
        }

        const leading = await tx.auctionBid.findFirst({
          where: { auctionId: auction.id },
          orderBy: [{ amount: "desc" }, { createdAt: "asc" }],
          select: { id: true, amount: true, bidderId: true, isWinning: true },
        });
        const currentHighest = leading ? leading.amount : auction.startPrice;
        const minNext = currentHighest + auction.minIncrement;
        if (amt < minNext) {
          throw new AuctionServiceError(
            400,
            `مبلغ پیشنهاد باید حداقل ${minNext.toLocaleString('fa-IR')} تومان باشد`,
          );
        }

        // Clear any stale winner flag and create the new leader in the same
        // serializable transaction. A rollback leaves the previous leader intact.
        await tx.auctionBid.updateMany({
          where: { auctionId: auction.id, isWinning: true },
          data: { isWinning: false },
        });

        const bid = await tx.auctionBid.create({
          data: {
            auctionId: auction.id,
            bidderName: bidderName || `کاربر ${bidderId.slice(-6)}`,
            bidderPhone: bidderPhone || '',
            bidderId,
            amount: amt,
            isWinning: true,
          },
          select: { id: true, amount: true, createdAt: true, isWinning: true },
        });

        await logAuditStrict({
          actorId: bidderId,
          actorType: "USER",
          action: "marketplace.auction.bid",
          entityType: "AuctionBid",
          entityId: bid.id,
          after: {
            auctionId,
            bidderId,
            amount: amt.toString(),
            previousHigh: currentHighest.toString(),
            minNext: minNext.toString(),
            isWinning: bid.isWinning,
            sealed: false,
          },
          reason: `پیشنهاد ${amt.toString()} تومان برای مزایده ${auctionId}`,
        }, tx);
        return {
          bid,
          previousHigh: currentHighest,
          requiredMinimum: minNext,
          minimumNextBid: amt + auction.minIncrement,
          sealed,
        };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      break;
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
      if (code === 'P2034' && attempt < 2) continue;
      throw error;
    }
  }

  if (!committed) {
    throw new AuctionServiceError(409, 'ثبت پیشنهاد هم‌زمان است؛ لطفاً دوباره تلاش کنید.');
  }

  return {
    id: committed.bid.id,
    amount: committed.bid.amount.toString(),
    createdAt: committed.bid.createdAt.toISOString(),
    isWinning: committed.bid.isWinning,
    minimumNextBid: committed.sealed ? undefined : committed.minimumNextBid.toString(),
  };
}

// ── endAuction ────────────────────────────────────────────
/**
 * End an auction (status → ENDED). Selects the highest bid as the
 * winner IF its amount >= reservePrice (or there's no reserve).
 * Flags the winning bid `isWinning=true` + writes winnerId +
 * winnerName + winningBid onto the auction row.
 *
 * No-bids → status ENDED with no winner.
 * Highest-bid-below-reserve → status ENDED with no winner (the
 *   seller isn't obligated to sell).
 *
 * Idempotent: ending an already-ENDED auction is a no-op.
 *
 * @throws AuctionServiceError(404) when auction doesn't exist.
 * @throws AuctionServiceError(400) when auction is CANCELLED (can't end).
 */
export async function endAuction(
  auctionId: string,
  userId?: string | null,
): Promise<any> {
  if (!auctionId) throw new AuctionServiceError(400, "auctionId الزامی است");

  let result: any = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      result = await db.$transaction(async (tx) => {
        const existing = await tx.auction.findUnique({
          where: { id: auctionId },
          include: {
            listing: {
              select: { id: true, title: true, sellerId: true, slug: true, price: true },
            },
          },
        });
        if (!existing) throw new AuctionServiceError(404, "مزایده یافت نشد");
        if (existing.status === "ENDED") {
          return { auction: existing, endedNow: false, topBid: null, meetsReserve: false };
        }
        if (existing.status === "CANCELLED") {
          throw new AuctionServiceError(400, "مزایده لغوشده قابل اتمام نیست");
        }

        const topBid = await tx.auctionBid.findFirst({
          where: { auctionId },
          orderBy: [{ amount: "desc" }, { createdAt: "asc" }],
        });
        const meetsReserve = Boolean(
          topBid && (existing.reservePrice === null || topBid.amount >= existing.reservePrice),
        );
        const data: any = { status: "ENDED" };
        await tx.auctionBid.updateMany({
          where: { auctionId, isWinning: true },
          data: { isWinning: false },
        });
        if (topBid && meetsReserve) {
          data.winnerId = topBid.bidderId ?? null;
          data.winnerName = topBid.bidderName;
          data.winningBid = topBid.amount;
          await tx.auctionBid.update({
            where: { id: topBid.id },
            data: { isWinning: true },
          });
        }

        const auction = await tx.auction.update({
          where: { id: auctionId },
          data,
          include: {
            listing: {
              select: { id: true, title: true, sellerId: true, slug: true, price: true },
            },
            bids: { orderBy: { amount: "desc" } },
          },
        });

        if (auction.listing.sellerId) {
          await tx.notification.create({
            data: {
              userId: auction.listing.sellerId,
              type: "AUCTION_RESULT_READY",
              title: "نتیجه حراجی آماده بررسی است",
              body: meetsReserve && topBid
                ? `حراجی «${auction.title}» پایان یافته و بهترین پیشنهاد برای بررسی شما آماده است. پذیرش یا رد نهایی با شماست.`
                : `حراجی «${auction.title}» پایان یافته و پیشنهاد واجد شرایطی برای تأیید فروش ثبت نشده است.`,
              link: "/auctions/" + auctionId,
              data: JSON.stringify({
                auctionId,
                hasQualifiedOffer: meetsReserve,
                sellerDecision: auction.sellerDecision,
              }),
            },
          });
        }

        await logAuditStrict({
          actorId: userId ?? null,
          actorType: "ADMIN",
          action: "marketplace.auction.end",
          entityType: "Auction",
          entityId: auctionId,
          before: { status: existing.status },
          after: {
            status: "ENDED",
            winnerId: auction.winnerId,
            winnerName: auction.winnerName,
            winningBid: auction.winningBid?.toString?.() ?? null,
            hadBids: Boolean(topBid),
            metReserve: meetsReserve,
            sellerDecision: auction.sellerDecision,
          },
          reason: topBid
            ? meetsReserve
              ? "اتمام حراجی؛ بهترین پیشنهاد برای تصمیم صریح فروشنده ارسال شد."
              : "اتمام حراجی؛ بالاترین پیشنهاد به قیمت رزرو نرسید."
            : "اتمام حراجی بدون پیشنهاد.",
        }, tx);

        return { auction, endedNow: true, topBid, meetsReserve };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      break;
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error
        ? String((error as { code?: unknown }).code)
        : "";
      if (code === "P2034" && attempt < 2) continue;
      throw error;
    }
  }

  if (!result) {
    throw new AuctionServiceError(409, "پایان حراجی هم‌زمان است؛ لطفاً دوباره تلاش کنید.");
  }

  return serializeAuction(result.auction);
}
// ── getAuctionDetail ──────────────────────────────────────
/**
 * Return a single auction with its listing + all bids (ordered desc
 * by amount). Best-effort: appends the current user's bidderId if
 * available (for the UI to highlight "your bid").
 *
 * @throws AuctionServiceError(404) when auction doesn't exist.
 */
export async function getAuctionDetail(
  auctionId: string,
  viewerUserId?: string | null,
): Promise<any> {
  if (!auctionId) {
    throw new AuctionServiceError(400, 'auctionId الزامی است');
  }

  const auction = await db.auction.findUnique({
    where: { id: auctionId },
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          slug: true,
          price: true,
          status: true,
          listingType: true,
        },
      },
      bids: {
        orderBy: { amount: 'desc' },
      },
      _count: { select: { bids: true } },
    },
  });
  if (!auction) {
    throw new AuctionServiceError(404, 'مزایده یافت نشد');
  }

  const serialized = serializeAuction({
    ...auction,
    _count: undefined,
  });
  serialized.bidCount = auction._count.bids;

  // Best-effort: mark "isMine" on each bid so the UI can highlight.
  if (viewerUserId) {
    try {
      const user = await getCurrentUser();
      if (user?.id) {
        serialized.bids = (serialized.bids ?? []).map((b: any) => ({
          ...b,
          isMine: b.bidderId === user.id,
        }));
      }
    } catch {
      /* non-fatal — getCurrentUser is best-effort here */
    }
  }

  return serialized;
}
