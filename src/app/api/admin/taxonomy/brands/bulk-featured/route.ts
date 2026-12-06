import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";
import { checkCsrf } from "@/lib/csrf";
import { auditMutation } from "@/lib/audit-foundation";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-cache-tags";
import { BRAND_UNAVAILABLE_STATUSES } from "@/lib/brand-labels";

export const dynamic = "force-dynamic";

const ELIGIBLE_BRANDS_WHERE = {
  active: true,
  status: { notIn: [...BRAND_UNAVAILABLE_STATUSES] },
} as const;

type BulkFeaturedBody =
  | { mode: "all"; reason?: string }
  | { mode: "count"; count: number; reason?: string };

/**
 * POST /api/admin/taxonomy/brands/bulk-featured
 *
 * Sets the exact final featured set for publicly selectable brands.
 * Count mode deterministically keeps the first N brands by sortOrder/name.
 * The mutation is transactional, permission-protected, CSRF-protected,
 * audited, and invalidates the homepage brand cache.
 */
export async function POST(req: Request) {
  const [user, authError] = await requireAdmin("brand.update");
  if (authError) return authError;

  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as BulkFeaturedBody | null;
  if (!body || (body.mode !== "all" && body.mode !== "count")) {
    return NextResponse.json(
      { error: "mode must be 'all' or 'count'" },
      { status: 400 },
    );
  }

  if (
    body.mode === "count" &&
    (!Number.isSafeInteger(body.count) || body.count < 0 || body.count > 10_000)
  ) {
    return NextResponse.json(
      { error: "count must be an integer between 0 and 10000" },
      { status: 422 },
    );
  }

  const reason =
    typeof body.reason === "string" ? body.reason.trim().slice(0, 300) : "";

  try {
    const audited = await auditMutation(
      {
        actorId: user?.id ?? null,
        actorType: "ADMIN",
        action: "brand.bulk.featured",
        entityType: "Brand",
        entityId: null,
        reason:
          reason ||
          (body.mode === "all"
            ? "Set all publicly selectable brands as featured"
            : `Set exactly ${body.count} publicly selectable brands as featured`),
        captureSnapshot: false,
      },
      async () =>
        db.$transaction(async (tx) => {
          const eligibleCount = await tx.brand.count({
            where: ELIGIBLE_BRANDS_WHERE,
          });
          const targetCount =
            body.mode === "all" ? eligibleCount : body.count;

          if (targetCount > eligibleCount) {
            const error = new Error(
              `COUNT_EXCEEDS_ELIGIBLE:${eligibleCount}`,
            );
            throw error;
          }

          if (body.mode === "all") {
            const updated = await tx.brand.updateMany({
              where: ELIGIBLE_BRANDS_WHERE,
              data: { featured: true },
            });
            return {
              mode: body.mode,
              eligibleCount,
              featuredCount: updated.count,
              updatedCount: updated.count,
            };
          }

          const selected =
            targetCount === 0
              ? []
              : await tx.brand.findMany({
                  where: ELIGIBLE_BRANDS_WHERE,
                  orderBy: [
                    { sortOrder: "asc" },
                    { name: "asc" },
                    { id: "asc" },
                  ],
                  take: targetCount,
                  select: { id: true },
                });

          const cleared = await tx.brand.updateMany({
            where: ELIGIBLE_BRANDS_WHERE,
            data: { featured: false },
          });
          const featured =
            selected.length > 0
              ? await tx.brand.updateMany({
                  where: { id: { in: selected.map((brand) => brand.id) } },
                  data: { featured: true },
                })
              : { count: 0 };

          return {
            mode: body.mode,
            eligibleCount,
            featuredCount: featured.count,
            updatedCount: cleared.count + featured.count,
          };
        }),
    );

    try {
      revalidateTag(HOMEPAGE_CACHE_TAGS.brands, "default");
    } catch (error) {
      console.error("[brands/bulk-featured] cache invalidation failed:", error);
    }

    return NextResponse.json({ ok: true, data: audited.result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    if (message.startsWith("COUNT_EXCEEDS_ELIGIBLE:")) {
      const eligibleCount = Number(message.split(":")[1]) || 0;
      return NextResponse.json(
        {
          error: `تعداد درخواستی از تعداد برندهای قابل‌نمایش بیشتر است.`,
          eligibleCount,
        },
        { status: 422 },
      );
    }
    console.error("[brands/bulk-featured] mutation failed:", error);
    return NextResponse.json(
      { error: "عملیات ویژه‌سازی برندها انجام نشد." },
      { status: 500 },
    );
  }
}
