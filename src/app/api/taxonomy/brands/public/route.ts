import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Public, allowlisted brand cards for PageBuilder. Never expose the admin brand catalogue. */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const rawLimit = Number(url.searchParams.get("limit") ?? 12);
    const take = Number.isFinite(rawLimit) && rawLimit > 0
      ? Math.min(24, Math.max(1, Math.trunc(rawLimit)))
      : 12;
    const orderBy = url.searchParams.get("sort") === "featured"
      ? [{ featured: "desc" as const }, { name: "asc" as const }]
      : [{ name: "asc" as const }];
    const brands = await db.brand.findMany({
      where: { active: true, status: "ACTIVE" },
      orderBy,
      take,
      select: { id: true, slug: true, name: true, nameEn: true, logoUrl: true, featured: true },
    });
    return NextResponse.json({ brands });
  } catch (error) {
    console.error("[public-brands] lookup failed", error);
    return NextResponse.json({ error: "برندها موقتاً در دسترس نیستند" }, { status: 503 });
  }
}
