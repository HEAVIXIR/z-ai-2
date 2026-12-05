import { NextResponse } from "next/server";
import { searchBrands } from "@/lib/search";
import { db } from "@/lib/db";
import { BRAND_UNAVAILABLE_STATUSES } from "@/lib/brand-labels";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/brands/search?q=...
 *
 * Public, no-auth, alias-aware global brand search. Category selection does
 * not constrain brand identity or visibility.
 *
 * P1-18: delegates to `searchBrands` (src/lib/search.ts) which performs
 * Persian normalization (ي→ی, ك→ک, ZWNJ strip, Arabic→Persian digits,
 * lowercase) and matches against name / nameEn / shortName plus the
 * BrandAlias.normalizedValue column (symmetric: aliases are normalized
 * on write through `normalizeAliasValue`).
 *
 * Returns a bounded page of the global brand catalog with a continuation flag:
 *   { brands: [{ id, slug, name, nameEn, shortName, country, logoUrl,
 *               type, status, verification, featured, listingsCount }] }
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const rawQ = url.searchParams.get("q")?.trim() ?? "";
    const limit = Math.max(1, Math.min(50, Number.parseInt(url.searchParams.get("limit") ?? "50", 10) || 50));
    const offset = Math.max(0, Math.min(10000, Number.parseInt(url.searchParams.get("offset") ?? "0", 10) || 0));
    // Empty query powers the initial picker drawer: show active global suggestions.
    // Typed queries search the full catalog and never apply a category visibility filter.
    const brands = rawQ
      ? await searchBrands(rawQ, { take: limit + 1, skip: offset })
      : await db.brand.findMany({
          where: { active: true, status: { notIn: [...BRAND_UNAVAILABLE_STATUSES] } },
          take: limit + 1,\n          skip: offset,
          orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
          select: {
            id: true, slug: true, name: true, nameEn: true, shortName: true,
            country: true, logoUrl: true, type: true, status: true,
            verification: true, featured: true,
            _count: { select: { listings: { where: { status: "PUBLISHED" } } } },
          },
        }).then((rows) => rows.map((b) => ({ ...b, listingsCount: b._count.listings })));

    // Backward-compat: the original endpoint returned `_count: { listings }`.
    // Map `listingsCount` back to that shape so existing clients
    // (BrandLiveSearch, etc.) keep working.
    return NextResponse.json({
      hasMore: brands.length > limit,\n      nextOffset: offset + Math.min(brands.length, limit),\n      brands: brands.slice(0, limit).map((b) => ({
        id: b.id,
        slug: b.slug,
        name: b.name,
        nameEn: b.nameEn,
        shortName: b.shortName,
        country: b.country,
        logoUrl: b.logoUrl,
        type: b.type,
        status: b.status,
        verification: b.verification,
        featured: b.featured,
        listingsCount: b.listingsCount,
        _count: { listings: b.listingsCount },
      })),
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}
