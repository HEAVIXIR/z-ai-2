import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/authorization";
import ModerationAdminClient from "./ModerationAdminClient";

export const dynamic = "force-dynamic";

/* ============================================================
   /admin/moderation — Moderation loop admin page (P1-3).
   ------------------------------------------------------------
   Server-rendered shell that fetches the initial flagged-list
   snapshot + stats, then hands off to the client component for
   interactivity (scan button + approve/reject actions).
   ============================================================ */

type PendingImportItem = {
  id: string; title: string; slug: string; status: string; price: string | null;
  createdAt: string; sourceUrl: string | null; sourceSite: string | null;
  brandName: string | null; categoryName: string | null;
};

type FlaggedItem = {
  logId: string;
  action: string;
  reason: string | null;
  riskScore: number | null;
  flaggedIssues: string[];
  createdAt: string;
  listing: {
    id: string;
    title: string;
    slug: string;
    status: string;
    price: string | null;
    createdAt: string;
    brandName: string | null;
    categoryName: string | null;
  } | null;
};

export default async function ModerationAdminPage() {
  // Match the moderation API's read permission before loading any queue data.
  const user = await getCurrentUser();
  if (!user) {
    return <div className="p-8 text-center text-zinc-500">Unauthorized</div>;
  }
  try {
    await requirePermission(user.id, "moderation.read");
  } catch {
    return <div className="p-8 text-center text-zinc-500">Forbidden: requires moderation.read</div>;
  }

  // Stats
  const [scanCount, flagCount, approveCount, rejectCount, pendingImportRows] = await Promise.all([
    db.moderationLog.count({ where: { action: "AI_SCAN" } }),
    db.moderationLog.count({
      where: { action: "AI_SCAN", riskScore: { gt: 0.5 } },
    }),
    db.moderationLog.count({
      where: { action: "APPROVE", moderatorId: { not: null } },
    }),
    db.moderationLog.count({
      where: { action: "REJECT", moderatorId: { not: null } },
    }),
    db.listing.findMany({
      where: { status: "PENDING", sourceUrl: { not: null } },
      orderBy: { createdAt: "desc" }, take: 50,
      select: {
        id: true, title: true, slug: true, status: true, price: true,
        createdAt: true, sourceUrl: true, sourceSite: true,
        brand: { select: { name: true } }, category: { select: { name: true } },
      },
    }),
  ]);

  // Resolve the newest record per published listing before filtering,
  // matching the API so human decisions suppress older AI suggestions.
  const latestLogs = await db.moderationLog.findMany({
    where: { listing: { status: "PUBLISHED" } },
    orderBy: { createdAt: "desc" },
    distinct: ["listingId"],
    include: {
      listing: {
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          price: true,
          createdAt: true,
          brand: { select: { name: true } },
          category: { select: { name: true } },
        },
      },
    },
  });

  const flagged: FlaggedItem[] = latestLogs
    .filter(
      (row) =>
        (row.action === "AI_SCAN" || row.action === "FLAG") &&
        (row.riskScore ?? 0) > 0.5,
    )
    .slice(0, 50)
    .map((row) => ({
      logId: row.id,
      action: row.action,
      reason: row.reason,
      riskScore: row.riskScore,
      flaggedIssues: row.flaggedIssues
        ? safeParseJsonArray(row.flaggedIssues)
        : [],
      createdAt: row.createdAt.toISOString(),
      listing: row.listing
        ? {
            id: row.listing.id,
            title: row.listing.title,
            slug: row.listing.slug,
            status: row.listing.status,
            price: row.listing.price ? row.listing.price.toString() : null,
            createdAt: row.listing.createdAt.toISOString(),
            brandName: row.listing.brand?.name ?? null,
            categoryName: row.listing.category?.name ?? null,
          }
        : null,
    }));

  const pendingImports: PendingImportItem[] = pendingImportRows.map((listing) => ({
    id: listing.id, title: listing.title, slug: listing.slug, status: listing.status,
    price: listing.price ? listing.price.toString() : null,
    createdAt: listing.createdAt.toISOString(), sourceUrl: listing.sourceUrl,
    sourceSite: listing.sourceSite, brandName: listing.brand?.name ?? null,
    categoryName: listing.category?.name ?? null,
  }));

  return (
    <ModerationAdminClient
      initialPendingImports={pendingImports}
      initialFlagged={flagged}
      initialStats={{
        scanned: scanCount,
        flagged: flagCount,
        approved: approveCount,
        rejected: rejectCount,
      }}
    />
  );
}

function safeParseJsonArray(s: string): string[] {
  try {
    const parsed = JSON.parse(s);
    if (Array.isArray(parsed)) {
      return parsed.map((x) => String(x)).slice(0, 20);
    }
    return [];
  } catch {
    return [];
  }
}
