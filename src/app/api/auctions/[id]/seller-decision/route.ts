import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkCsrf } from "@/lib/csrf";
import { readBoundedJson } from "@/lib/read-bounded-json";
import { logAuditStrict } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const seller = await getCurrentUser();
  if (!seller) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!checkCsrf(request)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });

  const parsed = await readBoundedJson<Record<string, unknown>>(request, 2 * 1024);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const decision = parsed.value?.decision;
  if (decision !== "ACCEPTED" && decision !== "REJECTED") {
    return NextResponse.json({ error: "decision must be ACCEPTED or REJECTED" }, { status: 400 });
  }

  const { id } = await params;
  try {
    const auction = await db.auction.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        visibility: true,
        sealedBids: true,
        sellerDecision: true,
        winnerId: true,
        winningBid: true,
        listing: { select: { id: true, sellerId: true, title: true } },
      },
    });
    if (!auction) return NextResponse.json({ error: "Auction not found" }, { status: 404 });
    if (auction.listing.sellerId !== seller.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    if (auction.visibility !== "INVITE_ONLY" || !auction.sealedBids) {
      return NextResponse.json({ error: "Seller decision applies only to private sealed auctions" }, { status: 409 });
    }
    if (auction.status !== "ENDED" || !auction.winnerId || auction.winningBid === null) {
      return NextResponse.json({ error: "No final winning offer is ready for seller review" }, { status: 409 });
    }
    if (auction.sellerDecision !== "PENDING") {
      return NextResponse.json({ error: "Seller decision has already been recorded" }, { status: 409 });
    }

    const updated = await db.$transaction(async (tx) => {
      const result = await tx.auction.updateMany({
        where: {
          id,
          status: "ENDED",
          sellerDecision: "PENDING",
          winnerId: { not: null },
          listing: { sellerId: seller.id },
        },
        data: {
          sellerDecision: decision,
          sellerDecisionAt: new Date(),
          sellerDecisionById: seller.id,
        },
      });
      if (result.count !== 1) return false;

      await logAuditStrict({
        actorId: seller.id,
        actorType: "USER",
        action: "marketplace.auction.seller-decision",
        entityType: "Auction",
        entityId: id,
        before: { sellerDecision: "PENDING" },
        after: { sellerDecision: decision, winnerId: auction.winnerId, winningBid: auction.winningBid?.toString() ?? null },
        reason: "Seller explicitly accepted or rejected the final sealed offer",
      }, tx);
      return true;
    });
    if (!updated) {
      return NextResponse.json({ error: "Seller decision was already recorded" }, { status: 409 });
    }

    return NextResponse.json({
      ok: true,
      decision,
      message: decision === "ACCEPTED"
        ? "پیشنهاد نهایی پذیرفته شد؛ هماهنگی معامله باید در فرایند معامله انجام شود."
        : "پیشنهاد نهایی رد شد؛ هیچ معامله یا پرداختی ایجاد نشد.",
    });
  } catch {
    return NextResponse.json({ error: "Unable to record seller decision" }, { status: 503 });
  }
}
