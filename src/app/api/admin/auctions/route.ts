import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkCsrf } from "@/lib/csrf";
import { parseBig } from "@/lib/api-helpers";
import { hasPermission } from "@/lib/rbac";
import { logAuditStrict } from "@/lib/audit";
import { readBoundedJson } from "@/lib/read-bounded-json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ============================================================
   /api/admin/auctions
   GET  — list all auctions with stats
   POST — create auction
   ============================================================ */

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "زمان‌بندی‌شده",
  LIVE: "در حال برگزاری",
  ENDED: "پایان‌یافته",
  CANCELLED: "لغوشده",
};

export async function GET() {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await hasPermission(sessionUser.id, "auction.read"))) {
    return NextResponse.json(
      { error: "Forbidden: requires auction.read" },
      { status: 403 },
    );
  }
  try {
    const auctions = await db.auction.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            slug: true,
            price: true,
          },
        },
        bids: { orderBy: { amount: "desc" }, take: 1, select: { amount: true, bidderName: true, createdAt: true } },
        _count: { select: { bids: true, invites: true } },
      },
    });

    const [
      total,
      scheduled,
      live,
      ended,
      cancelled,
      totalBids,
    ] = await Promise.all([
      db.auction.count(),
      db.auction.count({ where: { status: "SCHEDULED" } }),
      db.auction.count({ where: { status: "LIVE" } }),
      db.auction.count({ where: { status: "ENDED" } }),
      db.auction.count({ where: { status: "CANCELLED" } }),
      db.auctionBid.count(),
    ]);

    return NextResponse.json({
      success: true,
      data: auctions.map((a) => ({
        ...a,
        startPrice: a.startPrice.toString(),
        reservePrice: a.reservePrice ? a.reservePrice.toString() : null,
        minIncrement: a.minIncrement.toString(),
        winningBid: a.winningBid ? a.winningBid.toString() : null,
        statusLabel: STATUS_LABELS[a.status] ?? a.status,
        visibility: a.visibility,
        sealedBids: a.sealedBids,
        sellerDecision: a.sellerDecision,
        bidCount: a._count.bids,
        inviteCount: a._count.invites,
        bestBid: a.bids[0] ? {
          amount: a.bids[0].amount.toString(),
          bidderName: a.bids[0].bidderName,
          createdAt: a.bids[0].createdAt,
        } : null,
        listing: {
          ...a.listing,
          price: a.listing.price ? a.listing.price.toString() : null,
        },
        _count: undefined,
      })),
      stats: {
        total,
        scheduled,
        live,
        ended,
        cancelled,
        totalBids,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  if (!checkCsrf(req)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await hasPermission(sessionUser.id, "auction.manage"))) {
    return NextResponse.json(
      { error: "Forbidden: requires auction.manage" },
      { status: 403 },
    );
  }
  try {
    const parsed = await readBoundedJson<Record<string, unknown>>(req, 16 * 1024);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: parsed.status });
    }
    const body = parsed.value;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
    }
    const listingId = String(body.listingId ?? "").trim();
    const title = String(body.title ?? "").trim();
    const startPrice = parseBig(body.startPrice);
    const minIncrement = parseBig(body.minIncrement);
    const startDate = typeof body.startDate === "string" ? new Date(body.startDate) : null;
    const visibility = body.visibility === "INVITE_ONLY" ? "INVITE_ONLY" : "PUBLIC";
    const sealedBids = visibility === "INVITE_ONLY";
    const endDate = typeof body.endDate === "string" ? new Date(body.endDate) : visibility === "INVITE_ONLY" && startDate ? new Date(startDate.getTime() + 24 * 60 * 60 * 1000) : null;

    if (!listingId) {
      return NextResponse.json({ error: "listingId is required" }, { status: 400 });
    }
    if (!title) {
      return NextResponse.json({ error: "title is required" }, { status: 400 });
    }
    if (startPrice === null) {
      return NextResponse.json({ error: "startPrice is required" }, { status: 400 });
    }
    if (minIncrement === null) {
      return NextResponse.json({ error: "minIncrement is required" }, { status: 400 });
    }
    if (!startDate || isNaN(startDate.getTime())) {
      return NextResponse.json({ error: "invalid startDate" }, { status: 400 });
    }
    if (!endDate || isNaN(endDate.getTime())) {
      return NextResponse.json({ error: "invalid endDate" }, { status: 400 });
    }
    if (endDate <= startDate) {
      return NextResponse.json(
        { error: "endDate must be after startDate" },
        { status: 400 },
      );
    }

    const listing = await db.listing.findUnique({ where: { id: listingId } });
    if (!listing) {
      return NextResponse.json({ error: "listing not found" }, { status: 404 });
    }
    if (visibility === "INVITE_ONLY" && listing.status !== "PUBLISHED") {
      return NextResponse.json({ error: "مزایده خصوصی فقط پس از تأیید و انتشار آگهی قابل ایجاد است." }, { status: 409 });
    }

    const auction = await db.$transaction(async (tx) => {
      const created = await tx.auction.create({
        data: {
          listingId,
          title,
          description: body.description ? String(body.description) : null,
          startPrice,
          reservePrice: parseBig(body.reservePrice),
          minIncrement,
          startDate,
          endDate,
          status: "SCHEDULED",
          visibility,
          sealedBids,
        },
      });

      await logAuditStrict({
        actorId: sessionUser.id,
        actorType: "ADMIN",
        action: "admin.auctions.create",
        entityType: "Auction",
        entityId: created.id,
        after: {
          listingId: created.listingId,
          title: created.title,
          startPrice: created.startPrice.toString(),
          startDate: created.startDate,
          endDate: created.endDate,
          status: created.status,
          visibility: created.visibility,
          sealedBids: created.sealedBids,
        },
        reason: "via admin API",
      }, tx);
      return created;
    });

    return NextResponse.json({
      success: true,
      data: {
        ...auction,
        startPrice: auction.startPrice.toString(),
        reservePrice: auction.reservePrice ? auction.reservePrice.toString() : null,
        minIncrement: auction.minIncrement.toString(),
        winningBid: auction.winningBid ? auction.winningBid.toString() : null,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}
