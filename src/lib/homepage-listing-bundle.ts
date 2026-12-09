import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { SUPPLY_LISTING_TYPES } from "@/lib/transaction-type-routing";
import { withHomepageQueryDiagnostics } from "@/lib/homepage-query-diagnostics";

export type HomeListingRow = {
  id: string;
  slug: string;
  title: string;
  shortDesc: string | null;
  description: string | null;
  brand: { name: string } | null;
  price: bigint | null;
  priceType: string;
  images: { url: string }[];
  category: { icon: string | null } | null;
  year: number | null;
  city: string | null;
  province: string | null;
  workingHours: number | null;
  condition: string | null;
  featured: boolean;
  verified: boolean;
  viewCount: number;
  publishedAt: Date | null;
};

export type HomepageListingStatsRow = {
  featured: boolean;
  _count: { _all: number };
};

type HomepageListingBundleSqlRow = {
  section: "featured" | "verified-strict" | "verified-inclusive" | "latest" | "hero" | "stats";
  position: bigint | null;
  id: string | null;
  slug: string | null;
  title: string | null;
  shortDesc: string | null;
  description: string | null;
  price: bigint | null;
  priceType: string | null;
  year: number | null;
  city: string | null;
  province: string | null;
  workingHours: number | null;
  condition: string | null;
  featured: boolean | null;
  verified: boolean | null;
  viewCount: number | null;
  publishedAt: Date | null;
  brandName: string | null;
  brandExists: boolean;
  categoryIcon: string | null;
  categoryExists: boolean;
  imageUrl: string | null;
  statFeatured: boolean | null;
  statCount: bigint | null;
};

export type HomepageListingBundle = {
  featuredRows: HomeListingRow[];
  verifiedStrictRows: HomeListingRow[];
  verifiedInclusiveRows: HomeListingRow[];
  latestRows: HomeListingRow[];
  listingStatsRows: HomepageListingStatsRow[];
  heroCardListingRows: HomeListingRow[];
};

/**
 * Fetch every uncached homepage Listing section in one PostgreSQL round-trip.
 *
 * Prisma's HTTP-backed Prisma Postgres adapter serializes concurrent queries
 * on a request-scoped client. A Promise.all containing five independent
 * Listing queries therefore accumulated several seconds of queue time.
 * These bounded, section-specific CTEs preserve each section's exact filter,
 * ordering and limit while allowing PostgreSQL to execute them in one request.
 */
