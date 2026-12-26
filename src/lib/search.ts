import { db } from "@/lib/db";
import { normalizeAliasValue } from "@/lib/brand-alias";
import { BRAND_UNAVAILABLE_STATUSES } from "@/lib/brand-labels";
import { SUPPLY_LISTING_TYPES } from "@/lib/transaction-type-routing";

/* ============================================================
   HEAVIX — Search normalization + indexing layer (P1-18)
   ------------------------------------------------------------
   HEAVIX-AUDIT-2026-09-20 §8: search currently uses raw DB LIKE
   queries. This module is the canonical search pipeline for
   HEAVIX — every public search entry point must funnel through
   these helpers so that:

     1. Persian normalization (ي→ی, ك→ک, ZWNJ strip, Arabic→Persian
        digits, lowercase, collapse spaces) happens once and
        consistently. Users type "کاترپیلار", "كاترپیلار", or
        "کاترپیلار " and they all hit the same row.
     2. `contains` clauses are built from a single normalized
        query and OR-ed across the searchable fields.
     3. Filter composition (category / brand / transaction /
        province / city) is centralized.

   SQLite has no full-text index in the dev/preview env, so the
   pipeline uses Prisma `contains` (which maps to LIKE). When the
   project migrates to PostgreSQL (ADR-001), the same `buildSearchWhere`
   output can be transparently routed through `tsvector` columns
   by swapping the helper internals — the public contract stays
   stable.

   The module is intentionally server-only (imports Prisma).
   ============================================================ */

/**
 * Persian-aware search normalization.
 *
 * Sequence (order matters):
 *  1. Arabic→Persian digits (٠→۰, ١→۱, ...) so numeric queries
 *     typed with an Arabic keyboard hit Persian-digit content.
 *  2. Arabic YEH (ي) → Persian YEH (ی).
 *  3. Arabic KAF (ك) → Persian KAF (ک).
 *  4. Strip ZWNJ / ZWJ (U+200C, U+200D) — they break `contains`.
 *  5. Strip tatweel (ـ, U+0640).
 *  6. Lowercase (ASCII only — Persian has no case).
 *  7. Collapse repeated whitespace to a single space.
 *  8. Trim.
 *
 * Always returns a non-null string (empty when input is empty).
 */
export function normalizeSearchQuery(q: string): string {
  if (!q) return "";
  return q
    .toString()
    // Arabic-Indic digits → Persian digits
    .replace(/[\u0660-\u0669]/g, (d) =>
      String("٠١٢٣٤٥٦٧٨٩".indexOf(d)),
    )
    // Persian digits → ASCII digits (so numeric search works against
    // both stored ASCII numbers and the user's typed Persian digits)
    .replace(/[\u06F0-\u06F9]/g, (d) =>
      String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)),
    )
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u200c\u200d]/g, "")
    .replace(/\u0640/g, "") // tatweel
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Build a Prisma `where` clause that OR-s `contains` clauses across
 * the given scalar field names for a single (already-normalized)
 * query string.
 *
 * Returns `undefined` when the query is empty so callers can spread
 * it cleanly:
 *
 *     const where = {
 *       status: "PUBLISHED",
 *       ...(buildSearchWhere(["title","shortDesc","description"], q) ?? {}),
 *     };
 *
 * `mode` defaults to "insensitive" — on SQLite this is a no-op
 * (LIKE is already ASCII-case-insensitive) but it makes the contract
 * explicit and ready for the PostgreSQL migration.
 */
export type PrismaWhere = Record<string, unknown>;

export function buildSearchWhere(
  fields: string[],
  q: string,
): PrismaWhere | undefined {
  const nq = normalizeSearchQuery(q);
  if (!nq) return undefined;
  return {
    OR: fields.map((f) => ({
      [f]: { contains: nq },
    })),
  };
}

/**
 * Compose two OR-clauses (or any clauses) into a single OR array.
 * Useful when the listing search has to OR its free-text clauses
 * with its category-slug clauses.
 */
export function mergeOrClauses(
  base: PrismaWhere | undefined,
  extra: PrismaWhere | undefined,
): PrismaWhere | undefined {
  if (!base && !extra) return undefined;
  if (!base) return extra;
  if (!extra) return base;
  const baseOr = Array.isArray(base.OR) ? base.OR : [base];
  const extraOr = Array.isArray(extra.OR) ? extra.OR : [extra];
  return { OR: [...baseOr, ...extraOr] };
}

