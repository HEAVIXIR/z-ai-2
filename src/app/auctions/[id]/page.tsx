import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import AuctionDetailClient from "./AuctionDetailClient";
import PrivateAuctionDetailClient from "./PrivateAuctionDetailClient";
import { ArrowLeft, ArrowRight, Gavel } from "lucide-react";
import {
  buildPrivateAuctionDto,
  buildPrivateTechnicalAttributes,
} from "@/lib/private-auction-dto";

export const dynamic = "force-dynamic";

interface Args {
  params: Promise<{ id: string }>;
}

export const metadata = { title: "مزایده ماشین‌آلات — هویکس" };

function isMissingPrivateAuctionSchema(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  if (error.code === "P2022") {
    const column = String(error.meta?.column ?? error.message);
    return /visibility|sealedBids|sellerDecision|sellerDecisionAt|sellerDecisionById/i.test(column);
  }
  if (error.code === "P2021") {
    const table = String(error.meta?.table ?? error.message);
    return /AuctionInvite/i.test(table);
  }
  return false;
}

function maskName(name: string): string {
  if (!name) return "ناشناس";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2) + "****";
  return `${parts[0]} ${parts[1][0]}.`;
}

export default async function AuctionDetailPage({ params }: Args) {
  const { id } = await params;
  const [base, headerCats] = await Promise.all([
    db.auction.findFirst({
      where: { id, listing: { status: "PUBLISHED" } },
      select: {
        id: true,
        status: true,
        visibility: true,
        sealedBids: true,
        sellerDecision: true,
        winnerId: true,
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
    }).catch((error) => {
      if (isMissingPrivateAuctionSchema(error)) return null;
      throw error;
    }),
    db.category.findMany({
      where: { active: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true, parentId: true, icon: true },
    }),
  ]);

  if (!base || base.status === "CANCELLED") notFound();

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
        }).catch((error) => {
          if (isMissingPrivateAuctionSchema(error)) return null;
          throw error;
        })
      : null;

    if (!isAdmin && !isSeller && !validInvite) notFound();

    const viewerMode = isSeller ? "SELLER" : isAdmin ? "ADMIN" : "INVITEE";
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

    const privateInitial = buildPrivateAuctionDto({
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

    return (
      <div className="site-theme flex min-h-screen flex-col bg-[#0b0b0b]">
        <Header categories={headerCats} />
        <div className="flex-1 pt-24">
          <PrivateAuctionDetailClient initial={privateInitial} />
        </div>
        <Footer />
      </div>
    );
  }

  // Public detail is loaded only after the visibility check. Private auctions
  // never select public listing descriptions, locations, media or bidder names.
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
          brand: { select: { name: true } },
          category: { select: { name: true, icon: true } },
          images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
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

  if (!auction || auction.status === "CANCELLED") notFound();

  const canViewSealedBids = isAdmin || (isSeller && auction.status === "ENDED");
  const bidsVisible = !auction.sealedBids || canViewSealedBids;
  const visibleBids = bidsVisible ? auction.bids : [];

  const liveStatus: "LIVE" | "UPCOMING" | "ENDED" =
    auction.status === "ENDED"
      ? "ENDED"
      : now < auction.startDate
        ? "UPCOMING"
        : now > auction.endDate
          ? "ENDED"
          : "LIVE";

  const highestBid = bidsVisible ? auction.bids[0]?.amount ?? null : null;
  const currentBid = highestBid ?? auction.startPrice;
  const minimumNextBid = currentBid + auction.minIncrement;
  const bidsMasked = visibleBids.map((bid, index) => ({
    id: bid.id,
    bidderName: index === 0 || liveStatus === "ENDED"
      ? bid.bidderName
      : maskName(bid.bidderName),
    amount: bid.amount.toString(),
    createdAt: bid.createdAt.toISOString(),
    isWinning: bid.isWinning,
    isLeading: index === 0 && liveStatus === "LIVE",
  }));

  const initial = {
    id: auction.id,
    title: auction.title,
    description: auction.description,
    startPrice: auction.startPrice.toString(),
    reservePrice: auction.reservePrice ? auction.reservePrice.toString() : null,
    minIncrement: auction.minIncrement.toString(),
    startDate: auction.startDate.toISOString(),
    endDate: auction.endDate.toISOString(),
    status: auction.status,
    liveStatus,
    winningBid: bidsVisible && auction.winningBid ? auction.winningBid.toString() : null,
    winnerName: bidsVisible ? auction.winnerName : null,
    inspectionReport: auction.inspectionReport,
    currentBid: currentBid.toString(),
    minimumNextBid: minimumNextBid.toString(),
    bidCount: bidsVisible ? auction._count.bids : 0,
    sealedBids: auction.sealedBids,
    sellerDecision: "PENDING",
    canSellerDecide: false,
    bids: bidsMasked,
    listing: {
      ...auction.listing,
      price: auction.listing.price ? auction.listing.price.toString() : null,
      images: auction.listing.images.map((image) => ({
        id: image.id,
        url: image.url,
        alt: image.alt,
        isPrimary: image.isPrimary,
      })),
    },
  };

  return (
    <div className="site-theme flex min-h-screen flex-col bg-[#0b0b0b]">
      <Header categories={headerCats} />
      <main className="flex-1 pt-32">
        <div className="mx-auto max-w-[1280px] px-6 pb-16 lg:px-10">
          <nav className="mb-6 flex items-center gap-2 text-xs text-white/40">
            <Link href="/" className="hover:text-[#F58220]">خانه</Link>
            <ArrowLeft className="h-3 w-3" />
            <Link href="/auctions" className="hover:text-[#F58220]">مزایده‌ها</Link>
            <ArrowLeft className="h-3 w-3" />
            <span className="line-clamp-1 text-white/70">{auction.title}</span>
          </nav>

          <Link
            href="/auctions"
            className="mb-5 inline-flex items-center gap-1.5 text-xs text-white/60 transition hover:text-[#F58220]"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            بازگشت به فهرست مزایده‌ها
          </Link>

          <div className="mb-6 inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#F58220]">
            <Gavel className="h-3.5 w-3.5" />
            HEAVIX AUCTION · مزایده ماشین‌آلات
          </div>

          <AuctionDetailClient initial={initial} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
