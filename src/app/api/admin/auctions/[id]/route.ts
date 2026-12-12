import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkCsrf } from "@/lib/csrf";
import { parseBig } from "@/lib/api-helpers";
import { logAudit } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";
import { endAuction } from "@/lib/auction-service";
import { readBoundedJson } from "@/lib/read-bounded-json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Params {
  params: Promise<{ id: string }>;
}

const ALLOWED_STATUSES = ["SCHEDULED", "LIVE", "ENDED", "CANCELLED"];

function serialize(a: any) {
  return {
    ...a,
    startPrice: a.startPrice ? a.startPrice.toString() : null,
    reservePrice: a.reservePrice ? a.reservePrice.toString() : null,
    minIncrement: a.minIncrement ? a.minIncrement.toString() : null,
    winningBid: a.winningBid ? a.winningBid.toString() : null,
    listing: a.listing
      ? { ...a.listing, price: a.listing.price ? a.listing.price.toString() : null }
      : a.listing,
  };
}

/* GET /api/admin/auctions/[id] */
export async function GET(_req: Request, { params }: Params) {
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
    const { id } = await params;
    const auction = await db.auction.findUnique({
      where: { id },
      include: {
        listing: {
          select: { id: true, title: true, slug: true, price: true, status: true },
        },
        bids: {
          orderBy: { amount: "desc" },
          take: 1,
        },
        _count: { select: { bids: true } },
      },
    });
    if (!auction) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }
    const topBid = auction.bids[0] ?? null;
    return NextResponse.json({
      success: true,
      data: {
        ...serialize({
          ...auction,
          bids: undefined,
          _count: undefined,
        }),
        bidCount: auction._count.bids,
        topBid: topBid
          ? {
              id: topBid.id,
              amount: topBid.amount.toString(),
              bidderName: topBid.bidderName,
              createdAt: topBid.createdAt,
            }
          : null,
      },
    });
  } catch (err: any) {
    if (err?.message === "AUCTION_NOT_CANCELLABLE") {
      return NextResponse.json({ success: false, error: "فقط مزایده زمان‌بندی‌شده یا در حال برگزاری قابل لغو است." }, { status: 409 });
    }
    return NextResponse.json(
      { success: false, error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}

/* PATCH /api/admin/auctions/[id]
   Editable fields: startPrice, reservePrice, minIncrement, startDate, endDate,
   status, featured (optional — currently no featured field on Auction, but we accept & ignore),
   title, description, adminNotes.
   Status transitions: SCHEDULED | LIVE | ENDED | CANCELLED.
*/
export async function PATCH(req: Request, { params }: Params) {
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

  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }
  try {
    const { id } = await params;
    const parsed = await readBoundedJson<Record<string, unknown>>(req, 16 * 1024);
    if (!parsed.ok) {
      return NextResponse.json({ success: false, error: parsed.error }, { status: parsed.status });
    }
    const body = parsed.value;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ success: false, error: "invalid JSON body" }, { status: 400 });
    }

    const existing = await db.auction.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }

    const data: any = {};

    if (body.title !== undefined) {
      const t = String(body.title).trim();
      if (!t) {
        return NextResponse.json({ success: false, error: "title cannot be empty" }, { status: 400 });
      }
      data.title = t;
    }
    if (body.description !== undefined) {
      data.description = body.description === null || body.description === "" ? null : String(body.description);
    }
    if (body.startPrice !== undefined) {
      const v = parseBig(body.startPrice);
      if (v === null) {
        return NextResponse.json({ success: false, error: "invalid startPrice" }, { status: 400 });
      }
      data.startPrice = v;
    }
    if (body.reservePrice !== undefined) {
      data.reservePrice = parseBig(body.reservePrice);
    }
    if (body.minIncrement !== undefined) {
      const v = parseBig(body.minIncrement);
      if (v === null) {
        return NextResponse.json({ success: false, error: "invalid minIncrement" }, { status: 400 });
      }
      data.minIncrement = v;
    }
    if (body.startDate !== undefined) {
      if (body.startDate === null) {
        data.startDate = null;
      } else if (typeof body.startDate === "string" || typeof body.startDate === "number") {
        const d = new Date(body.startDate);
        if (isNaN(d.getTime())) {
          return NextResponse.json({ success: false, error: "invalid startDate" }, { status: 400 });
        }
        data.startDate = d;
      } else {
        return NextResponse.json({ success: false, error: "invalid startDate" }, { status: 400 });
      }
    }
    if (body.endDate !== undefined) {
      if (body.endDate === null) {
        data.endDate = null;
      } else if (typeof body.endDate === "string" || typeof body.endDate === "number") {
        const d = new Date(body.endDate);
        if (isNaN(d.getTime())) {
          return NextResponse.json({ success: false, error: "invalid endDate" }, { status: 400 });
        }
        data.endDate = d;
      } else {
        return NextResponse.json({ success: false, error: "invalid endDate" }, { status: 400 });
      }
    }
    if (body.adminNotes !== undefined) {
      data.adminNotes = body.adminNotes === null || body.adminNotes === "" ? null : String(body.adminNotes);
    }
    if (body.visibility !== undefined) {
      if (body.visibility !== "PUBLIC" && body.visibility !== "INVITE_ONLY") {
        return NextResponse.json({ success: false, error: "invalid visibility" }, { status: 400 });
      }
      data.visibility = body.visibility;
      if (body.sealedBids === undefined) data.sealedBids = body.visibility === "INVITE_ONLY";
    }
    if (body.sealedBids !== undefined) {
      if (typeof body.sealedBids !== "boolean") {
        return NextResponse.json({ success: false, error: "sealedBids must be boolean" }, { status: 400 });
      }
      data.sealedBids = body.sealedBids;
    }
    const finalVisibility = data.visibility ?? existing.visibility;
    const finalSealedBids = data.sealedBids ?? existing.sealedBids;
    if (finalVisibility === "INVITE_ONLY" && !finalSealedBids) {
      return NextResponse.json({ success: false, error: "private auctions must use sealed bids" }, { status: 400 });
    }
    if (finalVisibility === "PUBLIC" && finalSealedBids) {
      return NextResponse.json({ success: false, error: "public auctions cannot use sealed bids" }, { status: 400 });
    }
    if (finalVisibility === "INVITE_ONLY") {
      const listing = await db.listing.findUnique({ where: { id: existing.listingId }, select: { status: true } });
      if (!listing || listing.status !== "PUBLISHED") {
        return NextResponse.json({ success: false, error: "مزایده خصوصی فقط برای آگهی تأییدشده و منتشرشده مجاز است." }, { status: 409 });
      }
    }
    if (body.status !== undefined) {
      const status = String(body.status).trim().toUpperCase();
      if (!ALLOWED_STATUSES.includes(status)) {
        return NextResponse.json(
          { success: false, error: `status must be one of ${ALLOWED_STATUSES.join(", ")}` },
          { status: 400 },
        );
      }
      if (status === "ENDED") {
        const ended = await endAuction(id, sessionUser.id);
        return NextResponse.json({ success: true, data: serialize(ended) });
      }
      data.status = status;
    }

    // Date sanity check
    const finalStart = data.startDate ?? existing.startDate;
    const finalEnd = data.endDate ?? existing.endDate;
    if (finalStart && finalEnd && finalEnd <= finalStart) {
      return NextResponse.json(
        { success: false, error: "endDate must be after startDate" },
        { status: 400 },
      );
    }

    const updated = await db.auction.update({
      where: { id },
      data,
      include: {
        listing: { select: { id: true, title: true, slug: true, price: true } },
        _count: { select: { bids: true } },
      },
    });

    try {
      await logAudit({
        actorType: "ADMIN",
        action: "auction.update",
        entityType: "Auction",
        entityId: id,
        before: serialize(existing),
        after: serialize(updated),
        reason: `ویرایش مزایده${data.status ? ` / تغییر وضعیت به ${data.status}` : ""}`,
      });
    } catch {
      /* non-fatal */
    }

    return NextResponse.json({
      success: true,
      data: {
        ...serialize({
          ...updated,
          _count: undefined,
        }),
        bidCount: updated._count.bids,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}

/* DELETE /api/admin/auctions/[id]
   Note: AuctionBid has onDelete: Cascade, so bids will be removed automatically.
*/
export async function DELETE(req: Request, { params }: Params) {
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

  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }
  try {
    const { id } = await params;
    const existing = await db.auction.findUnique({
      where: { id },
      include: { _count: { select: { bids: true, invites: true } } },
    });
    if (!existing) {
      return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    }
    const cancelled = await db.$transaction(async (tx) => {
      const result = await tx.auction.updateMany({
        where: { id, status: { in: ["SCHEDULED", "LIVE"] } },
        data: { status: "CANCELLED" },
      });
      if (result.count !== 1) throw new Error("AUCTION_NOT_CANCELLABLE");
      await tx.auctionInvite.updateMany({ where: { auctionId: id, status: "INVITED" }, data: { status: "REVOKED" } });
      return tx.auction.findUnique({ where: { id } });
    });
    if (!cancelled) return NextResponse.json({ success: false, error: "Auction not found" }, { status: 404 });

    try {
      await logAudit({
        actorId: sessionUser.id,
        actorType: "ADMIN",
        action: "auction.cancel",
        entityType: "Auction",
        entityId: id,
        before: { status: existing.status, inviteCount: existing._count.invites },
        after: { status: "CANCELLED" },
        reason: "مزایده لغو شد؛ پیشنهادها و سوابق حفظ شدند.",
      });
    } catch {
      /* non-fatal */
    }

    return NextResponse.json({ success: true, status: "CANCELLED" });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}
