// @ts-nocheck — HEAVIX Legacy: Owner=Migration, Scope=OldAdmin, Ticket=STEP-14.6-LEGACY
import { HOMEPAGE_CACHE_TAGS } from '@/lib/homepage-cache-tags';
import { revalidateTag } from 'next/cache';
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkCsrf } from "@/lib/csrf";
import { getAsset, attachAsset } from "@/lib/media-service";
import { isAuthenticated, getCurrentUserId } from "@/lib/auth";
import { isAdmin as rbacIsAdmin } from "@/lib/authorization";
import { parseBig, parseNumber, slugify } from "@/lib/api-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Args {
  params: Promise<{ id: string }>;
}

/* ============================================================
   /api/listings/[id] — seller-scoped listing endpoint.

   Sellers can GET / PATCH / DELETE their OWN listings only.
   Admins (RBAC ADMIN role) can also operate on any listing.

   STEP 11.33 NEW-C2 FIX: previously `authorize()` used
   `isAuthenticated()` (any logged-in user) as the `isAdmin` flag.
   This meant ANY logged-in BUYER could GET/PATCH/DELETE ANY seller's
   listing. Now we use `isAdmin()` from @/lib/authorization (RBAC-only,
   no legacy fallback) to correctly identify admins.
   ============================================================ */

async function authorize(listingId: string) {
  // STEP 11.33 NEW-C2 FIX: use RBAC isAdmin (UserRole with ADMIN role),
  // NOT isAuthenticated() (which just checks if any session exists).
  const adminFlag = await rbacIsAdmin(getCurrentUserId() ? await getCurrentUserId() : "");
  const userId = await getCurrentUserId();
  if (!adminFlag && !userId) {
    return { ok: false as const, status: 401, error: "Unauthorized" };
  }
  const listing = await db.listing.findUnique({
    where: { id: listingId },
    select: { id: true, sellerId: true, slug: true, title: true },
  });
  if (!listing) {
    return { ok: false as const, status: 404, error: "Not found" };
  }
  if (!adminFlag && listing.sellerId !== userId) {
    return { ok: false as const, status: 403, error: "Forbidden" };
  }
  return { ok: true as const, isAdmin: adminFlag, userId, listing };
}

