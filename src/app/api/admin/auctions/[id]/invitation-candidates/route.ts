import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { getDescendantCategoryIds, rankAuctionInviteCandidates } from "@/lib/auction-invitation-matching";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!(await hasPermission(user.id, "auction.manage"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const auction = await db.auction.findUnique({
      where: { id },
      select: {
        id: true,
        visibility: true,
        sealedBids: true,
        endDate: true,
        listing: {
          select: {
            id: true, title: true, categoryId: true, brandId: true, modelId: true, province: true, city: true,
            attributeValues: { select: { attributeId: true, textValue: true, numberValue: true, booleanValue: true, optionId: true } },
          },
        },
      },
    });
    if (!auction) return NextResponse.json({ error: "Auction not found" }, { status: 404 });
    if (auction.visibility !== "INVITE_ONLY" || !auction.sealedBids) {
      return NextResponse.json({ error: "Invitation candidates are available only for private sealed auctions" }, { status: 409 });
    }
    if (!auction.listing.categoryId) {
      return NextResponse.json({ error: "Listing category is required for relevant audience matching" }, { status: 422 });
    }

    const now = new Date();
    const since = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    const categories = await db.category.findMany({
      where: { active: true },
      select: { id: true, parentId: true },
      take: 5000,
    });
    const descendantCategoryIds = getDescendantCategoryIds(auction.listing.categoryId, categories);
    const eligibleCategoryIds = [auction.listing.categoryId, ...descendantCategoryIds];

    const [requests, dealers] = await Promise.all([
      db.buyRequest.findMany({
        where: {
          status: "ACTIVE",
          createdAt: { gte: since },
          categoryId: { in: eligibleCategoryIds },
          userId: { not: null },
          user: { is: { status: "ACTIVE" } },
        },
        orderBy: { createdAt: "desc" },
        take: 500,
        select: {
          categoryId: true,
          brandId: true,
          modelId: true,
          province: true,
          city: true,
          attributeValues: { select: { attributeId: true, textValue: true, numberValue: true, booleanValue: true, optionId: true } },
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              companyId: true,
              company: { select: { id: true, name: true } },
            },
          },
        },
      }),
      db.user.findMany({
        where: {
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
                some: {
                  status: "VERIFIED",
                  revokedAt: null,
                  OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
                },
              },
            },
          },
        },
        take: 500,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          companyId: true,
          company: { select: { id: true, name: true } },
        },
      }),
    ]);

    const candidates = rankAuctionInviteCandidates({
      listing: {
        categoryId: auction.listing.categoryId,
        brandId: auction.listing.brandId,
        modelId: auction.listing.modelId,
        province: auction.listing.province,
        city: auction.listing.city,
        attributeValues: auction.listing.attributeValues,
      },
      descendantCategoryIds,
      requests,
      dealers,
    });

    return NextResponse.json({
      ok: true,
      auction: { id: auction.id, title: auction.listing.title, expiresAt: auction.endDate.toISOString() },
      total: candidates.length,
      candidates,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to build invitation audience" }, { status: 503 });
  }
}