/**
 * Coerce a price input (number, string, BigInt-able) to a `bigint | null`.
 * Non-numeric / negative values are dropped (returns null) so callers
 * can spread cleanly. Used by the Phase 4 faceted `priceMin`/`priceMax`
 * filters in `searchListings` (and re-used by `src/lib/search-service.ts`).
 */
function toBigIntSafe(v: number | string | null | undefined): bigint | null {
  if (v === null || v === undefined || v === "") return null;
  try {
    const n = typeof v === "string" ? v.replace(/[^\d-]/g, "") : String(v);
    if (n === "" || n === "-") return null;
    const bi = BigInt(n);
    return bi < 0n ? null : bi;
  } catch {
    return null;
  }
}
// re-export so search-service can reuse it
export { toBigIntSafe };

/* ============================================================
   Listing search
   ============================================================ */

export interface SearchListingsParams {
  q?: string | null;
  category?: string | null; // slug OR free text
  brand?: string | null; // slug OR free text
  transactionType?: string | null; // key (SALE | RENT | ...)
  province?: string | null; // canonical provinceId OR legacy string match
  city?: string | null; // canonical cityId OR legacy string match
  /** Phase 4 deepening — faceted filters (P4-SEARCH-DISCOVERY) */
  priceMin?: number | string | null; // BigInt-able
  priceMax?: number | string | null;
  condition?: "NEW" | "USED" | "REFURBISHED" | null;
  yearMin?: number | null;
  yearMax?: number | null;
  sort?: "newest" | "oldest" | "price-asc" | "price-desc" | "featured" | null;
  limit?: number;
  offset?: number;
}

export interface ListingSearchHit {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  shortDesc: string | null;
  price: string | null;
  priceType: string;
  listingType: string;
  condition: string | null;
  province: string | null;
  city: string | null;
  year: number | null;
  workingHours: number | null;
  featured: boolean;
  verified: boolean;
  publishedAt: string | null;
  brand: {
    id: string;
    name: string;
    nameEn: string | null;
    slug: string;
    country: string | null;
  } | null;
  category: {
    id: string;
    name: string;
    nameEn: string | null;
    slug: string;
    icon: string | null;
  } | null;
  image: string | null;
}

/**
 * Canonical listing search.
 *
 * Combines:
 *   • normalized free-text OR over title / shortDesc / description
 *   • category filter (slug OR contains on name)
 *   • brand filter (slug OR contains on name / nameEn)
 *   • transactionType filter (key)
 *   • province filter (canonical provinceId OR legacy string contains)
 *   • city filter (canonical cityId OR legacy string contains)
 *
 * Only PUBLISHED listings are returned. Ordering is
 * `featured DESC, createdAt DESC` so featured ads float to the top.
 */