/* GET /api/listings/[id] — seller's own listing detail. */
export async function GET(_req: Request, { params }: Args) {
  try {
    const { id } = await params;
    const auth = await authorize(id);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    // NOTE: The new P1-5/6 relations (product, transactionType, country,
    // provinceRel, cityRel) are additive. We try the full include first; if
    // the running PrismaClient is stale, we fall back to a query without them.
    const fullInclude = {
      brand: { select: { id: true, name: true, nameEn: true } },
      category: { select: { id: true, name: true, slug: true, parentId: true } },
      model: { select: { id: true, name: true, nameEn: true } },
      product: { select: { id: true, canonicalName: true, slug: true } },
      transactionType: true,
      country: { select: { id: true, name: true, nameEn: true, code: true } },
      provinceRel: { select: { id: true, name: true, nameEn: true, code: true, countryId: true } },
      cityRel: { select: { id: true, name: true, nameEn: true, provinceId: true } },
      images: { orderBy: { sortOrder: "asc" } },
      attributeValues: {
        include: {
          attribute: {
            include: {
              options: { orderBy: [{ sortOrder: "asc" }, { value: "asc" }] },
            },
          },
        },
      },
    };
    const isSchemaCompatibilityError = (error: any) => {
      const message = String(error?.message ?? "");
      return ["P2021", "P2022"].includes(String(error?.code ?? "")) ||
        /Unknown field|Unknown argument|does not exist|column .* not found/i.test(message);
    };
    const legacyInclude = {
      brand: { select: { id: true, name: true } },
      category: { select: { id: true, name: true } },
      model: { select: { id: true, name: true } },
      images: { orderBy: { sortOrder: "asc" } },
      attributeValues: {
        include: { attribute: { select: { id: true, key: true, type: true, unit: true } } },
      },
    };
    const minimalInclude = {
      brand: { select: { id: true, name: true } },
      category: { select: { id: true, name: true } },
      model: { select: { id: true, name: true } },
      images: { orderBy: { sortOrder: "asc" } },
    };
    let l: any = null;
    try {
      l = await db.listing.findUnique({ where: { id }, include: fullInclude });
    } catch (fullErr: any) {
      if (!isSchemaCompatibilityError(fullErr)) throw fullErr;
      try {
        l = await db.listing.findUnique({ where: { id }, include: legacyInclude });
      } catch (legacyErr: any) {
        if (!isSchemaCompatibilityError(legacyErr)) throw legacyErr;
        // Keep core seller data and media available if optional attribute
        // relations are behind the deployed database/client schema.
        l = await db.listing.findUnique({ where: { id }, include: minimalInclude });
      }
    }
    if (!l) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({
      listing: {
        ...l,
        price: l.price ? l.price.toString() : null,
        images: (l.images ?? []).map((i) => ({ ...i })),
        attributeValues: (l.attributeValues ?? []).filter((av) => av.attribute).map((av) => ({
          attributeId: av.attributeId,
          key: av.attribute.key,
          type: av.attribute.type,
          textValue: av.textValue,
          numberValue: av.numberValue,
          booleanValue: av.booleanValue,
          dateValue: av.dateValue ? av.dateValue.toISOString() : null,
          optionId: av.optionId,
          unit: av.unit ?? av.attribute.unit,
        })),
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Server error" }, { status: 500 });
  }
}

/* PATCH /api/listings/[id] — seller updates own listing.
   Supports ?action=extend to renew (publishedAt = now + 30d).
   Sellers cannot set status to PUBLISHED themselves (must be PENDING
   for admin review) — except for already-PUBLISHED listings they can
   save edits to.
*/
export async function PATCH(req: Request, { params }: Args) {
  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }
  try {
    const { id } = await params;
    const auth = await authorize(id);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { isAdmin, listing } = auth;

    const body = await req.json().catch(() => ({}));
    const url = new URL(req.url);
    const action = url.searchParams.get("action") ?? body.action;

    const existing = await db.listing.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const data: any = {};
    const allowedFields = [
      "title", "description", "shortDesc", "priceType", "listingType",
      "condition", "province", "city", "year", "workingHours",
      "sellerPhone", "sellerName", "brandId", "categoryId", "modelId", "modelName",
      // P1-5/6 — canonical Location + Transaction normalization (additive)
      "transactionTypeId", "countryId", "provinceId", "cityId", "productId",
    ];
    for (const f of allowedFields) {
      if (f in body) {
        if (f === "year" || f === "workingHours") {
          data[f] = body[f] === null ? null : parseNumber(body[f]);
        } else {
          data[f] = body[f];
        }
      }
    }
    if ("modelName" in body) {
      if (body.modelName !== null && typeof body.modelName !== "string") {
        return NextResponse.json({ error: "نام مدل باید متن باشد." }, { status: 400 });
      }
      const modelName = typeof body.modelName === "string" ? body.modelName.trim() : "";
      if (modelName.length > 120) {
        return NextResponse.json({ error: "نام مدل نباید بیش از ۱۲۰ نویسه باشد." }, { status: 400 });
      }
      data.modelName = modelName || null;
    }
    if ("price" in body) {
      data.price = parseBig(body.price);
    }

    // Sellers can update status but cannot self-publish a PENDING/DRAFT/REJECTED listing.
    if ("status" in body) {
      const newStatus = String(body.status);
      if (isAdmin) {
        data.status = newStatus;
      } else {
        // Seller constraints:
        // - cannot mark as SOLD unless already PUBLISHED
        // - cannot directly publish from PENDING/REJECTED/DRAFT (must go through review)
        if (newStatus === "PUBLISHED" && existing.status !== "PUBLISHED") {
          // Seller requesting publication — set to PENDING for admin review.
          data.status = "PENDING";
        } else if (newStatus === "PAUSED" || newStatus === "SOLD") {
          data.status = newStatus;
          if (newStatus === "SOLD") data.soldAt = new Date();
        } else if (newStatus === "DRAFT") {
          data.status = "DRAFT";
        }
        // else: ignore forbidden status transitions
      }
    }

    // Only admin can change featured / verified / showInLatest
    if (isAdmin) {
      if ("featured" in body) data.featured = Boolean(body.featured);
      if ("verified" in body) data.verified = Boolean(body.verified);
      if ("showInLatest" in body) data.showInLatest = Boolean(body.showInLatest);
      if ("adminNotes" in body) data.adminNotes = body.adminNotes;
    }

    // Slug re-sync if title changed
    if (body.title && body.title !== existing.title) {
      let slug = slugify(body.title);
      let i = 1;
      while (await db.listing.findFirst({ where: { slug, NOT: { id } } })) {
        slug = `${slugify(body.title)}-${i++}`;
      }
      data.slug = slug;
    }

    // Action: extend (renew)
    if (action === "extend") {
      const now = new Date();
      data.publishedAt = now;
      data.expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      // Seller extend: keep current status (PUBLISHED stays PUBLISHED).
    }

    // Validate every requested image mutation before changing the listing row.
    // This keeps malformed/foreign media requests from producing partial updates.
    if (Array.isArray(body.addImages)) {
      const additions = body.addImages;
      if (additions.length > 10 || additions.filter((image: any) => image?.isPrimary === true).length > 1) {
        return NextResponse.json({ error: "فهرست تصاویر یا تصویر اصلی نامعتبر است." }, { status: 400 });
      }
      const existingCount = await db.listingImage.count({ where: { listingId: id } });
      if (existingCount + additions.length > 10) {
        return NextResponse.json({ error: "حداکثر ۱۰ تصویر برای هر آگهی مجاز است." }, { status: 400 });
      }
      const assetIds: string[] = [];
      for (const image of additions) {
        const match = new RegExp("^/api/media/([a-f0-9]{24})$").exec(String(image?.url ?? image ?? ""));
        if (!match) {
          return NextResponse.json({ error: "تصاویر باید از مسیر امن رسانه بارگذاری شوند." }, { status: 400 });
        }
        assetIds.push(match[1]);
      }
      if (new Set(assetIds).size !== assetIds.length) {
        return NextResponse.json({ error: "تصویر تکراری در فهرست ارسال شده است." }, { status: 400 });
      }
      for (const assetId of assetIds) {
        const asset = await getAsset(assetId);
        if (!asset || asset.uploadedBy !== auth.userId || asset.visibility !== "PRIVATE" ||
            asset.status !== "STAGED" || asset.entityType !== "Listing" || asset.entityId !== null) {
          return NextResponse.json({ error: "یکی از تصاویر متعلق به حساب شما نیست یا قبلاً استفاده شده است." }, { status: 403 });
        }
      }
    }
    if (Array.isArray(body.removeImages)) {
      const ids = body.removeImages.map(String);
      if (new Set(ids).size !== ids.length) {
        return NextResponse.json({ error: "شناسه تصویر تکراری است." }, { status: 400 });
      }
      const owned = await db.listingImage.findMany({ where: { listingId: id, id: { in: ids } }, select: { id: true } });
      if (owned.length !== ids.length) {
        return NextResponse.json({ error: "فهرست حذف شامل تصویر متعلق به آگهی دیگر یا نامعتبر است." }, { status: 403 });
      }
    }
    if (body.setPrimaryImage) {
      const owned = await db.listingImage.findFirst({
        where: { id: String(body.setPrimaryImage), listingId: id }, select: { id: true },
      });
      if (!owned) return NextResponse.json({ error: "تصویر متعلق به این آگهی نیست." }, { status: 404 });
    }
    if (Array.isArray(body.reorderImages)) {
      const ids = body.reorderImages.map(String);
      if (new Set(ids).size !== ids.length) {
        return NextResponse.json({ error: "شناسه تصویر تکراری است." }, { status: 400 });
      }
      const owned = await db.listingImage.findMany({ where: { listingId: id, id: { in: ids } }, select: { id: true } });
      if (owned.length !== ids.length) {
        return NextResponse.json({ error: "فهرست تصاویر شامل تصویر متعلق به آگهی دیگر است." }, { status: 403 });
      }
    }

    await db.listing.update({ where: { id }, data }).catch(async (updateErr: any) => {
      // Stale PrismaClient may reject the new P1-5/6 scalar fields. Strip them and retry.
      const msg = String(updateErr?.message ?? "");
      if (msg.includes("Unknown argument") || msg.includes("Unknown field")) {
        const legacyData = { ...data };
        delete legacyData.transactionTypeId;
        delete legacyData.countryId;
        delete legacyData.provinceId;
        delete legacyData.cityId;
        delete legacyData.productId;
        await db.listing.update({ where: { id }, data: legacyData });
      } else {
        throw updateErr;
      }
    });

    // Image management (seller can add/remove/reorder/primary).
    // Keep manifest rows when finalization fails: the canonical /media retry
    // endpoint needs these rows to discover and safely re-attach staged assets.
    let mediaPendingCount = 0;
    if (body.addImages && Array.isArray(body.addImages)) {
      const additions = body.addImages;
      if (additions.filter((image: any) => image?.isPrimary === true).length > 1) {
        return NextResponse.json({ error: "فقط یک تصویر می‌تواند تصویر اصلی باشد." }, { status: 400 });
      }
      if (additions.length > 10) {
        return NextResponse.json({ error: "حداکثر ۱۰ تصویر برای هر آگهی مجاز است." }, { status: 400 });
      }
      const existingCount = await db.listingImage.count({ where: { listingId: id } });
      if (existingCount + additions.length > 10) {
        return NextResponse.json({ error: "حداکثر ۱۰ تصویر برای هر آگهی مجاز است." }, { status: 400 });
      }
      const hasRequestedPrimary = additions.some((image: any) => image?.isPrimary === true);
      const staged: Array<{ id: string; url: string; alt: string | null; isPrimary: boolean; sortOrder: number }> = [];
      for (const [idx, image] of additions.entries()) {
        const imageUrl = String(image?.url ?? image ?? "");
        const match = /^\/api\/media\/([a-f0-9]{24})$/.exec(imageUrl);
        if (!match) {
          return NextResponse.json({ error: "تصاویر باید از مسیر امن رسانه بارگذاری شوند." }, { status: 400 });
        }
        const asset = await getAsset(match[1]);
        if (
          !asset ||
          asset.uploadedBy !== auth.userId ||
          asset.visibility !== "PRIVATE" ||
          asset.status !== "STAGED" ||
          asset.entityType !== "Listing" ||
          asset.entityId !== null
        ) {
          return NextResponse.json({ error: "یکی از تصاویر متعلق به حساب شما نیست یا قبلاً استفاده شده است." }, { status: 403 });
        }
        staged.push({
          id: asset.id,
          url: asset.url,
          alt: typeof image?.alt === "string" ? image.alt.slice(0, 500) : null,
          isPrimary: Boolean(image?.isPrimary) || (!hasRequestedPrimary && idx === 0 && existingCount === 0),
          sortOrder: Number.isSafeInteger(image?.sortOrder) && image.sortOrder >= 0 ? image.sortOrder : idx,
        });
      }
      if (new Set(staged.map((asset) => asset.id)).size !== staged.length) {
        return NextResponse.json({ error: "تصویر تکراری در فهرست ارسال شده است." }, { status: 400 });
      }
      await db.listingImage.createMany({
        data: staged.map((asset, idx) => ({
          listingId: id,
          url: asset.url,
          alt: asset.alt,
          isPrimary: asset.isPrimary,
          sortOrder: existingCount + idx,
        })),
      });
      const primaryAsset = staged.find((asset) => asset.isPrimary);
      if (primaryAsset) {
        await db.listingImage.updateMany({
          where: { listingId: id },
          data: { isPrimary: false },
        });
        await db.listingImage.updateMany({
          where: { listingId: id, url: primaryAsset.url },
          data: { isPrimary: true },
        });
      }
      for (const asset of staged) {
        try {
          const attached = await attachAsset(asset.id, "Listing", id, auth.userId);
          if (!attached.ok) mediaPendingCount += 1;
        } catch (attachError) {
          // The staged asset and its ListingImage manifest row remain intact.
          // The seller can retry through POST /api/listings/[id]/media.
          mediaPendingCount += 1;
        }
      }
    }
    if (body.removeImages && Array.isArray(body.removeImages)) {
      const ids = body.removeImages.map(String);
      if (new Set(ids).size !== ids.length) {
        return NextResponse.json({ error: "شناسه تصویر تکراری است." }, { status: 400 });
      }
      await db.listingImage.deleteMany({
        where: { listingId: id, id: { in: ids } },
      });
    }
    if (body.setPrimaryImage) {
      const imageId = String(body.setPrimaryImage);
      const ownedImage = await db.listingImage.findFirst({ where: { id: imageId, listingId: id }, select: { id: true } });
      if (!ownedImage) {
        return NextResponse.json({ error: "تصویر متعلق به این آگهی نیست." }, { status: 404 });
      }
      await db.listingImage.updateMany({
        where: { listingId: id },
        data: { isPrimary: false },
      });
      await db.listingImage.updateMany({
        where: { id: imageId, listingId: id },
        data: { isPrimary: true },
      });
    }
    if (body.reorderImages && Array.isArray(body.reorderImages)) {
      const ids = body.reorderImages.map(String);
      if (new Set(ids).size !== ids.length) {
        return NextResponse.json({ error: "شناسه تصویر تکراری است." }, { status: 400 });
      }
      const ownedImages = await db.listingImage.findMany({
        where: { listingId: id, id: { in: ids } },
        select: { id: true },
      });
      if (ownedImages.length !== ids.length) {
        return NextResponse.json({ error: "فهرست تصاویر شامل تصویر متعلق به آگهی دیگر است." }, { status: 403 });
      }
      await Promise.all(
        ids.map((imgId: string, idx: number) =>
          db.listingImage.updateMany({ where: { id: imgId, listingId: id }, data: { sortOrder: idx } }),
        ),
      );
    }

    // Attribute values upsert
    if (Array.isArray(body.attributeValues)) {
      const incoming: any[] = body.attributeValues;
      for (const v of incoming) {
        if (!v || !v.attributeId) continue;
        const aid = String(v.attributeId);
        const dateValue =
          v.dateValue === undefined || v.dateValue === null || v.dateValue === ""
            ? null
            : new Date(v.dateValue);
        await db.listingAttributeValue.upsert({
          where: { listingId_attributeId: { listingId: id, attributeId: aid } },
          create: {
            listingId: id,
            attributeId: aid,
            textValue: v.textValue == null ? null : String(v.textValue),
            numberValue: v.numberValue == null || v.numberValue === "" ? null : Number(v.numberValue),
            booleanValue: v.booleanValue == null ? null : Boolean(v.booleanValue),
            dateValue: isNaN(dateValue?.getTime() ?? NaN) ? null : dateValue,
            optionId: v.optionId == null || v.optionId === "" ? null : String(v.optionId),
            unit: v.unit == null || v.unit === "" ? null : String(v.unit),
            sourceType: isAdmin ? "ADMIN_VERIFIED" : "SELLER_INPUT",
            verifiedAt: isAdmin ? new Date() : null,
            verifiedBy: isAdmin ? "admin" : null,
          },
          update: {
            textValue: v.textValue == null ? null : String(v.textValue),
            numberValue: v.numberValue == null || v.numberValue === "" ? null : Number(v.numberValue),
            booleanValue: v.booleanValue == null ? null : Boolean(v.booleanValue),
            dateValue: isNaN(dateValue?.getTime() ?? NaN) ? null : dateValue,
            optionId: v.optionId == null || v.optionId === "" ? null : String(v.optionId),
            unit: v.unit == null || v.unit === "" ? null : String(v.unit),
            sourceType: isAdmin ? "ADMIN_VERIFIED" : "SELLER_INPUT",
            verifiedAt: isAdmin ? new Date() : null,
            verifiedBy: isAdmin ? "admin" : null,
          },
        });
      }
    }

    const fresh = await db.listing.findUnique({
      where: { id },
      include: {
        brand: true,
        category: true,
        model: true,
        images: { orderBy: { sortOrder: "asc" } },
      },
    });
    return NextResponse.json(
      {
        ok: true,
        mediaStatus: mediaPendingCount > 0 ? "PENDING" : "ATTACHED",
        mediaPendingCount,
        listing: fresh
          ? {
              ...fresh,
              price: fresh.price ? fresh.price.toString() : null,
            }
          : null,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Server error" }, { status: 500 });
  }
}

/* DELETE /api/listings/[id] — seller can delete own listing. */
export async function DELETE(req: Request, { params }: Args) {
  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }
  try {
    const { id } = await params;
    const auth = await authorize(id);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    await db.listing.delete({ where: { id } });
    // STEP 15-B.5.4-C.2-P3: Invalidate Homepage cache
    try { revalidateTag(HOMEPAGE_CACHE_TAGS.listings, 'default'); } catch (e) { console.error('[listings/id] revalidateTag failed:', e); }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Server error" }, { status: 500 });
  }
}
