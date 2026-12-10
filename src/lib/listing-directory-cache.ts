import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";

export const getCachedListingDirectoryBrands = unstable_cache(
  async () => db.brand.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  }),
  ["listing-directory-brands-v1"],
  { revalidate: 300, tags: ["listing-directory", "brands"] },
);

export const getCachedListingDirectoryCategories = unstable_cache(
  async () => db.category.findMany({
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
  ["listing-directory-catalog-categories-v1"],
  { revalidate: 300, tags: ["listing-directory", "taxonomy"] },
);

export const getCachedListingDirectoryIran = unstable_cache(
  async () => db.country.findFirst({
    where: { OR: [{ code: "IR" }, { name: "ایران" }] },
    include: {
      provinces: {
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { id: true, name: true },
      },
    },
  }),
  ["listing-directory-iran-provinces-v1"],
  { revalidate: 300, tags: ["listing-directory", "locations"] },
);

export const getCachedListingDirectoryIndustries = unstable_cache(
  async () => db.applicationIndustry.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { nameFa: "asc" }],
    select: { id: true, key: true, nameFa: true },
  }),
  ["listing-directory-industries-v1"],
  { revalidate: 300, tags: ["listing-directory", "taxonomy"] },
);

export const getCachedListingIndustryCategoryRows = unstable_cache(
  async (industry: string) => db.categoryApplicationIndustry.findMany({
    where: {
      applicationIndustry: { is: { OR: [{ id: industry }, { key: industry }] } },
      category: { is: { active: true, layer: "CATALOG" } },
    },
    select: { categoryId: true },
  }),
  ["listing-directory-industry-category-rows-v1"],
  { revalidate: 300, tags: ["listing-directory", "taxonomy"] },
);

export const getCachedListingProvince = unstable_cache(
  async (provinceId: string) => db.province.findUnique({
    where: { id: provinceId },
    include: {
      cities: {
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { id: true, name: true },
      },
    },
  }),
  ["listing-directory-province-cities-v1"],
  { revalidate: 300, tags: ["listing-directory", "locations"] },
);

export type CachedFilterableAttribute = {
  id: string;
  key: string | null;
  name: string;
  nameEn: string | null;
  labelFa: string | null;
  type: string;
  unit: string | null;
  options: { id: string; value: string; label: string | null }[];
};

export const getCachedListingFilterableAttributes = unstable_cache(
  async (categoryId: string): Promise<CachedFilterableAttribute[]> => {
    const links = await db.categoryAttribute.findMany({
      where: {
        categoryId,
        OR: [{ filterable: true }, { attribute: { filterable: true } }],
      },
      orderBy: [
        { displayOrder: "asc" },
        { attribute: { sortOrder: "asc" } },
        { attribute: { name: "asc" } },
      ],
      include: {
        attribute: {
          include: {
            options: {
              orderBy: [{ sortOrder: "asc" }, { value: "asc" }],
              select: { id: true, value: true, label: true },
            },
          },
        },
      },
    });
    return links.map((link) => ({
      id: link.attribute.id,
      key: link.attribute.key,
      name: link.attribute.name,
      nameEn: link.attribute.nameEn,
      labelFa: link.attribute.labelFa,
      type: link.attribute.type,
      unit: link.attribute.unit,
      options: link.attribute.options.map((option) => ({
        id: option.id,
        value: option.value,
        label: option.label,
      })),
    }));
  },
  ["listing-directory-filterable-attributes-v1"],
  { revalidate: 300, tags: ["listing-directory", "taxonomy"] },
);

export const getCachedListingAttributeDefinitions = unstable_cache(
  async (keys: string[]) => db.attributeDefinition.findMany({
    where: { OR: [{ key: { in: keys } }, { id: { in: keys } }] },
    select: { id: true, key: true },
  }),
  ["listing-directory-attribute-definitions-v1"],
  { revalidate: 300, tags: ["listing-directory", "taxonomy"] },
);
