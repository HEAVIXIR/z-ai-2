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


export type ListingCategoryPathNode = ListingTaxonomyChild & {
  children: ListingTaxonomyChild[];
};

/**
 * Resolve a category path submitted through the native Step 2 form fallback.
 * Every id is revalidated against active categories, the expected layer and
 * the parent chain before it can preselect a category or unlock Step 3.
 */
export function resolveListingCategoryPath(
  taxonomy: ListingTaxonomyPayload,
  ids: string[],
  expectedLayer: "CATALOG" | "SERVICE",
): { path: ListingCategoryPathNode[]; categoryId: string } {
  const normalized = ids.map((id) => id.trim()).filter(Boolean);
  if (
    normalized.length === 0
    || normalized.length > 6
    || new Set(normalized).size !== normalized.length
  ) {
    return { path: [], categoryId: "" };
  }

  // The cached tree already contains only active categories from the selected
  // layer. Traversing nested children validates the parent chain without a
  // second database query during native Step 2 navigation.
  let candidates: Array<ListingTaxonomyRoot | ListingTaxonomyChild> =
    expectedLayer === "SERVICE" ? taxonomy.serviceRoots : taxonomy.catalogRoots;
  const path: ListingCategoryPathNode[] = [];

  for (const id of normalized) {
    const node = candidates.find((candidate) => candidate.id === id);
    if (!node) return { path: [], categoryId: "" };

    const children = node.children ?? [];
    path.push({
      id: node.id,
      name: node.name,
      nameEn: node.nameEn,
      slug: node.slug,
      icon: node.icon,
      children,
    });
    candidates = children;
  }

  const last = path[path.length - 1];
  if (!last) return { path: [], categoryId: "" };
  return { path, categoryId: last.children.length === 0 ? last.id : "" };
}


export type HeaderCatalogChild = {
  id: string;
  name: string;
  nameEn: string | null;
  slug: string;
  icon: string | null;
  children?: Array<{ id: string; name: string; nameEn: string | null; slug: string; icon: string | null }>;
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

/** Cached, catalog-only tree for the global header. */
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
