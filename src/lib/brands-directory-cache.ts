import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { BRAND_UNAVAILABLE_STATUSES } from "@/lib/brand-labels";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-cache-tags";

export const BRANDS_DIRECTORY_PAGE_SIZE = 48;

export const getCachedBrandDirectoryRows = unstable_cache(
  async (industry: string | null, country: string | null, type: string | null, page: number) => {
    const where: any = {
      active: true,
      status: { notIn: [...BRAND_UNAVAILABLE_STATUSES] },
    };
    if (industry) where.industries = { some: { industry } };
    if (country) where.country = country;
    if (type) where.type = type;

    return db.brand.findMany({
      where,
      skip: (page - 1) * BRANDS_DIRECTORY_PAGE_SIZE,
      take: BRANDS_DIRECTORY_PAGE_SIZE + 1,
      orderBy: [{ featured: "desc" }, { name: "asc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        nameEn: true,
        country: true,
        logoUrl: true,
        type: true,
        status: true,
        verification: true,
        featured: true,
        _count: { select: { listings: { where: { status: "PUBLISHED" } } } },
      },
    });
  },
  ["brands-directory-rows-v1"],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.brands] },
);

export const getCachedBrandDirectoryFilters = unstable_cache(
  async () => {
    const [industries, countries, allTypes] = await Promise.all([
      db.industry.findMany({
        where: { active: true },
        orderBy: [{ sortOrder: "asc" }, { nameFa: "asc" }],
        select: { key: true, nameFa: true },
      }),
      db.brand.findMany({
        where: { country: { not: null } },
        distinct: ["country"],
        select: { country: true },
        orderBy: { country: "asc" },
      }),
      db.brand.findMany({
        where: { type: { not: null } },
        distinct: ["type"],
        select: { type: true },
        orderBy: { type: "asc" },
      }),
    ]);
    return { industries, countries, allTypes };
  },
  ["brands-directory-filter-options-v1"],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.brands, HOMEPAGE_CACHE_TAGS.categories] },
);
