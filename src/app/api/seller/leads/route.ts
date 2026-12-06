import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { can } from "@/lib/authorization";
import { checkCsrf } from "@/lib/csrf";
import { validateTransition, isLeadStatus, LEAD_STATUSES } from "@/lib/crm/lead-status";

/* ============================================================
   /api/seller/leads — CRM for sellers
   GET  — list leads for current user's listings (scoped by sellerId)
   PATCH — update lead status/note { id, status?, note? }

   STEP 11.39 PR-SC-06:
   - Added store.crm.read permission check on GET
   - Added store.crm.manage permission check on PATCH
   - Fixed status filter (Lead.status exists from PR #9)
   - Added PATCH handler with ownership + transition validation
   - Ownership: lead.listing.sellerId === user.id (server-side)
   - No cross-seller data: sellerId derived from session, never from request body
   ============================================================ */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Allowed fields for PATCH (mass-assignment prevention)
const PATCHABLE_FIELDS = ["status", "note"] as const;

export async function GET(req: NextRequest) {
  // 1. Authentication
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // 2. Authorization — store.crm.read
  const hasCRMRead = await can(user.id, "store.crm.read");
  if (!hasCRMRead) {
    return NextResponse.json(
      { error: "Forbidden: requires 'store.crm.read'" },
      { status: 403 },
    );
  }

  const url = new URL(req.url);
  const statusFilter = url.searchParams.get("status") || "";
  const requestedLimit = Number(url.searchParams.get("limit") ?? 50);
  const requestedOffset = Number(url.searchParams.get("offset") ?? 0);
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(100, Math.max(1, Math.floor(requestedLimit)))
    : 50;
  const offset = Number.isFinite(requestedOffset)
    ? Math.max(0, Math.floor(requestedOffset))
    : 0;

  // Seller identity is derived only from the authenticated session.
  const userListings = await db.listing.findMany({
    where: { sellerId: user.id },
    select: { id: true, title: true, slug: true },
  });
  const listingIds = userListings.map((l) => l.id);
  const listingMap: Record<string, any> = {};
  userListings.forEach((l) => { listingMap[l.id] = l; });

  const sellerWhere = { listingId: { in: listingIds } };
  const filteredWhere: Record<string, unknown> = { ...sellerWhere };
  if (statusFilter && isLeadStatus(statusFilter)) {
    filteredWhere.status = statusFilter;
  }

  // Keep the table page/filter separate from KPI aggregation. KPI cards and
  // filter badges always describe every lead owned by this seller.
  const [
    leads,
    total,
    allLeads,
    calls,
    messages,
    favorites,
    contacts,
    views,
    offers,
    fresh,
    contacted,
    qualified,
    closed,
    lost,
    listingsWithLeads,
  ] = await Promise.all([
    db.lead.findMany({
      where: filteredWhere,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: offset,
      take: limit,
    }),
    db.lead.count({ where: filteredWhere }),
    db.lead.count({ where: sellerWhere }),
    db.lead.count({ where: { ...sellerWhere, leadType: "CALL" } }),
    db.lead.count({ where: { ...sellerWhere, leadType: "MESSAGE" } }),
    db.lead.count({ where: { ...sellerWhere, leadType: "FAVORITE" } }),
    db.lead.count({ where: { ...sellerWhere, leadType: "CONTACT" } }),
    db.lead.count({ where: { ...sellerWhere, leadType: "VIEW" } }),
    db.lead.count({ where: { ...sellerWhere, leadType: "OFFER" } }),
    db.lead.count({ where: { ...sellerWhere, status: "NEW" } }),
    db.lead.count({ where: { ...sellerWhere, status: "CONTACTED" } }),
    db.lead.count({ where: { ...sellerWhere, status: "QUALIFIED" } }),
    db.lead.count({ where: { ...sellerWhere, status: "CLOSED" } }),
    db.lead.count({ where: { ...sellerWhere, status: "LOST" } }),
    db.lead.groupBy({ by: ["listingId"], where: sellerWhere }),
  ]);

  const stats = {
    total: allLeads,
    byType: {
      CALL: calls,
      MESSAGE: messages,
      FAVORITE: favorites,
      CONTACT: contacts,
      VIEW: views,
      OFFER: offers,
    },
    byStatus: {
      NEW: fresh,
      CONTACTED: contacted,
      QUALIFIED: qualified,
      CLOSED: closed,
      LOST: lost,
    },
    listingCount: listingsWithLeads.length,
  };

  return NextResponse.json({
    success: true,
    stats,
    total,
    offset,
    limit,
    data: leads.map((l) => ({
      ...l,
      listing: listingMap[l.listingId] || null,
      createdAt: l.createdAt.toISOString(),
    })),
  });
}

/* PATCH /api/seller/leads — update lead status/note
   Body: { id: string, status?: string, note?: string }

   Authorization:
   - getCurrentUser() → 401 if anonymous
   - can(user.id, "store.crm.manage") → 403 if lacking
   - Ownership: lead.listing.sellerId === user.id (server-side, atomic)
   - Status transition: validated via validateTransition()
   - Mass-assignment prevention: only status + note are patchable
*/
export async function PATCH(req: NextRequest) {
  // 1. Authentication
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }

  // 2. Authorization — store.crm.manage (write permission)
  const hasCRMManage = await can(user.id, "store.crm.manage");
  if (!hasCRMManage) {
    return NextResponse.json(
      { error: "Forbidden: requires 'store.crm.manage'" },
      { status: 403 },
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || !body.id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }

  const leadId = String(body.id);

  // 3. Ownership check — load lead + listing, verify sellerId === user.id
  //    This is an ATOMIC ownership check: the lead is loaded with its listing
  //    and the sellerId is checked BEFORE any update. A non-owner gets 404
  //    (not 403 — don't leak existence of other sellers' leads).
  const lead = await db.lead.findUnique({
    where: { id: leadId },
    include: {
      listing: {
        select: { id: true, sellerId: true, title: true, slug: true },
      },
    },
  });

  if (!lead || !lead.listing || lead.listing.sellerId !== user.id) {
    // 404 — don't leak existence of leads owned by other sellers
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  // 4. Build update data — only allow patchable fields
  const updateData: Record<string, unknown> = {};

  // 4a. Status transition (if requested)
  if (body.status !== undefined) {
    const newStatus = String(body.status);
    if (!isLeadStatus(newStatus)) {
      return NextResponse.json(
        { error: `Invalid status. Allowed: ${LEAD_STATUSES.join(", ")}` },
        { status: 400 },
      );
    }
    // Validate transition
    const transition = validateTransition(lead.status || "NEW", newStatus);
    if (!transition.ok) {
      return NextResponse.json(
        { error: transition.error },
        { status: 409 }, // Conflict — illegal transition
      );
    }
    updateData.status = newStatus;
  }

  // 4b. Note update (if requested)
  if (body.note !== undefined) {
    updateData.note = body.note === null ? null : String(body.note).slice(0, 5000);
  }

  // 5. Reject if no patchable fields provided
  if (Object.keys(updateData).length === 0) {
    return NextResponse.json(
      { error: `No patchable fields provided. Allowed: ${PATCHABLE_FIELDS.join(", ")}` },
      { status: 400 },
    );
  }

  // 6. Perform the update — ownership already verified above
  try {
    const updated = await db.lead.update({
      where: { id: leadId },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      data: {
        ...updated,
        listing: lead.listing,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (err: any) {
    console.error("[seller/leads] PATCH error:", err);
    return NextResponse.json(
      { error: "Failed to update lead" },
      { status: 500 },
    );
  }
}
