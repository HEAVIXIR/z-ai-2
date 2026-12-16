import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { DEFAULT_SITE_MENU } from "@/lib/site-menu-defaults";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* GET /api/menu — public menu items, auto-seeds defaults if empty. */
export async function GET() {
  try {
    let items = await db.menuItem.findMany({
      where: { active: true },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    });
    // Keep public GET read-only: if the admin has not populated the menu yet,
    // render the canonical defaults without writing to the database.
    return NextResponse.json({ items: items.length > 0 ? items : DEFAULT_SITE_MENU });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}
