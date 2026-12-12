import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import {
  buildPrivateAuctionDto,
  buildPrivateTechnicalAttributes,
} from "@/lib/private-auction-dto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Args {
  params: Promise<{ id: string }>;
}

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "زمان‌بندی‌شده",
  LIVE: "در حال برگزاری",
  ENDED: "پایان‌یافته",
  CANCELLED: "لغوشده",
};

function deriveLiveStatus(a: { status: string; startDate: Date; endDate: Date }): "LIVE" | "UPCOMING" | "ENDED" {
  const now = new Date();
  if (a.status === "ENDED" || a.status === "CANCELLED") return "ENDED";
  if (now < a.startDate) return "UPCOMING";
  if (now > a.endDate) return "ENDED";
  return "LIVE";
}

export async function GET(_req: Request, { params }: Args) {
  try {
    const { id } = await params;
    const base = await db.auction.findFirst({
      where: { id, listing: { status: "PUBLISHED" } },
      select: {
        id: true,
        status: true,
        visibility: true,
        sealedBids: true,
        sellerDecision: true,
        winnerId: true,
        startPrice: true,
        startDate: true,
        endDate: true,
        listing: {
          select: {
            sellerId: true,
            price: true,
            year: true,
            workingHours: true,
            condition: true,
            modelName: true,
            brand: { select: { name: true } },
            model: { select: { name: true } },
            category: { select: { name: true } },
            attributeValues: {
              select: {
                textValue: true,
                numberValue: true,
                booleanValue: true,
                dateValue: true,
                unit: true,
                optionId: true,
                attribute: {
                  select: {
                    key: true,
                    type: true,
                    name: true,
                    labelFa: true,
                    visibleOnDetail: true,
                    unit: true,
                    options: { select: { id: true, value: true, label: true } },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!base) return NextResponse.json({ error: "Auction not found" }, { status: 404 });
    if (base.status === "CANCELLED") {
      return NextResponse.json({ error: "این مزایده لغو شده است" }, { status: 410 });
    }

    const viewer = await getCurrentUser();
    const isAdmin = viewer ? await hasPermission(viewer.id, "auction.read") : false;
    const isSeller = Boolean(viewer && viewer.id === base.listing.sellerId);
    const now = new Date();

    if (base.visibility === "INVITE_ONLY") {
      const validInvite = viewer && !isSeller && !isAdmin
        ? await db.auctionInvite.findFirst({
            where: {
              auctionId: base.id,
              userId: viewer.id,
              status: { in: ["INVITED", "ACCEPTED"] },
              expiresAt: { gt: now },
            },
            select: { id: true, expiresAt: true },
          })
        : null;

      if (!isAdmin && !isSeller && !validInvite) {
        return NextResponse.json({ error: "Auction not found" }, { status: 404 });
      }

      const viewerMode = isSeller ? "SELLER" : isAdmin ? "ADMIN" : validInvite ? "INVITEE" : "ADMIN";
      const [ownOffer, rankedOffers] = await Promise.all([
        viewerMode === "INVITEE" && viewer
          ? db.auctionBid.findFirst({
              where: { auctionId: base.id, bidderId: viewer.id },
              orderBy: { createdAt: "desc" },
              select: { amount: true, createdAt: true },
            })
          : Promise.resolve(null),
        viewerMode === "SELLER" && base.status === "ENDED"
          ? db.auctionBid.findMany({
              where: { auctionId: base.id },
              orderBy: [{ amount: "desc" }, { createdAt: "asc" }],
              select: { amount: true, createdAt: true },
            })
          : Promise.resolve([]),
      ]);

      const technicalAttributes = buildPrivateTechnicalAttributes({
        categoryName: base.listing.category?.name,
        brandName: base.listing.brand?.name,
        modelName: base.listing.model?.name ?? base.listing.modelName,
        year: base.listing.year,
        workingHours: base.listing.workingHours,
        condition: base.listing.condition,
        attributeValues: base.listing.attributeValues.map((row) => ({
          key: row.attribute.key,
          type: row.attribute.type,
          name: row.attribute.name,
          labelFa: row.attribute.labelFa,
          visibleOnDetail: row.attribute.visibleOnDetail,
          unit: row.attribute.unit,
          textValue: row.textValue,
          numberValue: row.numberValue,
          booleanValue: row.booleanValue,
          dateValue: row.dateValue,
          valueUnit: row.unit,
          optionId: row.optionId,
          options: row.attribute.options,
        })),
      });

      const dto = buildPrivateAuctionDto({
        reference: base.id,
        expiresAt: base.endDate,
        sellerExpectedPrice: base.listing.price,
        technicalAttributes,
        status: base.status,
        viewerMode,
        canBid: viewerMode === "INVITEE" && base.status === "LIVE" &&
          now >= base.startDate && now < base.endDate && Boolean(validInvite && validInvite.expiresAt > now),
        ownOffer: ownOffer ? { amount: ownOffer.amount, createdAt: ownOffer.createdAt } : null,
        rankedOffers,
        canSellerDecide: viewerMode === "SELLER" && base.status === "ENDED" &&
          Boolean(base.winnerId) && base.sellerDecision === "PENDING",
        sellerDecision: viewerMode === "SELLER" ? base.sellerDecision : undefined,
      });

      return NextResponse.json({ auction: dto }, {
        headers: { "Cache-Control": "private, no-store" },
      });
    }

    // Public auctions keep their established public detail contract. Private
    // auctions never reach this query or its listing/media/bidder selections.
    const auction = await db.auction.findFirst({
      where: { id, visibility: "PUBLIC", listing: { status: "PUBLISHED" } },
      include: {
        listing: {
          select: {
            id: true,
            slug: true,
            title: true,
            shortDesc: true,
            description: true,
            condition: true,
            year: true,
            workingHours: true,
            city: true,
            province: true,
            price: true,
            images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
            brand: { select: { name: true } },
            category: { select: { name: true, icon: true } },
          },
        },
        bids: {
          orderBy: [{ amount: "desc" }, { createdAt: "asc" }],
          select: {
            id: true,
            bidderName: true,
            amount: true,
            createdAt: true,
            isWinning: true,
          },
        },
        _count: { select: { bids: true } },
      },
    });

    if (!auction) return NextResponse.json({ error: "Auction not found" }, { status: 404 });
    const derived = deriveLiveStatus(auction);
    const bidsVisible = !auction.sealedBids || isAdmin;
    const visibleBids = bidsVisible ? auction.bids : [];
    const highestBid = bidsVisible ? auction.bids[0]?.amount ?? null : null;
    const nextMin = (highestBid ?? auction.startPrice) + auction.minIncrement;

    return NextResponse.json({
      auction: {
        id: auction.id,
        title: auction.title,
        description: auction.description,
        startPrice: auction.startPrice.toString(),
        reservePrice: auction.reservePrice ? auction.reservePrice.toString() : null,
        minIncrement: auction.minIncrement.toString(),
        startDate: auction.startDate.toISOString(),
        endDate: auction.endDate.toISOString(),
        status: auction.status,
        statusLabel: STATUS_LABELS[auction.status] ?? auction.status,
        liveStatus: derived,
        winningBid: bidsVisible && auction.winningBid ? auction.winningBid.toString() : null,
        winnerName: bidsVisible ? auction.winnerName : null,
        inspectionReport: auction.inspectionReport,
        currentBid: highestBid ? highestBid.toString() : auction.startPrice.toString(),
        minimumNextBid: nextMin.toString(),
        bidCount: bidsVisible ? auction._count.bids : 0,
        createdAt: auction.createdAt.toISOString(),
        listing: {
          ...auction.listing,
          price: auction.listing.price ? auction.listing.price.toString() : null,
          images: auction.listing.images.map((img) => ({
            id: img.id,
            url: img.url,
            alt: img.alt,
            isPrimary: img.isPrimary,
          })),
        },
        sealedBids: auction.sealedBids,
        bids: visibleBids.map((bid, index) => ({
          id: bid.id,
          bidderName: index === 0 ? bid.bidderName : maskName(bid.bidderName),
          amount: bid.amount.toString(),
          createdAt: bid.createdAt.toISOString(),
          isWinning: bid.isWinning,
          isLeading: index === 0 && derived === "LIVE",
        })),
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to load auction" }, { status: 500 });
  }
}

function maskName(name: string): string {
  if (!name) return "ناشناس";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2) + "****";
  return `${parts[0]} ${parts[1][0]}.`;
}