export async function getHomepageListingBundle(
  heroCardListingIds: string[],
): Promise<HomepageListingBundle> {
  const listingTypes = Prisma.join([...SUPPLY_LISTING_TYPES]);
  const heroIdsFilter = heroCardListingIds.length
    ? Prisma.sql`l."id" IN (${Prisma.join(heroCardListingIds)})`
    : Prisma.sql`FALSE`;

  const rows = await withHomepageQueryDiagnostics("listing.bundle", () =>
    db.$queryRaw<HomepageListingBundleSqlRow[]>(Prisma.sql`
      WITH
      featured AS (
        SELECT
          l."id", l."slug", l."title", l."shortDesc", l."description",
          l."price", l."priceType", l."year", l."city", l."province",
          l."workingHours", l."condition", l."featured", l."verified",
          l."viewCount", l."publishedAt", l."brandId", l."categoryId",
          ROW_NUMBER() OVER (ORDER BY l."publishedAt" DESC NULLS LAST) AS "position"
        FROM "Listing" l
        WHERE l."status" = 'PUBLISHED'
          AND l."featured" = TRUE
          -- JSON row inspection remains valid on Preview databases that have
          -- not yet applied the additive featuredUntil migration.
          AND (
            to_jsonb(l)->>'featuredUntil' IS NULL
            OR (to_jsonb(l)->>'featuredUntil')::timestamptz > NOW()
          )
          AND l."listingType" IN (${listingTypes})
        ORDER BY l."publishedAt" DESC NULLS LAST
        LIMIT 8
      ),
      verified_strict AS (
        SELECT
          l."id", l."slug", l."title", l."shortDesc", l."description",
          l."price", l."priceType", l."year", l."city", l."province",
          l."workingHours", l."condition", l."featured", l."verified",
          l."viewCount", l."publishedAt", l."brandId", l."categoryId",
          ROW_NUMBER() OVER (ORDER BY l."publishedAt" DESC NULLS LAST) AS "position"
        FROM "Listing" l
        WHERE l."status" = 'PUBLISHED'
          AND l."verified" = TRUE
          AND l."listingType" IN (${listingTypes})
        ORDER BY l."publishedAt" DESC NULLS LAST
        LIMIT 8
      ),
      verified_inclusive AS (
        SELECT
          l."id", l."slug", l."title", l."shortDesc", l."description",
          l."price", l."priceType", l."year", l."city", l."province",
          l."workingHours", l."condition", l."featured", l."verified",
          l."viewCount", l."publishedAt", l."brandId", l."categoryId",
          ROW_NUMBER() OVER (ORDER BY l."publishedAt" DESC NULLS LAST) AS "position"
        FROM "Listing" l
        WHERE l."status" = 'PUBLISHED'
          AND l."listingType" IN (${listingTypes})
        ORDER BY l."publishedAt" DESC NULLS LAST
        LIMIT 8
      ),
      latest AS (
        SELECT
          l."id", l."slug", l."title", l."shortDesc", l."description",
          l."price", l."priceType", l."year", l."city", l."province",
          l."workingHours", l."condition", l."featured", l."verified",
          l."viewCount", l."publishedAt", l."brandId", l."categoryId",
          ROW_NUMBER() OVER (
            ORDER BY l."publishedAt" DESC NULLS LAST, l."createdAt" DESC
          ) AS "position"
        FROM "Listing" l
        WHERE l."status" = 'PUBLISHED'
          AND l."showInLatest" = TRUE
          AND l."listingType" IN (${listingTypes})
        ORDER BY l."publishedAt" DESC NULLS LAST, l."createdAt" DESC
        LIMIT 10
      ),
      hero AS (
        SELECT
          l."id", l."slug", l."title", l."shortDesc", l."description",
          l."price", l."priceType", l."year", l."city", l."province",
          l."workingHours", l."condition", l."featured", l."verified",
          l."viewCount", l."publishedAt", l."brandId", l."categoryId"
        FROM "Listing" l
        WHERE ${heroIdsFilter}
          AND l."status" = 'PUBLISHED'
          AND l."listingType" IN (${listingTypes})
      ),
      stats AS (
        SELECT l."featured", COUNT(*)::bigint AS "count"
        FROM "Listing" l
        WHERE l."status" = 'PUBLISHED'
          AND l."listingType" IN (${listingTypes})
        GROUP BY l."featured"
      ),
      selected AS (
        SELECT 'featured'::text AS "section", f."position", f."id", f."slug", f."title",
          f."shortDesc", f."description", f."price", f."priceType", f."year", f."city",
          f."province", f."workingHours", f."condition", f."featured", f."verified",
          f."viewCount", f."publishedAt", f."brandId", f."categoryId",
          NULL::boolean AS "statFeatured", NULL::bigint AS "statCount"
        FROM featured f
        UNION ALL
        SELECT 'verified-strict'::text, v."position", v."id", v."slug", v."title",
          v."shortDesc", v."description", v."price", v."priceType", v."year", v."city",
          v."province", v."workingHours", v."condition", v."featured", v."verified",
          v."viewCount", v."publishedAt", v."brandId", v."categoryId",
          NULL::boolean, NULL::bigint
        FROM verified_strict v
        UNION ALL
        SELECT 'verified-inclusive'::text, v."position", v."id", v."slug", v."title",
          v."shortDesc", v."description", v."price", v."priceType", v."year", v."city",
          v."province", v."workingHours", v."condition", v."featured", v."verified",
          v."viewCount", v."publishedAt", v."brandId", v."categoryId",
          NULL::boolean, NULL::bigint
        FROM verified_inclusive v
        UNION ALL
        SELECT 'latest'::text, l."position", l."id", l."slug", l."title",
          l."shortDesc", l."description", l."price", l."priceType", l."year", l."city",
          l."province", l."workingHours", l."condition", l."featured", l."verified",
          l."viewCount", l."publishedAt", l."brandId", l."categoryId",
          NULL::boolean, NULL::bigint
        FROM latest l
        UNION ALL
        SELECT 'hero'::text, NULL::bigint, h."id", h."slug", h."title",
          h."shortDesc", h."description", h."price", h."priceType", h."year", h."city",
          h."province", h."workingHours", h."condition", h."featured", h."verified",
          h."viewCount", h."publishedAt", h."brandId", h."categoryId",
          NULL::boolean, NULL::bigint
        FROM hero h
        UNION ALL
        SELECT 'stats'::text, NULL::bigint, NULL::text, NULL::text, NULL::text,
          NULL::text, NULL::text, NULL::bigint, NULL::text, NULL::integer, NULL::text,
          NULL::text, NULL::integer, NULL::text, NULL::boolean, NULL::boolean,
          NULL::integer, NULL::timestamp, NULL::text, NULL::text,
          s."featured", s."count"
        FROM stats s
      )
      SELECT
        s."section" AS "section",
        s."position" AS "position",
        s."id" AS "id",
        s."slug" AS "slug",
        s."title" AS "title",
        s."shortDesc" AS "shortDesc",
        s."description" AS "description",
        s."price" AS "price",
        s."priceType" AS "priceType",
        s."year" AS "year",
        s."city" AS "city",
        s."province" AS "province",
        s."workingHours" AS "workingHours",
        s."condition" AS "condition",
        s."featured" AS "featured",
        s."verified" AS "verified",
        s."viewCount" AS "viewCount",
        s."publishedAt" AS "publishedAt",
        b."name" AS "brandName",
        (b."id" IS NOT NULL) AS "brandExists",
        c."icon" AS "categoryIcon",
        (c."id" IS NOT NULL) AS "categoryExists",
        image."url" AS "imageUrl",
        s."statFeatured" AS "statFeatured",
        s."statCount" AS "statCount"
      FROM selected s
      LEFT JOIN "Brand" b ON b."id" = s."brandId"
      LEFT JOIN "Category" c ON c."id" = s."categoryId"
      LEFT JOIN LATERAL (
        SELECT li."url"
        FROM "ListingImage" li
        WHERE li."listingId" = s."id"
        ORDER BY li."isPrimary" DESC, li."sortOrder" ASC
        LIMIT 1
      ) image ON s."id" IS NOT NULL
      ORDER BY s."section" ASC, s."position" ASC NULLS LAST
    `)
  );

  const toListingRow = (row: HomepageListingBundleSqlRow): HomeListingRow => ({
    id: row.id!,
    slug: row.slug!,
    title: row.title!,
    shortDesc: row.shortDesc,
    description: row.description,
    brand: row.brandExists ? { name: row.brandName! } : null,
    price: row.price,
    priceType: row.priceType ?? "NEGOTIABLE",
    images: row.imageUrl ? [{ url: row.imageUrl }] : [],
    category: row.categoryExists ? { icon: row.categoryIcon } : null,
    year: row.year,
    city: row.city,
    province: row.province,
    workingHours: row.workingHours,
    condition: row.condition,
    featured: row.featured ?? false,
    verified: row.verified ?? false,
    viewCount: row.viewCount ?? 0,
    publishedAt: row.publishedAt,
  });

  const bySection = (section: HomepageListingBundleSqlRow["section"]) =>
    rows.filter((row) => row.section === section);

  return {
    featuredRows: bySection("featured").map(toListingRow),
    verifiedStrictRows: bySection("verified-strict").map(toListingRow),
    verifiedInclusiveRows: bySection("verified-inclusive").map(toListingRow),
    latestRows: bySection("latest").map(toListingRow),
    heroCardListingRows: bySection("hero").map(toListingRow),
    listingStatsRows: bySection("stats").map((row) => ({
      featured: row.statFeatured ?? false,
      _count: { _all: Number(row.statCount ?? 0n) },
    })),
  };
}
