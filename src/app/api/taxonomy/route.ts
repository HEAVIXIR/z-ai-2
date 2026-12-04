import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* ============================================================
   GET /api/taxonomy — unified public Taxonomy V1.2 endpoint.

   Returns the full taxonomy structure for the frontend:
   {
     catalogRoots:       [{ id, name, slug, icon, children: [...] }]  // layer=CATALOG
     marketplaceRoots:   [...]   // layer=MARKETPLACE
     serviceRoots:       [...]   // layer=SERVICE
     transactionTypes:   [...]   // from TransactionType
     serviceTypes:       [...]   // from ServiceType
     applicationIndustries: [...] // 16 industries
   }

   Public endpoint; scoped requests return only the data required by each consumer.
   Roots include their direct children (level 1) for navigation dropdowns.

   V1.2: For the `machinery` CATALOG root ONLY, each L1 child also carries
   its own `children` array (the L2 families — e.g. بیل مکانیکی, لودر, بولدوزر
   under راهسازی). Other roots remain flat (1 level deep) to keep the
   response small. Required by the public mega-menu per HEAVIX-REQUIREMENTS §1.
   ============================================================ */

async function buildPayload() {
  const [
    categories,
    transactionTypes,
    serviceTypes,
    applicationIndustries,
  ] = await Promise.all([
    db.category.findMany({
      where: { active: true, level: { lte: 2 } },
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
    db.transactionType.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { nameFa: "asc" }],
      select: {
        id: true,
        key: true,
        nameFa: true,
        nameEn: true,
        description: true,
        icon: true,
        sortOrder: true,
      },
    }),
    db.serviceType.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { nameFa: "asc" }],
      select: {
        id: true,
        key: true,
        nameFa: true,
        nameEn: true,
        description: true,
        icon: true,
        sortOrder: true,
      },
    }),
    db.applicationIndustry.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { nameFa: "asc" }],
      select: {
        id: true,
        key: true,
        nameFa: true,
        nameEn: true,
        icon: true,
        sortOrder: true,
      },
    }),
  ]);

  // Build children map. Fetching levels 0,1,2 lets us attach L2 grandchildren
  // to the machinery root's L1 children in the response (see byLayer below).
  // Other roots stay flat (1 level deep) to keep the payload small.
  type CatNode = {
    id: string;
    name: string;
    nameEn: string | null;
    slug: string;
    icon: string | null;
    imageUrl: string | null;
    layer: string;
    level: number;
    sortOrder: number;
    children: CatNode[];
  };

  const nodes = new Map<string, CatNode>();
  categories.forEach((c) =>
    nodes.set(c.id, {
      id: c.id,
      name: c.name,
      nameEn: c.nameEn,
      slug: c.slug,
      icon: c.icon,
      imageUrl: c.imageUrl,
      layer: c.layer,
      level: c.level,
      sortOrder: c.sortOrder,
      children: [],
    }),
  );

  const roots: CatNode[] = [];
  categories.forEach((c) => {
    const node = nodes.get(c.id)!;
    if (c.parentId && nodes.has(c.parentId)) {
      // Push the full node (which carries its own children) so we can later
      // surface L2 grandchildren for the machinery root.
      nodes.get(c.parentId)!.children.push(node);
    } else if (c.level === 0) {
      roots.push(node);
    }
  });

  // Build a flat child payload. When `withGrandchildren` is true, the L2
  // grandchildren are attached under each child (used for machinery only).
  const toChild = (n: CatNode, withGrandchildren: boolean) => {
    const base: {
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
    } = {
      id: n.id,
      name: n.name,
      nameEn: n.nameEn,
      slug: n.slug,
      icon: n.icon,
    };
    if (withGrandchildren && n.children.length > 0) {
      base.children = n.children.map((gc) => ({
        id: gc.id,
        name: gc.name,
        nameEn: gc.nameEn,
        slug: gc.slug,
        icon: gc.icon,
      }));
    }
    return base;
  };

  const byLayer = (layer: string) =>
    roots
      .filter((r) => r.layer === layer)
      .map((r) => {
        // V1.2: only the machinery root exposes L2 grandchildren.
        const isMachinery = r.slug === "machinery";
        return {
          id: r.id,
          name: r.name,
          nameEn: r.nameEn,
          slug: r.slug,
          icon: r.icon,
          imageUrl: r.imageUrl,
          sortOrder: r.sortOrder,
          children: r.children.map((ch) => toChild(ch, isMachinery)),
        };
      });

  return {
    catalogRoots: byLayer("CATALOG"),
    marketplaceRoots: byLayer("MARKETPLACE"),
    serviceRoots: byLayer("SERVICE"),
    transactionTypes: transactionTypes.map((t) => ({
      id: t.id,
      key: t.key,
      nameFa: t.nameFa,
      nameEn: t.nameEn,
      description: t.description,
      icon: t.icon,
      sortOrder: t.sortOrder,
    })),
    serviceTypes: serviceTypes.map((t) => ({
      id: t.id,
      key: t.key,
      nameFa: t.nameFa,
      nameEn: t.nameEn,
      description: t.description,
      icon: t.icon,
      sortOrder: t.sortOrder,
    })),
    applicationIndustries: applicationIndustries.map((i) => ({
      id: i.id,
      key: i.key,
      nameFa: i.nameFa,
      nameEn: i.nameEn,
      icon: i.icon,
      sortOrder: i.sortOrder,
    })),
    // Convenience: FALLBACK layer (categories that don't fit a specific layer)
    fallbackRoots: byLayer("FALLBACK"),
  };
}