export async function searchListings(
  params: SearchListingsParams,
): Promise<{ results: ListingSearchHit[]; total: number }> {
  const limit = Math.min(100, Math.max(1, params.limit ?? 20));
  const offset = Math.max(0, params.offset ?? 0);

  const where: PrismaWhere = {
    status: "PUBLISHED",
    // Public catalog search must never surface legacy demand-side rows
    // that were incorrectly materialized as Listing records.
    listingType: { in: [...SUPPLY_LISTING_TYPES] },
  };

  // Free text
  const q = params.q?.trim();
  if (q) {
    const textClause = buildSearchWhere(
      ["title", "shortDesc", "description"],
      q,
    );
    if (textClause) {
      where.OR = textClause.OR;
    }
  }

  // Category — slug OR name contains
  const cat = params.category?.trim();
  if (cat) {
    const catClause: PrismaWhere = {
      OR: [
        { category: { slug: cat } },
        { category: { name: { contains: normalizeSearchQuery(cat) } } },
      ],
    };
    where.OR = where.OR
      ? [...(where.OR as PrismaWhere[]), ...((catClause as any)?.OR || [])]
      : catClause.OR as any;
  }

  // Brand — slug OR name/nameEn contains
  const br = params.brand?.trim();
  if (br) {
    const brandClause: PrismaWhere = {
      OR: [
        { brand: { slug: br } },
        { brand: { name: { contains: normalizeSearchQuery(br) } } },
        { brand: { nameEn: { contains: normalizeSearchQuery(br) } } },
      ],
    };
    where.OR = where.OR
      ? [...(where.OR as PrismaWhere[]), ...((brandClause as any)?.OR || [])]
      : (brandClause as any)?.OR;
  }

  // Transaction type (key)
  if (params.transactionType) {
    // Match by TransactionType.key OR legacy Listing.listingType string.
    where.OR = where.OR
      ? [
          ...(where.OR as PrismaWhere[]),
          { transactionType: { key: params.transactionType } },
          { listingType: params.transactionType },
        ]
      : [
          { transactionType: { key: params.transactionType } },
          { listingType: params.transactionType },
        ];
  }

  // Province — canonical provinceId OR legacy string contains
  const prov = params.province?.trim();
  if (prov) {
    where.OR = where.OR
      ? [
          ...(where.OR as PrismaWhere[]),
          { provinceId: prov },
          { province: { contains: normalizeSearchQuery(prov) } },
        ]
      : [
          { provinceId: prov },
          { province: { contains: normalizeSearchQuery(prov) } },
        ];
  }

  // City — canonical cityId OR legacy string contains
  const c = params.city?.trim();
  if (c) {
    where.OR = where.OR
      ? [
          ...(where.OR as PrismaWhere[]),
          { cityId: c },
          { city: { contains: normalizeSearchQuery(c) } },
        ]
      : [
          { cityId: c },
          { city: { contains: normalizeSearchQuery(c) } },
        ];
  }

  // ── Phase 4 deepening — faceted filters (P4-SEARCH-DISCOVERY) ──
  // Price range (BigInt column). Coerce via the same parseBig-style
  // logic used across the codebase so callers can pass either a
  // number, numeric string, or Persian-digit string.
  const priceFilter: PrismaWhere = {};
  if (params.priceMin !== null && params.priceMin !== "" && params.priceMin !== undefined) {
    const bi = toBigIntSafe(params.priceMin);
    if (bi !== null) priceFilter.gte = bi;
  }
  if (params.priceMax !== null && params.priceMax !== "" && params.priceMax !== undefined) {
    const bi = toBigIntSafe(params.priceMax);
    if (bi !== null) priceFilter.lte = bi;
  }
  if (Object.keys(priceFilter).length > 0) {
    where.AND = [
      ...((where.AND as PrismaWhere[] | undefined) ?? []),
      { price: priceFilter },
    ];
  }

  // Condition (NEW | USED | REFURBISHED)
  if (params.condition) {
    where.AND = [
      ...((where.AND as PrismaWhere[] | undefined) ?? []),
      { condition: params.condition },
    ];
  }

  // Year range (Int column)
  const yearFilter: PrismaWhere = {};
  if (params.yearMin !== null && params.yearMin !== undefined) {
    const n = Number(params.yearMin);
    if (Number.isFinite(n)) yearFilter.gte = n;
  }
  if (params.yearMax !== null && params.yearMax !== undefined) {
    const n = Number(params.yearMax);
    if (Number.isFinite(n)) yearFilter.lte = n;
  }
  if (Object.keys(yearFilter).length > 0) {
    where.AND = [
      ...((where.AND as PrismaWhere[] | undefined) ?? []),
      { year: yearFilter },
    ];
  }

  // Sort — maps the user-facing sort key to a Prisma orderBy array.
  // `featured` (default) preserves the original "featured DESC, then
  // newest" behavior so featured ads float to the top.
  const orderBy =
    params.sort === "oldest"
      ? [{ createdAt: "asc" as const }]
      : params.sort === "price-asc"
        ? [{ price: "asc" as const }, { createdAt: "desc" as const }]
        : params.sort === "price-desc"
          ? [{ price: "desc" as const }, { createdAt: "desc" as const }]
          : params.sort === "newest"
            ? [{ createdAt: "desc" as const }]
            : [{ featured: "desc" as const }, { createdAt: "desc" as const }];

  const [total, rows] = await Promise.all([
    db.listing.count({ where: where as any }),
    db.listing.findMany({
      where: where as any,
      skip: offset,
      take: limit,
      orderBy,
      include: {
        brand: {
          select: { id: true, name: true, nameEn: true, slug: true, country: true },
        },
        category: {
          select: { id: true, name: true, nameEn: true, slug: true, icon: true },
        },
        images: { take: 1, orderBy: { sortOrder: "asc" } },
      },
    }),
  ]);

  const results: ListingSearchHit[] = rows.map((l) => ({
    id: l.id,
    slug: l.slug,
    title: l.title,
    description: l.description,
    shortDesc: l.shortDesc,
    price: l.price ? l.price.toString() : null,
    priceType: l.priceType,
    listingType: l.listingType,
    condition: l.condition,
    province: l.province,
    city: l.city,
    year: l.year,
    workingHours: l.workingHours,
    featured: l.featured && (!l.featuredUntil || l.featuredUntil.getTime() > Date.now()),
    verified: l.verified,
    publishedAt: l.publishedAt ? l.publishedAt.toISOString() : null,
    brand: l.brand
      ? {
          id: l.brand.id,
          name: l.brand.name,
          nameEn: l.brand.nameEn,
          slug: l.brand.slug,
          country: l.brand.country,
        }
      : null,
    category: l.category
      ? {
          id: l.category.id,
          name: l.category.name,
          nameEn: l.category.nameEn,
          slug: l.category.slug,
          icon: l.category.icon,
        }
      : null,
    image: l.images?.[0]?.url ?? null,
  }));

  return { results, total };
}

