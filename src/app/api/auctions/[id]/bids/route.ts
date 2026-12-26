import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { placeBid, AuctionServiceError } from "@/lib/auction-service";
import { checkCsrf } from "@/lib/csrf";
import { readBoundedJson } from "@/lib/read-bounded-json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ============================================================
   /api/auctions/[id]/bids  (AUTH REQUIRED)
   POST — place a bid on an auction.
   - requires user session
   - amount must be a positive integer (Toman)
   - amount must be > current highest bid (or startPrice if none) + minIncrement
   - auction must be LIVE (not SCHEDULED, ENDED, or CANCELLED)

   PHASE-P8-TRANSACTION — business logic extracted to
   src/lib/auction-service.ts (placeBid); this route is now thin
   (parse, auth, call service, map errors to HTTP responses).
   ============================================================ */

interface Args {
  params: Promise<{ id: string }>;
}

function toErrorResponse(e: unknown) {
  if (e instanceof AuctionServiceError) {
    return NextResponse.json({ error: e.message }, { status: e.status });
  }
  const err = e as Error;
  return NextResponse.json(
    { error: err?.message ?? "Server error" },
    { status: 500 },
  );
}

export async function POST(req: Request, { params }: Args) {
  // F-006: CSRF defense — fail-closed Origin/Referer verification.
  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "برای شرکت در مزایده باید وارد شوید" }, { status: 401 });
    }

    const { id } = await params;
    const parsed = await readBoundedJson<Record<string, unknown>>(req, 2 * 1024);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: parsed.status });
    }
    const body = parsed.value;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
    }
    const amount = body.amount;
    if (typeof amount !== "string" && typeof amount !== "number") {
      return NextResponse.json({ error: "مبلغ پیشنهاد نامعتبر است" }, { status: 400 });
    }

    const bid = await placeBid(id, user.id, amount);
    const bidPayload = {
      id: bid.id,
      amount: bid.amount,
      createdAt: bid.createdAt,
      isWinning: bid.isWinning,
    };

    return NextResponse.json({
      ok: true,
      bid: bidPayload,
      ...(typeof bid.minimumNextBid === "string"
        ? { currentBid: bid.amount, minimumNextBid: bid.minimumNextBid }
        : {}),
    });
  } catch (err: any) {
    return toErrorResponse(err);
  }
}
