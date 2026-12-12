import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { checkCsrf } from "@/lib/csrf";
import { readBoundedJson } from "@/lib/read-bounded-json";
import { logAuditStrict } from "@/lib/audit";
import { getDescendantCategoryIds } from "@/lib/auction-invitation-matching";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const admin = await getCurrentUser();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(admin.id, "auction.manage"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!checkCsrf(request)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });

  const parsed = await readBoundedJson<Record<string, unknown>>(request, 16 * 1024);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const rawIds = parsed.value?.userIds;
  if (!Array.isArray(rawIds) || rawIds.length < 1 || rawIds.length > 100 ||
      rawIds.some((id) => typeof id !== "string" || !id.trim())) {
    return NextResponse.json({ error: "userIds must contain 1 to 100 user IDs" }, { status: 400 });
  }
  const userIds = Array.from(new Set((rawIds as string[]).map((id) => id.trim())));
  const { id: auctionId } = await params;
  const now = new Date();

  try {
    const auction = await db.auction.findUnique({
      where: { id: auctionId },
      select: {
        id: true,
        visibility: true,
        sealedBids: true,
        status: true,
        startDate: true,
        endDate: true,
        title: true,
        listing: { select: { categoryId: true, title: true, status: true } },
      },
    });
    if (!auction) return NextResponse.json({ error: "Auction not found" }, { status: 404 });
    if (auction.visibility !== "INVITE_ONLY" || !auction.sealedBids) {
      return NextResponse.json({ error: "Only private sealed auctions can issue invitations" }, { status: 409 });
    }
    if (auction.listing.status !== "PUBLISHED") {
      return NextResponse.json({ error: "Invitations require a currently published listing" }, { status: 409 });
    }
    if (auction.status === "ENDED" || auction.status === "CANCELLED" || now >= auction.endDate) {
      return NextResponse.json({ error: "Auction is no longer accepting invitations" }, { status: 409 });
    }
    if (!auction.listing.categoryId) {
      return NextResponse.json({ error: "Listing category is required" }, { status: 422 });
    }

    // Re-check audience eligibility on the server; never trust client-supplied candidate IDs.
    const since = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    const categories = await db.category.findMany({
      where: { active: true },
      select: { id: true, parentId: true },
      take: 5000,
    });
    const categoryIds = [auction.listing.categoryId, ...getDescendantCategoryIds(auction.listing.categoryId, categories)];
    const [requestUsers, dealerUsers] = await Promise.all([
      db.buyRequest.findMany({
        where: {
          status: "ACTIVE",
          createdAt: { gte: since },
          categoryId: { in: categoryIds },
          userId: { in: userIds },
          user: { is: { status: "ACTIVE" } },
        },
        select: { userId: true },
        distinct: ["userId"],
        take: 500,
      }),
      db.user.findMany({
        where: {
          id: { in: userIds },
          status: "ACTIVE",
          companyId: { not: null },
          commercialPersonas: { some: { personaKey: "DEALER", status: "ACTIVE" } },
          companyMemberships: {
            some: { status: "ACTIVE", roleKey: { in: ["OWNER", "ORG_ADMIN", "SALES_MANAGER", "SALES_REP"] } },
          },
          company: {
            is: {
              status: "ACTIVE",
              verified: true,
              businessType: { contains: "DEALER", mode: "insensitive" },
              verifications: {
                some: { status: "VERIFIED", revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
              },
            },
          },
        },
        select: { id: true, companyId: true },
        take: 100,
      }),
    ]);
    const eligibleIds = new Set([
      ...requestUsers.map((row) => row.userId).filter((value): value is string => Boolean(value)),
      ...dealerUsers.map((row) => row.id),
    ]);
    const rejected = userIds.filter((id) => !eligibleIds.has(id));
    if (rejected.length) {
      return NextResponse.json({ error: "One or more selected users are not currently eligible", rejectedUserIds: rejected }, { status: 422 });
    }

    const companyByUser = new Map(dealerUsers.map((row) => [row.id, row.companyId]));
    const result = await db.$transaction(async (tx) => {
      let created = 0;
      let refreshed = 0;
      for (const userId of userIds) {
        const existing = await tx.auctionInvite.findUnique({
          where: { auctionId_userId: { auctionId, userId } },
          select: { id: true, status: true, expiresAt: true },
        });
        if (existing && ["INVITED", "ACCEPTED"].includes(existing.status) && existing.expiresAt > now) {
          continue;
        }

        if (existing) {
          await tx.auctionInvite.update({
            where: { id: existing.id },
            data: {
              status: "INVITED",
              expiresAt: auction.endDate,
              respondedAt: null,
              invitedById: admin.id,
              companyId: companyByUser.get(userId) ?? null,
            },
          });
          refreshed++;
        } else {
          await tx.auctionInvite.create({
            data: {
              auctionId,
              userId,
              companyId: companyByUser.get(userId) ?? null,
              invitedById: admin.id,
              status: "INVITED",
              expiresAt: auction.endDate,
            },
          });
          created++;
        }

        await tx.notification.create({
          data: {
            userId,
            type: "AUCTION_INVITE",
            title: "دعوت به مزایده خصوصی HEAVIX",
            body: "برای شرکت در مزایده خصوصی دستگاه «" + auction.listing.title + "» دعوت شده‌اید. پیشنهاد شما تا پایان مهلت محرمانه می‌ماند.",
            link: "/auctions/" + auctionId,
            data: JSON.stringify({ auctionId, expiresAt: auction.endDate.toISOString() }),
          },
        });
      }
      const summary = { created, refreshed, totalActive: created + refreshed };
      await logAuditStrict({
        actorId: admin.id,
        actorType: "ADMIN",
        action: "marketplace.auction.invites.send",
        entityType: "Auction",
        entityId: auctionId,
        after: { userIds, ...summary, expiresAt: auction.endDate.toISOString() },
        reason: "Admin selected invitation-only auction participants",
      }, tx);
      return summary;
    });

    return NextResponse.json({ ok: true, ...result, expiresAt: auction.endDate.toISOString() });
  } catch {
    return NextResponse.json({ error: "Unable to send auction invitations" }, { status: 503 });
  }
}
