import { NextResponse, type NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";
import { can } from "@/lib/authorization";
import { checkCsrf } from "@/lib/csrf";
import { auditMutation } from "@/lib/audit-foundation";
import { getHomepageCacheTags } from "@/lib/homepage-cache-tags";

export const dynamic = "force-dynamic";

type Body = {
  mode?: "all" | "count" | "selected";
  count?: number;
  ids?: string[];
  featured?: boolean;
};

export async function POST(req: NextRequest) {
  const [user, authError] = await requireAdmin("brand.update");
  if (authError) return authError;
  if (!user?.id || !(await can(user.id, "brand.update"))) {
    return NextResponse.json({ error: "دسترسی لازم برای تغییر وضعیت ویژه برندها وجود ندارد." }, { status: 403 });
  }
  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as Body | null;
  if (!body || typeof body.featured !== "boolean") {
    return NextResponse.json({ error: "مقدار featured الزامی است." }, { status: 400 });
  }

  const mode = body.mode ?? "all";
  if (!["all", "count", "selected"].includes(mode)) {
    return NextResponse.json({ error: "حالت عملیات نامعتبر است." }, { status: 400 });
  }

  let ids: string[] | undefined;
  let where: { featured?: boolean; id?: { in: string[] } } = mode === "all" ? {} : { featured: !body.featured };

  if (mode === "count") {
    const count = Number(body.count);
    if (!Number.isInteger(count) || count < 1 || count > 10000) {
      return NextResponse.json({ error: "تعداد باید عدد صحیح بین ۱ تا ۱۰۰۰۰ باشد." }, { status: 422 });
    }
    const candidates = await db.brand.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }, { id: "asc" }],
      take: count,
      select: { id: true },
    });
    ids = candidates.map((brand) => brand.id);
    where = ids.length ? { id: { in: ids } } : { id: { in: ["__no_matching_brand__"] } };
  } else if (mode === "selected") {
    const selectedIds = Array.isArray(body.ids)
      ? [...new Set(body.ids.filter((id): id is string => typeof id === "string" && id.length > 0))]
      : [];
    if (selectedIds.length < 1 || selectedIds.length > 1000) {
      return NextResponse.json({ error: "باید بین ۱ تا ۱۰۰۰ شناسهٔ معتبر انتخاب شود." }, { status: 422 });
    }
    ids = selectedIds;
    where = { featured: !body.featured, id: { in: selectedIds } };
  }

  const beforeCount = await db.brand.count({ where });
  const result = await auditMutation(
    {
      actorId: user.id,
      actorType: "ADMIN",
      action: body.featured ? "brand.bulk.feature" : "brand.bulk.unfeature",
      entityType: "Brand",
      entityId: null,
      reason: mode === "all"
        ? "Bulk brand featured status changed for the full catalog"
        : `Bulk brand featured status changed using mode=${mode}; requested=${mode === "count" ? body.count : ids?.length}`,
      before: { matchingBrands: beforeCount, featured: !body.featured },
      database: "main",
    },
    async () => db.brand.updateMany({ where, data: { featured: body.featured! } }),
  );

  for (const tag of getHomepageCacheTags("brands")) {
    try {
      revalidateTag(tag, "default");
    } catch (error) {
      console.error(`[brand-bulk-feature] cache invalidation failed for ${tag}:`, error);
    }
  }

  return NextResponse.json({
    ok: true,
    data: {
      mode,
      featured: body.featured,
      matched: beforeCount,
      changed: result.result.count,
      requested: mode === "count" ? body.count : mode === "selected" ? ids?.length : beforeCount,
    },
  });
}
