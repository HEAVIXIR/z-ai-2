import { randomUUID } from "node:crypto";
import { logSafeAdminError } from "@/lib/safe-admin-error-diagnostics";
import { HOMEPAGE_CACHE_TAGS } from '@/lib/homepage-cache-tags';
import { revalidateTag } from 'next/cache';
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminPermission } from "@/lib/auth-helpers/require-admin";
import { uniqueSlug } from "@/lib/api-helpers";
import { normalizeAliasValue } from "@/lib/brand-alias";
import { checkCsrf } from "@/lib/csrf";
import { readBoundedJson } from "@/lib/read-bounded-json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Params {
  params: Promise<{ id: string }>;
}

/* GET /api/taxonomy/brands/[id] — full detail. */
export async function GET(_req: Request, { params }: Params) {
  const __auth = await requireAdminPermission("taxonomy.read");
  if (__auth.error) return __auth.error;

  try {
    const { id } = await params;
    const brand = await db.brand.findUnique({
      where: { id },
      include: {
        categories: { include: { category: true } },
        domains: true,
        media: { orderBy: { sortOrder: "asc" } },
        seo: true,
        display: true,
        models: { orderBy: { sortOrder: "asc" } },
        aliases: { orderBy: { confidence: "desc" } },
        industries: true,
        brandFamily: { select: { id: true, name: true, slug: true } },
        parentBrand: { select: { id: true, name: true, nameEn: true, slug: true } },
        childBrands: {
          select: { id: true, name: true, nameEn: true, slug: true, status: true },
        },
        _count: { select: { listings: true } },
      },
    });
    if (!brand) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Resolve industry names via separate Industry query
    // (BrandIndustry.industry is a String = Industry.key, not a relation)
    const industryKeys = brand.industries.map((bi) => bi.industry);
    const industryRecords = industryKeys.length
      ? await db.industry.findMany({ where: { key: { in: industryKeys } } })
      : [];
    const industryMap = new Map(industryRecords.map((i) => [i.key, i]));

    return NextResponse.json({
      brand: {
        ...brand,
        listingsCount: brand._count.listings,
        _count: undefined,
        industries: brand.industries.map((bi) => ({
          id: bi.id,
          industry: bi.industry,
          industryRecord: industryMap.get(bi.industry) ?? null,
        })),
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}

/* PATCH /api/taxonomy/brands/[id] */
export async function PATCH(req: Request, { params }: Params) {
  const __auth = await requireAdminPermission("taxonomy.write"); if (__auth.error) return __auth.error;
  if (!checkCsrf(req)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  const requestId = req.headers.get("cf-ray") || randomUUID();
  let brandId = "unknown";
  let stage = "params";
  try {
    const { id } = await params;
    brandId = id;
    stage = "request.parse";
    const parsed = await readBoundedJson<unknown>(req, 128 * 1024);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: parsed.status });
    }
    if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
    const body = parsed.value as Record<string, any>;
    stage = "brand.lookup";
    const existing = await db.brand.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // HARDENING: prevent self-reference and circular parent chains.
    // If parentBrandId is being set, walk the parent chain to ensure:
    //   1. parentBrandId !== id (no self-parenting)
    //   2. the new parent is not a descendant of this brand (no cycles)
    stage = "brand.parent_chain";
    if (body.parentBrandId !== undefined) {
      const newParentId = body.parentBrandId || null;
      if (newParentId) {
        if (newParentId === id) {
          return NextResponse.json(
            { error: "یک برند نمی‌تواند والد خودش باشد." },
            { status: 400 },
          );
        }
        // Walk the parent chain of the proposed parent to detect cycles.
        // Limit to 20 hops to prevent infinite loops on pre-existing bad data.
        let cursor: string | null = newParentId;
        const visited = new Set<string>([id]);
        for (let hop = 0; hop < 20 && cursor; hop++) {
          if (visited.has(cursor)) {
            return NextResponse.json(
              { error: "والد انتخاب‌شده باعث ایجاد چرخه در روابط برند می‌شود." },
              { status: 400 },
            );
          }
          visited.add(cursor);
          const node = await db.brand.findUnique({
            where: { id: cursor },
            select: { parentBrandId: true },
          });
          if (!node) break;
          cursor = node.parentBrandId;
        }
      }
    }

    const data: any = {};
    const allowed = [
      "name", "nameEn", "shortName", "logoUrl", "website", "country",
      "description", "featured", "active", "status", "sortOrder",
      // HBR-1.0 fields
      "type", "verification", "parentBrandId", "brandFamilyId",
      "manufacturer",
    ];
    for (const k of allowed) {
      if (k in body) {
        if (k === "featured" || k === "active") data[k] = Boolean(body[k]);
        else if (k === "sortOrder") data[k] = Number(body[k]) || 0;
        else data[k] = body[k] === undefined ? null : body[k];
      }
    }
    // foundedYear (Int?) handled separately
    if ("foundedYear" in body) {
      const v = body.foundedYear;
      data.foundedYear =
        v === undefined || v === null || v === "" ? null : Number(v);
    }
    stage = "brand.slug";
    if (body.slug && body.slug !== existing.slug) {
      data.slug = await uniqueSlug(db.brand, body.slug);
    } else if (body.name && body.name !== existing.name && !body.slug) {
      data.slug = await uniqueSlug(db.brand, body.name);
    }

    stage = "brand.update";
    const brand = await db.brand.update({ where: { id }, data });

    // FIX-SERVICES-KNOWLEDGE-CATS-BRANDS (Part 6): persist BrandDisplay
    // (showOnHomepage, showInFooter, accentColor, displayOrder) when the
    // admin submits the Display tab. Previously the DisplayTab only sent
    // `{ name }` and these fields were silently dropped.
    stage = "brand.display";
    if (body.display && typeof body.display === "object") {
      const d = body.display as {
        showOnHomepage?: boolean;
        showInFooter?: boolean;
        accentColor?: string | null;
        displayOrder?: number;
      };
      await db.brandDisplay.upsert({
          where: { brandId: id },
          create: {
            brandId: id,
            showOnHomepage: d.showOnHomepage !== false,
            showInFooter: !!d.showInFooter,
            accentColor: typeof d.accentColor === "string" ? d.accentColor : null,
            displayOrder: Number(d.displayOrder) || 0,
          },
          update: {
            showOnHomepage: d.showOnHomepage !== false,
            showInFooter: !!d.showInFooter,
            accentColor:
              typeof d.accentColor === "string" || d.accentColor === null
                ? d.accentColor
                : undefined,
            displayOrder:
              typeof d.displayOrder === "number"
                ? d.displayOrder
                : undefined,
          },
        });
    }

    // SEO — persist the editor payload into the canonical BrandSEO relation.
    stage = "brand.seo";
    if (body.seo && typeof body.seo === "object") {
      const seo = body.seo as {
        metaTitle?: string | null;
        metaDescription?: string | null;
        keywords?: string | null;
        ogImage?: string | null;
      };
      const seoData = {
        metaTitle: seo.metaTitle?.trim() || null,
        metaDescription: seo.metaDescription?.trim() || null,
        keywords: seo.keywords?.trim() || null,
        ogImage: seo.ogImage?.trim() || null,
      };
      await db.brandSEO.upsert({
        where: { brandId: id },
        create: { brandId: id, ...seoData },
        update: seoData,
      });
    }

    // Domain links — replace strategy
    stage = "brand.domains";
    if (Array.isArray(body.domains)) {
      await db.brandDomain.deleteMany({ where: { brandId: id } });
      if (body.domains.length > 0) {
        for (const d of body.domains) {
          if (!d || typeof d !== "string") continue;
          try {
            await db.brandDomain.create({
              data: { brandId: id, domain: d },
            });
          } catch (error: any) {
            if (error?.code !== "P2002") throw error;
          }
        }
      }
    }

    // Aliases — replace strategy:
    //  - delete existing aliases not in payload
    //  - upsert those in payload
    stage = "brand.aliases";
    if (Array.isArray(body.aliases)) {
      const incomingKeys = new Set<string>();
      for (const a of body.aliases) {
        if (!a || !a.value) continue;
        const normalizedValue = normalizeAliasValue(String(a.value));
        if (!normalizedValue) continue;
        incomingKeys.add(normalizedValue);
        try {
          await db.brandAlias.upsert({
            where: {
              brandId_normalizedValue: {
                brandId: id,
                normalizedValue,
              },
            },
            update: {
              value: String(a.value),
              language: a.language ?? "fa",
              type: a.type ?? "COMMON",
              confidence: Number(a.confidence) || 80,
            },
            create: {
              brandId: id,
              value: String(a.value),
              normalizedValue,
              language: a.language ?? "fa",
              type: a.type ?? "COMMON",
              confidence: Number(a.confidence) || 80,
            },
          });
        } catch (error: any) {
          if (error?.code !== "P2002") throw error;
        }
      }
      // Delete aliases whose normalized value isn't in payload
      const allAliases = await db.brandAlias.findMany({
        where: { brandId: id },
        select: { id: true, normalizedValue: true },
      });
      const toDelete = allAliases
        .filter((a) => !incomingKeys.has(a.normalizedValue))
        .map((a) => a.id);
      if (toDelete.length) {
        await db.brandAlias.deleteMany({ where: { id: { in: toDelete } } });
      }
    }

    // Industries — replace strategy:
    //  - delete existing industry links not in payload
    //  - create those in payload
    stage = "brand.industries";
    if (Array.isArray(body.industries)) {
      const incomingKeys = (body.industries as any[])
        .filter((k) => typeof k === "string" && k)
        .map((k) => String(k));
      const incomingSet = new Set(incomingKeys);
      const allLinks = await db.brandIndustry.findMany({
        where: { brandId: id },
        select: { id: true, industry: true },
      });
      const toDelete = allLinks
        .filter((l) => !incomingSet.has(l.industry))
        .map((l) => l.id);
      if (toDelete.length) {
        await db.brandIndustry.deleteMany({ where: { id: { in: toDelete } } });
      }
      for (const key of incomingKeys) {
        try {
          await db.brandIndustry.create({
            data: { brandId: id, industry: key },
          });
        } catch (error: any) {
          if (error?.code !== "P2002") throw error;
        }
      }
    }

    // STEP 15-B.5.4-C.2-P3: Invalidate Homepage cache
    stage = "cache.revalidate";
    try {
      revalidateTag(HOMEPAGE_CACHE_TAGS.brands, "default");
    } catch (error) {
      logSafeAdminError({
        event: "brand.patch.cache_revalidation_failed",
        requestId,
        resourceId: brandId,
        stage,
        error,
      });
    }

    return NextResponse.json({ ok: true, brand });
  } catch (error: unknown) {
    logSafeAdminError({
      event: "brand.patch.failed",
      requestId,
      resourceId: brandId,
      stage,
      error,
    });
    return NextResponse.json(
      { error: "خطای داخلی در ذخیره برند.", requestId },
      { status: 500 },
    );
  }
}

/* DELETE /api/taxonomy/brands/[id] */
export async function DELETE(req: Request, { params }: Params) {
  const __auth = await requireAdminPermission("taxonomy.write"); if (__auth.error) return __auth.error;
  if (!checkCsrf(req)) return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  try {
    const { id } = await params;
    await db.brand.delete({ where: { id } });
    // STEP 15-B.5.4-C.2-P3: Invalidate Homepage cache
    try { revalidateTag(HOMEPAGE_CACHE_TAGS.brands, 'default'); } catch (e) { console.error('[brands/id] revalidateTag failed:', e); }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? "Server error" },
      { status: 500 },
    );
  }
}
