import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-cache-tags";

/**
 * Stable metadata used by the public listings explorer.
 *
 * The listing rows and selected province/industry remain request-specific.
 * Brands, catalog categories, Iran's province index, and industry labels are
 * shared across visitors and can safely use the existing five-minute cache
 * contract. Brand/category mutations invalidate the corresponding tags.
 */
export const getListingPageFilterData = unstable_cache(
  async () => {
    const [allActiveCategories, iran, allIndustries] = await Promise.all([
      db.category.findMany({
        where: { active: true, layer: "CATALOG" },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          nameEn: true,
          slug: true,
          parentId: true,
          icon: true,
          imageUrl: true,
          level: true,
          layer: true,
          sortOrder: true,
        },
      }),
      db.country.findFirst({
        where: { OR: [{ code: "IR" }, { name: "ایران" }] },
        include: {
          provinces: {
            orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
            select: { id: true, name: true },
          },
        },
      }),
      db.applicationIndustry.findMany({
        where: { active: true },
        orderBy: [{ sortOrder: "asc" }, { nameFa: "asc" }],
        select: { id: true, key: true, nameFa: true },
      }),
    ]);

    return { allActiveCategories, iran, allIndustries };
  },
  ["listing-page-filter-data-v2"],
  {
    revalidate: 300,
    tags: [HOMEPAGE_CACHE_TAGS.categories],
  },
);
