import { db } from "@/lib/db";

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
export async function getListingTaxonomy(): Promise<ListingTaxonomyPayload> {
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
    db.serviceType.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { nameFa: "asc" }],
      select: { id: true, key: true, nameFa: true, nameEn: true },
    }),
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
}