export async function GET(req: Request) {
  try {
    // The global header only renders catalog navigation. Keep this request
    // to one narrowly-scoped category query instead of loading unrelated
    // transaction, service and application-industry tables on every page.
    if (new URL(req.url).searchParams.get("scope") === "header") {
      const categories = await db.category.findMany({
        where: { active: true, layer: "CATALOG", level: { lte: 2 } },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true, name: true, nameEn: true, slug: true, icon: true,
          imageUrl: true, layer: true, level: true, parentId: true, sortOrder: true,
        },
      });

      type HeaderTaxNode = {
        id: string; name: string; nameEn: string | null; slug: string;
        icon: string | null; imageUrl: string | null; layer: string;
        level: number; parentId: string | null; sortOrder: number;
        children: HeaderTaxNode[];
      };
      const nodes = new Map<string, HeaderTaxNode>();
      for (const category of categories) {
        nodes.set(category.id, { ...category, children: [] });
      }
      const roots: HeaderTaxNode[] = [];
      for (const category of categories) {
        const node = nodes.get(category.id)!;
        if (category.parentId && nodes.has(category.parentId)) {
          nodes.get(category.parentId)!.children.push(node);
        } else if (category.level === 0) {
          roots.push(node);
        }
      }

      const catalogRoots = roots.filter((root) => root.layer === "CATALOG").map((root) => ({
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
            ? { children: child.children.map((grandchild) => ({
                id: grandchild.id,
                name: grandchild.name,
                nameEn: grandchild.nameEn,
                slug: grandchild.slug,
                icon: grandchild.icon,
              })) }
            : {}),
        })),
      }));

      return NextResponse.json(
        { catalogRoots },
        { headers: { "Cache-Control": "no-store, max-age=0" } },
      );
    }

    // Listing categories/services are isolated from transaction types. The
    // wizard requests /api/transaction-types concurrently, so a slow category
    // query cannot delay the first-step transaction choices.
    if (new URL(req.url).searchParams.get("scope") === "listing") {
      const [categories, serviceTypes] = await Promise.all([
        db.category.findMany({
          where: { active: true, level: { lte: 2 }, layer: { in: ["CATALOG", "SERVICE"] } },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: {
            id: true, name: true, nameEn: true, slug: true, icon: true,
            imageUrl: true, layer: true, level: true, parentId: true, sortOrder: true,
          },
        }),
        db.serviceType.findMany({
          where: { active: true },
          orderBy: [{ sortOrder: "asc" }, { nameFa: "asc" }],
          select: { id: true, key: true, nameFa: true, nameEn: true },
        }),
      ]);

      type ListingTaxNode = {
        id: string; name: string; nameEn: string | null; slug: string;
        icon: string | null; imageUrl: string | null; layer: string;
        level: number; sortOrder: number; children: ListingTaxNode[];
      };
      const nodes = new Map<string, ListingTaxNode>();
      for (const category of categories) nodes.set(category.id, { ...category, children: [] });
      const roots: ListingTaxNode[] = [];
      for (const category of categories) {
        const node = nodes.get(category.id)!;
        if (category.parentId && nodes.has(category.parentId)) {
          nodes.get(category.parentId)!.children.push(node);
        } else if (category.level === 0) {
          roots.push(node);
        }
      }
      const toChild = (node: ListingTaxNode, withGrandchildren: boolean) => ({
        id: node.id, name: node.name, nameEn: node.nameEn, slug: node.slug, icon: node.icon,
        ...(withGrandchildren && node.children.length > 0
          ? { children: node.children.map((child) => ({
              id: child.id, name: child.name, nameEn: child.nameEn,
              slug: child.slug, icon: child.icon,
            })) }
          : {}),
      });
      const byLayer = (layer: string) => roots.filter((root) => root.layer === layer).map((root) => ({
        id: root.id, name: root.name, nameEn: root.nameEn, slug: root.slug,
        icon: root.icon, imageUrl: root.imageUrl,
        children: root.children.map((child) => toChild(child, root.slug === "machinery")),
      }));

      return NextResponse.json({
        catalogRoots: byLayer("CATALOG"),
        serviceRoots: byLayer("SERVICE"),
        serviceTypes,
      }, { headers: { "Cache-Control": "no-store, max-age=0" } });
    }

    // Do not keep process-local taxonomy snapshots: mutations can land on a
    // different Worker isolate, leaving listing forms with stale categories
    // and transaction options for up to five minutes.
    const data = await buildPayload();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}
