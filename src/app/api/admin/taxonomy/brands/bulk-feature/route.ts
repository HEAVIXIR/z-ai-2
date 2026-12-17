import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";
import { can } from "@/lib/authorization";
import { checkCsrf } from "@/lib/csrf";
import { readBoundedJson } from "@/lib/read-bounded-json";
import { auditMutation } from "@/lib/audit-foundation";
import { getHomepageCacheTags } from "@/lib/homepage-cache-tags";

export const dynamic = "force-dynamic";

type Body = {
  mode?: "all" | "count" | "selected";
  count?: number;
  ids?: string[];
  featured?: boolean;
};

class BulkFeatureError extends Error {
  constructor(
    readonly code: "COUNT_EXCEEDS_CATALOG" | "COUNT_EXCEEDS_FEATURED" | "UNKNOWN_BRAND",
    readonly available: number,
  ) {
    super(code);
  }
}

export async function POST(req: Request) {
  const [user, authError] = await requireAdmin("brand.update");
  if (authError) return authError;
  if (!user?.id || !(await can(user.id, "brand.update"))) {
    return NextResponse.json(
      { error: "دسترسی لازم برای تغییر وضعیت ویژه برندها وجود ندارد." },
      { status: 403 },
    );
  }
  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }

  const parsed = await readBoundedJson<Body>(req, 64 * 1024);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  }
  const body = parsed.value;
  if (!body || typeof body.featured !== "boolean") {
    return NextResponse.json({ error: "مقدار featured الزامی است." }, { status: 400 });
  }

  const mode = body.mode ?? "all";
  if (mode !== "all" && mode !== "count" && mode !== "selected") {
    return NextResponse.json({ error: "حالت عملیات نامعتبر است." }, { status: 400 });
  }

  let selectedIds: string[] = [];
  if (mode === "count") {
    if (
      !Number.isSafeInteger(body.count) ||
      (body.count as number) < 0 ||
      (body.count as number) > 10_000
    ) {
      return NextResponse.json(
        { error: "تعداد باید عدد صحیح بین صفر تا ۱۰٬۰۰۰ باشد." },
        { status: 422 },
      );
    }
  }
  if (mode === "selected") {
    const rawIds = Array.isArray(body.ids) ? body.ids : [];
    if (rawIds.length > 1_000) {
      return NextResponse.json(
        { error: "حداکثر ۱۰۰۰ برند را می‌توان هم‌زمان انتخاب کرد." },
        { status: 422 },
      );
    }
    if (rawIds.some((id) =>
      typeof id !== "string" || id.trim().length === 0 || id.trim().length > 64
    )) {
      return NextResponse.json({ error: "شناسهٔ برند نامعتبر است." }, { status: 422 });
    }
    selectedIds = [...new Set(rawIds.map((id) => (id as string).trim()))];
    if (selectedIds.length < 1 || selectedIds.length > 1000) {
      return NextResponse.json(
        { error: "باید بین ۱ تا ۱۰۰۰ برند معتبر انتخاب شود." },
        { status: 422 },
      );
    }
  }

  const action = body.featured ? "brand.bulk.feature" : "brand.bulk.unfeature";
  const reason =
    mode === "all"
      ? `Bulk ${body.featured ? "feature" : "unfeature"} across the active brand catalog`
      : mode === "count"
        ? `Set featured state using count mode; target=${body.count}; featured=${body.featured}`
        : `Set featured state for ${selectedIds.length} selected brands; featured=${body.featured}`;

  try {
    const audited = await auditMutation(
      {
        actorId: user.id,
        actorType: "ADMIN",
        action,
        entityType: "Brand",
        entityId: null,
        reason,
        captureSnapshot: false,
        database: "main",
      },
      async () =>
        db.$transaction(async (tx) => {
          const catalogCount = await tx.brand.count({ where: { active: true, status: "ACTIVE" } });
          let changed = 0;
          let featuredCount = 0;
          const requested = mode === "all" ? catalogCount : mode === "count" ? body.count ?? 0 : selectedIds.length;

          if (mode === "all") {
            const currentlyFeatured = await tx.brand.count({ where: { active: true, status: "ACTIVE", featured: true } });
            changed = body.featured
              ? catalogCount - currentlyFeatured
              : currentlyFeatured;
            await tx.brand.updateMany({
              where: { active: true, status: "ACTIVE", featured: !body.featured },
              data: { featured: body.featured },
            });
            featuredCount = body.featured ? catalogCount : 0;
          } else if (mode === "count" && body.featured) {
            const targetCount = body.count ?? 0;
            if (targetCount > catalogCount) {
              throw new BulkFeatureError("COUNT_EXCEEDS_CATALOG", catalogCount);
            }
            const selected = targetCount
              ? await tx.brand.findMany({
                  where: { active: true, status: "ACTIVE" },
                  orderBy: [
                    { sortOrder: "asc" },
                    { name: "asc" },
                    { id: "asc" },
                  ],
                  take: targetCount,
                  select: { id: true },
                })
              : [];
            const currentlyFeaturedCount = await tx.brand.count({
              where: { active: true, status: "ACTIVE", featured: true },
            });
            const selectedAlreadyFeaturedCount = selected.length
              ? await tx.brand.count({
                  where: {
                    id: { in: selected.map((brand) => brand.id) },
                    active: true,
                    status: "ACTIVE",
                    featured: true,
                  },
                })
              : 0;
            changed =
              currentlyFeaturedCount -
              selectedAlreadyFeaturedCount +
              selected.length -
              selectedAlreadyFeaturedCount;

            await tx.brand.updateMany({
              where: { active: true, status: "ACTIVE", featured: true },
              data: { featured: false },
            });
            if (selected.length) {
              await tx.brand.updateMany({
                where: { id: { in: selected.map((brand) => brand.id) }, active: true, status: "ACTIVE" },
                data: { featured: true },
              });
            }
            featuredCount = selected.length;
          } else if (mode === "count") {
            const targetCount = body.count ?? 0;
            const currentlyFeaturedCount = await tx.brand.count({
              where: { active: true, status: "ACTIVE", featured: true },
            });
            if (targetCount > currentlyFeaturedCount) {
              throw new BulkFeatureError(
                "COUNT_EXCEEDS_FEATURED",
                currentlyFeaturedCount,
              );
            }
            const selected = targetCount
              ? await tx.brand.findMany({
                  where: { active: true, status: "ACTIVE", featured: true },
                  orderBy: [
                    { sortOrder: "asc" },
                    { name: "asc" },
                    { id: "asc" },
                  ],
                  take: targetCount,
                  select: { id: true },
                })
              : [];
            changed = selected.length;
            if (selected.length) {
              await tx.brand.updateMany({
                where: { id: { in: selected.map((brand) => brand.id) }, active: true, status: "ACTIVE", featured: true },
                data: { featured: false },
              });
            }
            featuredCount = currentlyFeaturedCount - selected.length;
          } else {
            const existingCount = await tx.brand.count({
              where: { id: { in: selectedIds }, active: true, status: "ACTIVE" },
            });
            if (existingCount !== selectedIds.length) {
              throw new BulkFeatureError("UNKNOWN_BRAND", existingCount);
            }
            const result = await tx.brand.updateMany({
              where: {
                id: { in: selectedIds },
                active: true,
                status: "ACTIVE",
                featured: !body.featured,
              },
              data: { featured: body.featured },
            });
            changed = result.count;
            featuredCount = await tx.brand.count({ where: { active: true, status: "ACTIVE", featured: true } });
          }

          return {
            mode,
            featured: body.featured,
            catalogCount,
            requested,
            changed,
            featuredCount,
          };
        }),
    );

    for (const tag of getHomepageCacheTags("brands")) {
      try {
        revalidateTag(tag, "default");
      } catch (error) {
        console.error(`[brand-bulk-feature] cache invalidation failed for ${tag}:`, error);
      }
    }

    return NextResponse.json({ ok: true, data: audited.result });
  } catch (error) {
    if (error instanceof BulkFeatureError) {
      const messages = {
        COUNT_EXCEEDS_CATALOG: "تعداد درخواستی از تعداد برندهای فعال بیشتر است.",
        COUNT_EXCEEDS_FEATURED: "تعداد درخواستی از تعداد برندهای فعلاً ویژه بیشتر است.",
        UNKNOWN_BRAND: "یک یا چند برند انتخاب‌شده دیگر وجود ندارند.",
      };
      return NextResponse.json(
        { error: messages[error.code], available: error.available },
        { status: 422 },
      );
    }
    console.error("[brand-bulk-feature] operation failed:", error);
    return NextResponse.json(
      { error: "عملیات گروهی برندها انجام نشد." },
      { status: 500 },
    );
  }
}
