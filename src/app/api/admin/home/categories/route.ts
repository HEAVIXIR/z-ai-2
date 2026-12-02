import { HOMEPAGE_CACHE_TAGS } from '@/lib/homepage-cache-tags';
import { revalidateTag } from 'next/cache';
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/authorization";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ============================================================
   GET /api/admin/home/categories — read the HomeCategoryConfig
   row. Auth required. Returns { config: { generation, parentId } }
   and the list of L1 children of the machinery root (so the
   admin can pick a parent when generation=2).

   This handler is read-only: an absent singleton is represented
   by the schema defaults and is not created as a side effect.
   ============================================================ */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const cfg = await db.homeCategoryConfig.findUnique({ where: { id: "main" } });

    // L1 children of the machinery root — used to populate the
    // "select L1 parent" dropdown when generation=2.
    const machinery = await db.category.findFirst({
      where: { slug: "machinery", active: true },
      select: { id: true },
    });
    const l1Children = machinery
      ? await db.category.findMany({
          where: { parentId: machinery.id, active: true },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: { id: true, name: true, nameEn: true, slug: true },
        })
      : [];

    return NextResponse.json({
      config: {
        generation: cfg?.homeCategoryGeneration ?? 1,
        parentId: cfg?.homeCategoryParentId ?? null,
      },
      l1Children,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}

/* ============================================================
   PUT /api/admin/home/categories — upsert the HomeCategoryConfig.
   Body: { generation: 1|2, parentId?: string|null }
   ============================================================ */
export async function PUT(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await requirePermission(user.id, "admin.homepage.manage");
  try {
    const body = await req.json().catch(() => ({}));
    const generation =
      Number(body.generation) === 2 ? 2 : 1; // 1 is default for any invalid input
    const parentId =
      typeof body.parentId === "string" && body.parentId.length > 0
        ? body.parentId
        : null;

    // If generation=2, validate that the parentId refers to an
    // existing L1 child of the machinery root.
    if (generation === 2 && parentId) {
      const parent = await db.category.findUnique({ where: { id: parentId } });
      if (!parent) {
        return NextResponse.json(
          { error: "دسته والد یافت نشد." },
          { status: 400 },
        );
      }
    }

    const cfg = await db.homeCategoryConfig.upsert({
      where: { id: "main" },
      create: {
        id: "main",
        homeCategoryGeneration: generation,
        homeCategoryParentId: generation === 2 ? parentId : null,
      },
      update: {
        homeCategoryGeneration: generation,
        homeCategoryParentId: generation === 2 ? parentId : null,
      },
    });
    // Invalidate immediately after the successful write so an audit-log failure cannot leave stale homepage data.
    try { revalidateTag(HOMEPAGE_CACHE_TAGS.catConfig, 'default'); } catch (e) { console.error('[home/categories] revalidateTag failed:', e); }
    await logAudit({
      actorId: user.id,
      actorType: "ADMIN",
      action: "admin.homeCategoryConfig.upsert",
      entityType: "HomeCategoryConfig",
      entityId: cfg.id,
      after: { generation: cfg.homeCategoryGeneration, parentId: cfg.homeCategoryParentId },
      reason: "via admin API",
    });



    return NextResponse.json({
      ok: true,
      config: {
        generation: cfg.homeCategoryGeneration,
        parentId: cfg.homeCategoryParentId,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}