/* ============================================================
   Brand search
   ============================================================ */

export interface BrandSearchHit {
  id: string;
  slug: string;
  name: string;
  nameEn: string | null;
  shortName: string | null;
  country: string | null;
  logoUrl: string | null;
  type: string | null;
  status: string;
  verification: string;
  featured: boolean;
  listingsCount: number;
}

/**
 * Persian-aware brand search across name / nameEn / shortName plus
 * the alias table (normalized). Aliases are matched against the
 * normalized query via `BrandAlias.normalizedValue contains normQ`
 * — the alias table is populated through `normalizeAliasValue` on
 * write, so the comparison is symmetric.
 *
 * `take` defaults to 20. Returns the public card shape used by the
 * hero search + command palette.
 */
export async function searchBrands(
  q: string,
  opts: { take?: number; skip?: number; categoryId?: string } = {},
): Promise<BrandSearchHit[]> {
  const rawQ = (q ?? "").trim();
  if (!rawQ) return [];
  const normQ = normalizeAliasValue(rawQ);
  const take = Math.min(51, Math.max(1, opts.take ?? 20));
  const skip = Math.max(0, Math.min(10000, Math.trunc(opts.skip ?? 0)));

  // PostgreSQL contains is case-sensitive unless mode is explicit.
  // Use insensitive matching for canonical names and normalized aliases so
  // lower-case English queries work even before an alias backfill completes.
  const where: PrismaWhere = {
    active: true,
    status: { notIn: [...BRAND_UNAVAILABLE_STATUSES] },
    OR: [
      { name: { contains: rawQ, mode: "insensitive" } },
      { name: { contains: normQ, mode: "insensitive" } },
      { nameEn: { contains: rawQ, mode: "insensitive" } },
      { nameEn: { contains: normQ, mode: "insensitive" } },
      { shortName: { contains: rawQ, mode: "insensitive" } },
      { shortName: { contains: normQ, mode: "insensitive" } },
      { aliases: { some: { normalizedValue: { contains: normQ } } } },
    ],
  };
  // Brand identity is global across the marketplace. Category associations
  // remain useful for facets and recommendations, but must never hide a
  // valid brand from the canonical brand picker.
  const brands = await db.brand.findMany({
    where: where as any,
    take,
    skip,
    orderBy: [{ featured: "desc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      nameEn: true,
      shortName: true,
      country: true,
      logoUrl: true,
      type: true,
      status: true,
      verification: true,
      featured: true,
      _count: { select: { listings: { where: { status: "PUBLISHED" } } } },
    },
  });

  return brands.map((b) => ({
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
    listingsCount: b._count.listings,
  }));
}

/* ============================================================
   Category search
   ============================================================ */

export interface CategorySearchHit {
  id: string;
  slug: string;
  name: string;
  nameEn: string | null;
  domain: string | null;
  layer: string;
  icon: string | null;
  parentId: string | null;
  level: number;
}

/**
 * Persian-aware category search across name + nameEn.
 *
 * `layer` filter is optional (CATALOG | MARKETPLACE | SERVICE | FALLBACK).
 */
export async function searchCategories(
  q: string,
  opts: { take?: number; layer?: string } = {},
): Promise<CategorySearchHit[]> {
  const rawQ = (q ?? "").trim();
  if (!rawQ) return [];
  const normQ = normalizeSearchQuery(rawQ);
  const take = Math.min(50, Math.max(1, opts.take ?? 20));

  const where: PrismaWhere = {
    OR: [
      { name: { contains: rawQ } },
      { name: { contains: normQ } },
      { nameEn: { contains: rawQ } },
      { nameEn: { contains: normQ } },
    ],
  };
  if (opts.layer) where.layer = opts.layer;

  const cats = await db.category.findMany({
    where: where as any,
    take,
    orderBy: [{ level: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      nameEn: true,
      domain: true,
      layer: true,
      icon: true,
      parentId: true,
      level: true,
    },
  });

  return cats.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    nameEn: c.nameEn,
    domain: c.domain,
    layer: c.layer,
    icon: c.icon,
    parentId: c.parentId,
    level: c.level,
  }));
}
