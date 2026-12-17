import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { logAudit } from "@/lib/audit";
import { DEFAULT_SITE_MENU } from "@/lib/site-menu-defaults";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* GET /api/admin/menu */
export async function GET() {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const canRead = await hasPermission(sessionUser.id, "admin.navigation.read");
  const canManage = await hasPermission(sessionUser.id, "admin.navigation.manage");
  if (!canRead && !canManage) {
    return NextResponse.json(
      { error: "Forbidden: requires admin.navigation.read or admin.navigation.manage" },
      { status: 403 },
    );
  }
  try {
    const items = await db.menuItem.findMany({
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    });
    return NextResponse.json({ items });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}

function menuData(body: any) {
  const data: any = {};
  const allowed = ["title", "href", "icon", "order", "parentId", "openInNew", "active"];
  for (const k of allowed) {
    if (k in body) {
      if (k === "openInNew" || k === "active") data[k] = Boolean(body[k]);
      else if (k === "order") data[k] = Number(body[k]) || 0;
      else data[k] = body[k] === undefined ? null : body[k];
    }
  }
  return data;
}

/* POST /api/admin/menu — create new item. */
export async function POST(req: Request) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await hasPermission(sessionUser.id, "admin.navigation.manage"))) {
    return NextResponse.json(
      { error: "Forbidden: requires admin.navigation.manage" },
      { status: 403 },
    );
  }
  try {
    const body = await req.json().catch(() => ({}));
    if (body.action === "seed-defaults") {
      const result = await db.$transaction(async (tx) => {
        const existingCount = await tx.menuItem.count();
        if (existingCount > 0) return { seeded: false, count: existingCount };
        await tx.menuItem.createMany({ data: DEFAULT_SITE_MENU.map((item) => ({ ...item })) });
        return { seeded: true, count: DEFAULT_SITE_MENU.length };
      });
      if (result.seeded) {
        await logAudit({
          actorId: sessionUser.id,
          actorType: "ADMIN",
          action: "admin.menuItems.seedDefaults",
          entityType: "MenuItem",
          entityId: "site-menu-defaults",
          after: { count: result.count },
          reason: "initialized an empty site menu from canonical defaults",
        });
      }
      const items = await db.menuItem.findMany({
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      });
      return NextResponse.json({ ok: true, ...result, items });
    }
    if (!body.title) {
      return NextResponse.json({ error: "title is required" }, { status: 400 });
    }
    const item = await db.menuItem.create({ data: menuData(body) });
    await logAudit({
      actorId: sessionUser.id,
      actorType: "ADMIN",
      action: "admin.menuItems.create",
      entityType: "MenuItem",
      entityId: item.id,
      after: { title: item.title, href: item.href, parentId: item.parentId, order: item.order, active: item.active },
      reason: "via admin API",
    });
    return NextResponse.json({ ok: true, item });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}

/* PUT /api/admin/menu — bulk update (body.items: [{id, ...}]) or single ({id, ...}). */
export async function PUT(req: Request) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await hasPermission(sessionUser.id, "admin.navigation.manage"))) {
    return NextResponse.json(
      { error: "Forbidden: requires admin.navigation.manage" },
      { status: 403 },
    );
  }
  try {
    const body = await req.json().catch(() => ({}));
    if (Array.isArray(body.items)) {
      const updatedItems = await Promise.all(
        body.items.map((it: any) =>
          db.menuItem.update({
            where: { id: String(it.id) },
            data: menuData(it),
          }),
        ),
      );
      for (const u of updatedItems) {
        await logAudit({
          actorId: sessionUser.id,
          actorType: "ADMIN",
          action: "admin.menuItems.update",
          entityType: "MenuItem",
          entityId: u.id,
          after: { title: u.title, href: u.href, parentId: u.parentId, order: u.order, active: u.active },
          reason: "via admin API",
        });
      }
      const items = await db.menuItem.findMany({
        orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      });
      return NextResponse.json({ ok: true, items });
    }
    if (!body.id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }
    const item = await db.menuItem.update({
      where: { id: String(body.id) },
      data: menuData(body),
    });
    await logAudit({
      actorId: sessionUser.id,
      actorType: "ADMIN",
      action: "admin.menuItems.update",
      entityType: "MenuItem",
      entityId: item.id,
      after: { title: item.title, href: item.href, parentId: item.parentId, order: item.order, active: item.active },
      reason: "via admin API",
    });
    return NextResponse.json({ ok: true, item });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}

/* DELETE /api/admin/menu?id=... */
export async function DELETE(req: Request) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await hasPermission(sessionUser.id, "admin.navigation.manage"))) {
    return NextResponse.json(
      { error: "Forbidden: requires admin.navigation.manage" },
      { status: 403 },
    );
  }
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });
    const before = await db.menuItem.findUnique({ where: { id }, select: { id: true, title: true, href: true, parentId: true, order: true, active: true } });
    await db.menuItem.delete({ where: { id } });
    await logAudit({
      actorId: sessionUser.id,
      actorType: "ADMIN",
      action: "admin.menuItems.delete",
      entityType: "MenuItem",
      entityId: id,
      before,
      reason: "via admin API",
    });
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}
