import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-cache-tags";
import { getActiveServiceTypes, SERVICE_TYPES_CACHE_TAG } from "@/lib/service-type-cache";

export type ListingTaxonomyChild = {
  id: string;
  name: string;
  nameEn: string | null;
  slug: string;
  icon: string | null;
  children?: Array<{
    id: string;
    name: string;
    nameEn: string | null;
    slug: string;
    icon: string | null;
  }>;
};

export type ListingTaxonomyRoot = {
  id: string;
  name: string;
  nameEn: string | null;
  slug: string;
  icon: string | null;
  imageUrl: string | null;
  children: ListingTaxonomyChild[];
};

export type ListingServiceType = {
  id: string;
  key: string;
  nameFa: string;
  nameEn: string | null;
};

export type ListingTaxonomyPayload = {
  catalogRoots: ListingTaxonomyRoot[];
  serviceRoots: ListingTaxonomyRoot[];
  serviceTypes: ListingServiceType[];
};

/**
 * Shared server-side listing taxonomy loader.
 *
 * Used by the public API and by the Step 2 server render so category selection
 * does not depend on a post-hydration browser request.
 */
const readListingTaxonomy = unstable_cache(
  async (): Promise<ListingTaxonomyPayload> => {
  const [categories, serviceTypes] = await Promise.all([
    db.category.findMany({
      where: { active: true, level: { lte: 2 }, layer: { in: ["CATALOG", "SERVICE"] } },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        nameEn: true,
        slug: true,
        icon: true,
        imageUrl: true,
        layer: true,
        level: true,
        parentId: true,
        sortOrder: true,
      },
    }),
    getActiveServiceTypes(),
  ]);

  type Node = {
    id: string;
    name: string;
    nameEn: string | null;
    slug: string;
    icon: string | null;
    imageUrl: string | null;
    layer: string;
    level: number;
    sortOrder: number;
    children: Node[];
  };

  const nodes = new Map<string, Node>();
  for (const category of categories) {
    nodes.set(category.id, { ...category, children: [] });
  }

  const roots: Node[] = [];
  for (const category of categories) {
    const node = nodes.get(category.id)!;
    if (category.parentId && nodes.has(category.parentId)) {
      nodes.get(category.parentId)!.children.push(node);
    } else if (category.level === 0) {
      roots.push(node);
    }
  }

  const toChild = (node: Node, withGrandchildren: boolean): ListingTaxonomyChild => ({
    id: node.id,
    name: node.name,
    nameEn: node.nameEn,
    slug: node.slug,
    icon: node.icon,
    ...(withGrandchildren && node.children.length > 0
      ? {
          children: node.children.map((child) => ({
            id: child.id,
            name: child.name,
            nameEn: child.nameEn,
            slug: child.slug,
            icon: child.icon,
          })),
        }
      : {}),
  });

  const byLayer = (layer: string): ListingTaxonomyRoot[] =>
    roots
      .filter((root) => root.layer === layer)
      .map((root) => ({
        id: root.id,
        name: root.name,
        nameEn: root.nameEn,
        slug: root.slug,
        icon: root.icon,
        imageUrl: root.imageUrl,
        children: root.children.map((child) => toChild(child, root.slug === "machinery")),
      }));

  return {
    catalogRoots: byLayer("CATALOG"),
    serviceRoots: byLayer("SERVICE"),
    serviceTypes,
  };
  },
  ["listing-taxonomy-v1"],
  {
    revalidate: 300,
    tags: [HOMEPAGE_CACHE_TAGS.categories, SERVICE_TYPES_CACHE_TAG],
  },
);

export async function getListingTaxonomy(): Promise<ListingTaxonomyPayload> {
  return readListingTaxonomy();
}

export type HeaderCatalogChild = {
  id: string;
  name: string;
  nameEn: string | null;
  slug: string;
  icon: string | null;
  children?: Array<{
    id: string;
    name: string;
    nameEn: string | null;
    slug: string;
    icon: string | null;
  }>;
};

export type HeaderCatalogRoot = {
  id: string;
  name: string;
  nameEn: string | null;
  slug: string;
  icon: string | null;
  imageUrl: string | null;
  sortOrder: number;
  children: HeaderCatalogChild[];
};

/**
 * The global header needs only the catalog tree. Keep its narrow query and
 * tree-building work in the shared tagged cache so every page does not repeat
 * the category query and Map construction on each Worker request.
 */
const readHeaderCatalogRoots = unstable_cache(
  async (): Promise<HeaderCatalogRoot[]> => {
    const categories = await db.category.findMany({
      where: { active: true, layer: "CATALOG", level: { lte: 2 } },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        nameEn: true,
        slug: true,
        icon: true,
        imageUrl: true,
        layer: true,
        level: true,
        parentId: true,
        sortOrder: true,
      },
    });

    type HeaderNode = (typeof categories)[number] & { children: HeaderNode[] };
    const nodes = new Map<string, HeaderNode>();
    for (const category of categories) {
      nodes.set(category.id, { ...category, children: [] });
    }

    const roots: HeaderNode[] = [];
    for (const category of categories) {
      const node = nodes.get(category.id)!;
      if (category.parentId && nodes.has(category.parentId)) {
        nodes.get(category.parentId)!.children.push(node);
      } else if (category.level === 0) {
        roots.push(node);
      }
    }

    return roots.map((root) => ({
      id: root.id,
      name: root.name,
      nameEn: root.nameEn,
      slug: root.slug,
      icon: root.icon,
      imageUrl: root.imageUrl,
      sortOrder: root.sortOrder,
      children: root.children.map((child) => ({
        id: child.id,
        name: child.name,
        nameEn: child.nameEn,
        slug: child.slug,
        icon: child.icon,
        ...(root.slug === "machinery" && child.children.length > 0
          ? {
              children: child.children.map((grandchild) => ({
                id: grandchild.id,
                name: grandchild.name,
                nameEn: grandchild.nameEn,
                slug: grandchild.slug,
                icon: grandchild.icon,
              })),
            }
          : {}),
      })),
    }));
  },
  ["header-catalog-taxonomy-v1"],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.categories] },
);

export async function getHeaderCatalogRoots(): Promise<HeaderCatalogRoot[]> {
  return readHeaderCatalogRoots();
}


export type ListingCategoryPathNode = ListingTaxonomyChild & {
  children: ListingTaxonomyChild[];
};

/**
 * Resolve a category path submitted through the native Step 2 form fallback.
 * Every id is revalidated against active categories, the expected layer and
 * the parent chain before it can preselect a category or unlock Step 3.
 */
export async function getListingCategoryPath(
  ids: string[],
  expectedLayer: "CATALOG" | "SERVICE",
): Promise<{ path: ListingCategoryPathNode[]; categoryId: string }> {
  const normalized = ids.map((id) => id.trim()).filter(Boolean);
  if (
    normalized.length === 0 ||
    normalized.length > 6 ||
    new Set(normalized).size !== normalized.length
  ) {
    return { path: [], categoryId: "" };
  }

  const rows = await db.category.findMany({
    where: {
      id: { in: normalized },
      active: true,
      layer: expectedLayer,
    },
    select: {
      id: true,
      name: true,
      nameEn: true,
      slug: true,
      icon: true,
      level: true,
      parentId: true,
      children: {
        where: { active: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { id: true, name: true, nameEn: true, slug: true, icon: true },
      },
    },
  });

  const byId = new Map(rows.map((row) => [row.id, row]));
  const path: ListingCategoryPathNode[] = [];
  let parentId: string | null = null;

  for (let index = 0; index < normalized.length; index += 1) {
    const row = byId.get(normalized[index]);
    if (!row || row.parentId !== parentId || row.level !== index) {
      return { path: [], categoryId: "" };
    }
    const children = row.children.map((child) => ({
      id: child.id,
      name: child.name,
      nameEn: child.nameEn,
      slug: child.slug,
      icon: child.icon,
    }));
    path.push({
      id: row.id,
      name: row.name,
      nameEn: row.nameEn,
      slug: row.slug,
      icon: row.icon,
      children,
    });
    parentId = row.id;
  }

  const last = path[path.length - 1];
  if (!last) return { path: [], categoryId: "" };
  return { path, categoryId: last.children.length === 0 ? last.id : "" };
}
