// HEAVIX Marketplace admin (Phase MARKETPLACE-2C: type-safe, no @ts-nocheck)
import { HOMEPAGE_CACHE_TAGS } from '@/lib/homepage-cache-tags';
import { revalidateTag } from 'next/cache';
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { checkCsrf } from "@/lib/csrf";
import { addOneCalendarMonth } from "@/lib/listing-featured-expiry";
import { logAudit } from "@/lib/audit";
import { attachAsset, deleteListingMediaAssets, listingMediaAssetIdFromUrl } from "@/lib/media-service";
import { hasPermission } from "@/lib/rbac";
import { isAdmin } from "@/lib/authorization";
import { parseBig, parseNumber, slugify } from "@/lib/api-helpers";
import { validateListingAttributeValues, type NormalizedListingAttributeValue } from "@/lib/listing-attributes";

// STEP 11.32 NEW-C1 FIX: these legacy admin routes are ADMIN-ONLY.
// See src/app/api/admin/listings/route.ts for full rationale.
async function requireAdminRole(userId: string): Promise<boolean> {
  return await isAdmin(userId);
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Params {
  params: Promise<{ id: string }>;
}

async function applyAuctionEdit(tx: any, listingId: string, body: any, existing: any) {
  if (!("auction" in body)) return;
  const listingType = String(body.listingType ?? existing.listingType);
  const current = await tx.auction.findFirst({
    where: { listingId },
    include: { _count: { select: { bids: true } } },
  });
  if (listingType !== "AUCTION") {
    if (body.auction !== null) throw new Error("AUCTION_EDIT:400:اطلاعات مزایده فقط برای نوع معامله مزایده قابل استفاده است.");
    if (current) {
      if (current._count.bids > 0 || current.status !== "SCHEDULED") {
        throw new Error("AUCTION_EDIT:409:مزایده دارای پیشنهاد یا شروع‌شده قابل لغو نیست.");
      }
      await tx.auction.update({ where: { id: current.id }, data: { status: "CANCELLED" } });
    }
    return;
  }
  if (!body.auction || typeof body.auction !== "object" || Array.isArray(body.auction)) {
    throw new Error("AUCTION_EDIT:400:اطلاعات مزایده کامل نیست.");
  }
  const input = body.auction;
  const startPrice = parseBig(input.startPrice);
  const reservePrice = input.reservePrice === null || input.reservePrice === "" || input.reservePrice === undefined ? null : parseBig(input.reservePrice);
  const minIncrement = parseBig(input.minIncrement);
  const startDate = input.startDate ? new Date(String(input.startDate)) : null;
  const endDate = input.endDate ? new Date(String(input.endDate)) : null;
  if (startPrice === null || startPrice <= 0n || minIncrement === null || minIncrement <= 0n ||
      (input.reservePrice !== null && input.reservePrice !== "" && input.reservePrice !== undefined && (reservePrice === null || reservePrice < startPrice))) {
    throw new Error("AUCTION_EDIT:400:قیمت پایه، حداقل افزایش و قیمت ذخیره مزایده معتبر نیست.");
  }
  if (!startDate || Number.isNaN(startDate.getTime()) || !endDate || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
    throw new Error("AUCTION_EDIT:400:زمان شروع و پایان مزایده معتبر نیست.");
  }
  const unchanged = Boolean(current) && current.startPrice === startPrice && current.reservePrice === reservePrice &&
    current.minIncrement === minIncrement && current.startDate.getTime() === startDate.getTime() && current.endDate.getTime() === endDate.getTime();
  if (current && (current._count.bids > 0 || !["SCHEDULED", "CANCELLED"].includes(current.status))) {
    if (!unchanged) throw new Error("AUCTION_EDIT:409:پس از شروع مزایده یا ثبت پیشنهاد، تغییر قیمت‌ها و زمان‌بندی مجاز نیست.");
    return;
  }
  if (!current && startDate.getTime() < Date.now() - 60_000) {
    throw new Error("AUCTION_EDIT:400:شروع مزایده جدید نباید در گذشته باشد.");
  }
  const data = {
    title: String(body.title ?? existing.title).slice(0, 200),
    description: body.description ? String(body.description).slice(0, 5000) : null,
    startPrice, reservePrice, minIncrement, startDate, endDate,
    status: current?.status === "CANCELLED" ? "SCHEDULED" : (current?.status ?? "SCHEDULED"),
  };
  if (current) await tx.auction.update({ where: { id: current.id }, data });
  else await tx.auction.create({ data: { ...data, listingId } });
}

function serialize(l: any) {
  return {
    ...l,
    price: l.price ? l.price.toString() : null,
    images: (l.images ?? []).map((i: any) => ({ ...i })),
    attributeValues: (l.attributeValues ?? []).map((av: any) => ({
      id: av.id,
      attributeId: av.attributeId,
      textValue: av.textValue,
      numberValue: av.numberValue,
      booleanValue: av.booleanValue,
      dateValue: av.dateValue,
      optionId: av.optionId,
      unit: av.unit,
      sourceType: av.sourceType,
      attribute: av.attribute
        ? {
            id: av.attribute.id,
            key: av.attribute.key,
            name: av.attribute.name,
            nameEn: av.attribute.nameEn,
            labelFa: av.attribute.labelFa,
            labelEn: av.attribute.labelEn,
            type: av.attribute.type,
            unit: av.attribute.unit,
            options: (av.attribute.options ?? []).map((o: any) => ({
              id: o.id,
              value: o.value,
              label: o.label,
            })),
          }
        : null,
    })),
    passport: l.passport
      ? {
          ...l.passport,
          events: (l.passport.events ?? []).map((e: any) => ({ ...e })),
        }
      : null,
  };
}

/* GET /api/admin/listings/[id] — full detail. */
export async function GET(_req: Request, { params }: Params) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  // STEP 11.32 NEW-C1 FIX: ADMIN-ONLY. Sellers use /api/admin/resources/listings/[id] (tenant-scoped).
  if (!(await requireAdminRole(sessionUser.id))) {
    return NextResponse.json(
      { error: "Forbidden: admin access required" },
      { status: 403 },
    );
  }
  if (!(await hasPermission(sessionUser.id, "listing.read"))) {
    return NextResponse.json(
      { error: "Forbidden: missing permission 'listing.read'" },
      { status: 403 },
    );
  }
  try {
    const { id } = await params;
    // NOTE: The new P1-5/6 relations (product, transactionType, country,
    // provinceRel, cityRel) are additive. We try the full include first; if
    // the running PrismaClient is stale (e.g. dev server hasn't picked up
    // the regenerated client yet), we fall back to a query without them.
    const fullInclude = {
      brand: true,
      category: true,
      model: true,
      seller: { select: { id: true, firstName: true, lastName: true, mobile: true, email: true } },
      company: true,
      product: { select: { id: true, canonicalName: true, slug: true } },
      transactionType: true,
      country: { select: { id: true, name: true, nameEn: true, code: true } },
      provinceRel: { select: { id: true, name: true, nameEn: true, code: true, countryId: true } },
      cityRel: { select: { id: true, name: true, nameEn: true, provinceId: true } },
      images: { orderBy: { sortOrder: "asc" } },
      favorites: { select: { id: true } },
      leads: { orderBy: { createdAt: "desc" }, take: 50 },
      offers: { orderBy: { createdAt: "desc" } },
      rejections: { include: { messages: true }, orderBy: { createdAt: "desc" } },
      passport: { include: { events: { orderBy: { date: "desc" } } } },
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
    let l: any = null;
    try {
      l = await db.listing.findUnique({ where: { id }, include: fullInclude as any });
    } catch (includeErr: any) {
      // Stale PrismaClient — retry without the new P1-5/6 relations.
      if (
        typeof includeErr?.message === "string" &&
        includeErr.message.includes("Unknown field")
      ) {
        const { product: _p, transactionType: _t, country: _c, provinceRel: _pr, cityRel: _ci, ...legacyInclude } = fullInclude;
        l = await db.listing.findUnique({ where: { id }, include: legacyInclude as any });
      } else {
        throw includeErr;
      }
    }
    if (!l) return NextResponse.json({ error: "Not found" }, { status: 404 });
    // GET is read-only: do not invalidate homepage listing caches here.
    return NextResponse.json({ listing: serialize(l) });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Server error" }, { status: 500 });
  }
}

/* PATCH /api/admin/listings/[id] — update + actions + image management.
   Supports ?action=extend query param to renew the listing
   (sets publishedAt = now + extends expiresAt by 30 days).
*/
export async function PATCH(req: Request, { params }: Params) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  // STEP 11.32 NEW-C1 FIX: ADMIN-ONLY. Sellers cannot modify other sellers' listings.
  if (!(await requireAdminRole(sessionUser.id))) {
    return NextResponse.json(
      { error: "Forbidden: admin access required" },
      { status: 403 },
    );
  }
  if (!(await hasPermission(sessionUser.id, "listing.update"))) {
    return NextResponse.json(
      { error: "Forbidden: missing permission 'listing.update'" },
      { status: 403 },
    );
  }

  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }
  const user = await getCurrentUser();
  try {
    const { id } = await params;
    const body = await req.json().catch(() => ({}));

    const existing = await db.listing.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const url = new URL(req.url);
    const queryAction = url.searchParams.get("action");
    const bodyAction = body.action as string | undefined;
    const action = queryAction ?? bodyAction;

    let normalizedAttributeValues: NormalizedListingAttributeValue[] | null = null;
    let allowedAttributeIds: string[] | null = null;
    let attributeScopeChanged = false;
    const data: any = {};
    const allowedFields = [
      "title", "description", "shortDesc", "priceType", "listingType",
      "condition", "province", "city", "year", "workingHours", "status",
      "featured", "verified", "showInLatest", "sellerPhone", "sellerName",
      "sourceUrl", "sourceSite", "adminNotes", "brandId", "categoryId", "modelId",
      // STEP 11.32 NEW-C1 FIX: sellerId and companyId REMOVED from
      // allowedFields. Even admins should not reassign listing ownership
      // via this generic PATCH endpoint — it enabled listing theft. If
      // ownership transfer is genuinely needed, it must go through a
      // dedicated, audited endpoint with explicit confirmation.
      "publishedAt",
      // P1-5/6 — canonical Location + Transaction normalization
      "transactionTypeId", "countryId", "provinceId", "cityId", "productId",
      "serviceTypeId", "rentalPeriod", "deposit", "minimumRentalPeriod",
      "operatorIncluded", "fuelIncluded", "transportIncluded", "availabilityStart", "availabilityEnd",
      "locationLatitude", "locationLongitude",
    ];
    for (const f of allowedFields) {
      if (f in body) {
        if (f === "year" || f === "workingHours") {
          data[f] = body[f] === null ? null : parseNumber(body[f]);
        } else if (typeof body[f] === "boolean") {
          data[f] = body[f];
        } else if (f === "publishedAt" || f === "expiresAt" || f === "soldAt") {
          data[f] = body[f] === null ? null : new Date(body[f]);
        } else {
          data[f] = body[f];
        }
      }
    }
    if ("price" in body) {
      data.price = parseBig(body.price);
    }

    const categoryChanged = data.categoryId !== undefined && data.categoryId !== existing.categoryId;
    const modelChanged = data.modelId !== undefined && data.modelId !== existing.modelId;
    attributeScopeChanged = categoryChanged || modelChanged;
    const hasAttributeValues = Object.prototype.hasOwnProperty.call(body, "attributeValues");
    if (hasAttributeValues || categoryChanged || modelChanged) {
      if (hasAttributeValues && !Array.isArray(body.attributeValues)) {
        return NextResponse.json({ error: "فهرست ویژگی‌های آگهی معتبر نیست." }, { status: 400 });
      }
      const validation = await validateListingAttributeValues(
        db,
        {
          categoryId: data.categoryId !== undefined ? data.categoryId : existing.categoryId,
          modelId: data.modelId !== undefined ? data.modelId : existing.modelId,
        },
        hasAttributeValues ? body.attributeValues : [],
        true,
        categoryChanged || (modelChanged && Boolean(data.modelId !== undefined ? data.modelId : existing.modelId)),
      );
      if (!validation.ok) {
        return NextResponse.json({ error: validation.error }, { status: 400 });
      }
      normalizedAttributeValues = validation.values;
      allowedAttributeIds = validation.allowedAttributeIds;
    }

    const effectiveListingType = String(body.listingType ?? existing.listingType);
    const isRental = effectiveListingType === "RENT";
    const isService = ["SERVICE_REQUEST", "SERVICE_OFFER"].includes(effectiveListingType);

    if (isRental) {
      const rentalPeriods = new Set(["HOURLY", "DAILY", "WEEKLY", "MONTHLY", "PROJECT"]);
      const period = String(body.rentalPeriod ?? existing.rentalPeriod ?? "");
      if (!rentalPeriods.has(period)) {
        return NextResponse.json({ error: "دوره اجاره معتبر نیست." }, { status: 400 });
      }
      data.rentalPeriod = period;
      if ("deposit" in body) {
        if (body.deposit === null || body.deposit === "") {
          data.deposit = null;
        } else {
          const deposit = parseBig(body.deposit);
          if (deposit === null || deposit < 0n) {
            return NextResponse.json({ error: "مبلغ ودیعه باید عددی نامنفی باشد." }, { status: 400 });
          }
          data.deposit = deposit;
        }
      }
      if ("minimumRentalPeriod" in body) {
        if (body.minimumRentalPeriod === null || body.minimumRentalPeriod === "") {
          data.minimumRentalPeriod = null;
        } else {
          const minimum = parseNumber(body.minimumRentalPeriod);
          if (minimum === null || !Number.isInteger(minimum) || minimum < 1) {
            return NextResponse.json({ error: "حداقل دوره اجاره باید عدد صحیح مثبت باشد." }, { status: 400 });
          }
          data.minimumRentalPeriod = minimum;
        }
      }
      for (const field of ["operatorIncluded", "fuelIncluded", "transportIncluded"] as const) {
        if (field in body) {
          if (typeof body[field] !== "boolean") {
            return NextResponse.json({ error: "مقادیر امکانات اجاره باید بولی باشند." }, { status: 400 });
          }
          data[field] = body[field];
        }
      }
      for (const field of ["availabilityStart", "availabilityEnd"] as const) {
        if (field in body) {
          if (body[field] === null || body[field] === "") {
            data[field] = null;
          } else {
            const date = new Date(String(body[field]));
            if (Number.isNaN(date.getTime())) {
              return NextResponse.json({ error: "تاریخ دسترس‌پذیری معتبر نیست." }, { status: 400 });
            }
            data[field] = date;
          }
        }
      }
      const start = "availabilityStart" in data ? data.availabilityStart : existing.availabilityStart;
      const end = "availabilityEnd" in data ? data.availabilityEnd : existing.availabilityEnd;
      if (start && end && end.getTime() <= start.getTime()) {
        return NextResponse.json({ error: "پایان دسترس‌پذیری باید پس از شروع آن باشد." }, { status: 400 });
      }
    } else if ("listingType" in body) {
      Object.assign(data, {
        rentalPeriod: null,
        deposit: null,
        minimumRentalPeriod: null,
        operatorIncluded: false,
        fuelIncluded: false,
        transportIncluded: false,
        availabilityStart: null,
        availabilityEnd: null,
      });
    }

    if (isService) {
      const serviceId = String(body.serviceTypeId ?? existing.serviceTypeId ?? "");
      if (!serviceId) return NextResponse.json({ error: "انتخاب نوع خدمت الزامی است." }, { status: 400 });
      const serviceType = await db.serviceType.findFirst({
        where: { id: serviceId, active: true },
        select: { id: true },
      });
      if (!serviceType) return NextResponse.json({ error: "نوع خدمت فعال و معتبر نیست." }, { status: 400 });
      data.serviceTypeId = serviceId;
    } else if ("serviceTypeId" in body) {
      data.serviceTypeId = null;
    }

    if ("locationLatitude" in body || "locationLongitude" in body) {
      const hasLatitude = body.locationLatitude !== null && body.locationLatitude !== undefined && body.locationLatitude !== "";
      const hasLongitude = body.locationLongitude !== null && body.locationLongitude !== undefined && body.locationLongitude !== "";
      if (hasLatitude !== hasLongitude) {
        return NextResponse.json({ error: "عرض و طول جغرافیایی باید با هم ثبت شوند." }, { status: 400 });
      }
      if (!hasLatitude) {
        data.locationLatitude = null;
        data.locationLongitude = null;
      } else {
        const latitude = Number(body.locationLatitude);
        const longitude = Number(body.locationLongitude);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
            latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180 ||
            !(body.cityId ?? existing.cityId)) {
          return NextResponse.json({ error: "مختصات دقیق معتبر نیست یا شهر انتخاب نشده است." }, { status: 400 });
        }
        data.locationLatitude = latitude;
        data.locationLongitude = longitude;
      }
    }


    // A PUBLISHED listing must always have a publication timestamp. The
    // admin editor submits status on ordinary saves, and legacy rows may
    // already be PUBLISHED with publishedAt=null; normalize both cases.
    const nextStatus = data.status ?? existing.status;
    const nextPublishedAt = "publishedAt" in data ? data.publishedAt : existing.publishedAt;
    if ("featured" in data && data.featured !== existing.featured) {
      data.featuredSource = data.featured ? "ADMIN" : "NONE";
      data.featuredUntil = null;
    }
    if (nextStatus === "PUBLISHED" && !nextPublishedAt) {
      data.publishedAt = new Date();
    }
    if (nextStatus === "PUBLISHED" && existing.featured && ["SUBSCRIPTION", "PURCHASE"].includes(existing.featuredSource) && !existing.featuredUntil) {
      data.featuredUntil = addOneCalendarMonth(new Date());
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

    // Action
    if (action === "extend") {
      const now = new Date();
      data.publishedAt = now;
      data.expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      if (existing.status === "PAUSED" || existing.status === "DRAFT") {
        data.status = "PUBLISHED";
      }
    } else if (action === "toggleFeatured") {
      data.featured = !existing.featured;
      data.featuredSource = data.featured ? "ADMIN" : "NONE";
      data.featuredUntil = null;
    } else if (action === "toggleVerified") {
      data.verified = !existing.verified;
    } else if (action === "toggleShowInLatest") {
      data.showInLatest = !existing.showInLatest;
    } else if (action === "markSold") {
      data.status = "SOLD";
      data.soldAt = new Date();
    } else if (action === "duplicate") {
      const newSlug = `${existing.slug}-copy-${Date.now()}`;
      const dup = await db.listing.create({
        data: {
          slug: newSlug,
          title: `${existing.title} (کپی)`,
          description: existing.description,
          shortDesc: existing.shortDesc,
          price: existing.price,
          priceType: existing.priceType,
          listingType: existing.listingType,
          condition: existing.condition,
          province: existing.province,
          city: existing.city,
          year: existing.year,
          workingHours: existing.workingHours,
          status: "PENDING",
          featured: false,
          verified: false,
          showInLatest: false,
          sellerPhone: existing.sellerPhone,
          sellerName: existing.sellerName,
          brandId: existing.brandId,
          categoryId: existing.categoryId,
          modelId: existing.modelId,
          sellerId: existing.sellerId,
          companyId: existing.companyId,
        },
      });
    await logAudit({
      actorId: user?.id ?? null,
      actorType: 'ADMIN',
      action: 'marketplace.listing.create',
      entityType: 'Listing',
      entityId: dup?.id,
      after: dup,
    });

      // Copy images
      const imgs = await db.listingImage.findMany({ where: { listingId: id } });
      if (imgs.length > 0) {
        await db.listingImage.createMany({
          data: imgs.map((i) => ({
            listingId: dup.id,
            url: i.url,
            alt: i.alt,
            isPrimary: i.isPrimary,
            sortOrder: i.sortOrder,
          })),
        });
      }
      // STEP 15-B.5.4-C.2-P3: Invalidate Homepage cache
      try { revalidateTag(HOMEPAGE_CACHE_TAGS.listings, 'default'); } catch (e) { console.error('[admin/listings/id] revalidateTag failed:', e); }

      return NextResponse.json({ ok: true, duplicated: true, id: dup.id });
    }

    if ("auction" in body) {
      try {
        await db.$transaction(async (tx) => {
          await tx.listing.update({ where: { id }, data });
          await applyAuctionEdit(tx, id, body, existing);
        });
      } catch (updateErr: any) {
        const message = String(updateErr?.message ?? "");
        if (message.startsWith("AUCTION_EDIT:")) {
          const [, statusText, ...parts] = message.split(":");
          return NextResponse.json({ error: parts.join(":") }, { status: Number(statusText) || 400 });
        }
        if (message.includes("Unknown argument") || message.includes("Unknown field")) {
          const legacyData = { ...data };
          delete legacyData.transactionTypeId;
          delete legacyData.countryId;
          delete legacyData.provinceId;
          delete legacyData.cityId;
          delete legacyData.productId;
          await db.listing.update({ where: { id }, data: legacyData });
          await db.$transaction((tx) => applyAuctionEdit(tx, id, body, existing));
        } else {
          throw updateErr;
        }
      }
    } else {
      await db.listing.update({ where: { id }, data }).catch(async (updateErr: any) => {
        const message = String(updateErr?.message ?? "");
        if (message.includes("Unknown argument") || message.includes("Unknown field")) {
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
    }


    const moderationAuditFields = ["status", "publishedAt", "verified", "featured", "showInLatest"] as const;
    const beforeModerationState = Object.fromEntries(
      moderationAuditFields.map((field) => [field, existing[field]]),
    );
    const afterModerationState = Object.fromEntries(
      moderationAuditFields.map((field) => [
        field,
        field in data ? data[field] : existing[field],
      ]),
    );
    await logAudit({
      actorId: user?.id ?? null,
      actorType: 'ADMIN',
      action: 'marketplace.listing.update',
      entityType: 'Listing',
      entityId: id,
      before: beforeModerationState,
      after: {
        ...afterModerationState,
        updatedFields: Object.keys(data || {}),
      },
    });

    // Image management
    if (body.addImages && Array.isArray(body.addImages)) {
      const existingCount = await db.listingImage.count({ where: { listingId: id } });
      const incomingImages = body.addImages.map((img: any) => ({
        url: String(img.url ?? img),
        alt: img.alt ?? null,
      }));
      for (const image of incomingImages) {
        const assetId = listingMediaAssetIdFromUrl(image.url);
        if (!assetId) continue;
        const attached = await attachAsset(assetId, "Listing", id, user?.id ?? null, "ADMIN");
        if (!attached.ok) {
          return NextResponse.json(
            { error: attached.error ?? "اتصال تصویر به آگهی ناموفق بود." },
            { status: 503 },
          );
        }
      }
      await db.listingImage.createMany({
        data: incomingImages.map((img, idx) => ({
          listingId: id,
          url: img.url,
          alt: img.alt,
          isPrimary: body.addImages[idx]?.isPrimary ?? (existingCount === 0 && idx === 0),
          sortOrder: body.addImages[idx]?.sortOrder ?? existingCount + idx,
        })),
      });
    }
    if (body.removeImages && Array.isArray(body.removeImages)) {
      const removeImageIds = body.removeImages.map(String);
      const imagesToRemove = await db.listingImage.findMany({
        where: { listingId: id, id: { in: removeImageIds } },
        select: { id: true, url: true },
      });
      if (imagesToRemove.length !== new Set(removeImageIds).size) {
        return NextResponse.json({ error: "یک یا چند تصویر متعلق به این آگهی نیست." }, { status: 404 });
      }
      const mediaCleanup = await deleteListingMediaAssets({
        urls: imagesToRemove.map((image) => image.url),
        listingId: id,
        actorId: user?.id ?? null,
        actorType: "ADMIN",
      });
      if (!mediaCleanup.ok) {
        return NextResponse.json(
          { error: "پاک‌سازی رسانه‌های B2 کامل نشد؛ تغییر تصاویر ثبت نشد.", mediaCleanup },
          { status: 503 },
        );
      }
      await db.listingImage.deleteMany({
        where: { listingId: id, id: { in: removeImageIds } },
      });
    await logAudit({
      actorId: user?.id ?? null,
      actorType: 'ADMIN',
      action: 'marketplace.listing_image.bulk_deleteMany',
      entityType: 'ListingImage',
      after: { bulk: true },
    });

    }
    if (body.setPrimaryImage) {
      await db.listingImage.updateMany({
        where: { listingId: id },
        data: { isPrimary: false },
      });
    await logAudit({
      actorId: user?.id ?? null,
      actorType: 'ADMIN',
      action: 'marketplace.listing_image.bulk_updateMany',
      entityType: 'ListingImage',
      after: { bulk: true },
    });

      await db.listingImage.update({
        where: { id: String(body.setPrimaryImage) },
        data: { isPrimary: true },
      });
      await logAudit({
        actorId: user?.id ?? null,
        actorType: 'ADMIN',
        action: 'marketplace.listing_image.update',
        entityType: 'ListingImage',
        entityId: String(body.setPrimaryImage),
        after: { isPrimary: true },
      });
    }
    if (body.reorderImages && Array.isArray(body.reorderImages)) {
      await Promise.all(
        body.reorderImages.map((imgId: string, idx: number) =>
          db.listingImage.update({ where: { id: String(imgId) }, data: { sortOrder: idx } }),
        ),
      );
      await logAudit({
        actorId: user?.id ?? null,
        actorType: 'ADMIN',
        action: 'marketplace.listing_image.bulk_reorder',
        entityType: 'ListingImage',
        after: { count: body.reorderImages.length },
      });
    }

    // ── Attribute values upsert (validated against the selected category/model) ──
    if (Array.isArray(body.attributeValues) && normalizedAttributeValues) {
      for (const value of normalizedAttributeValues) {
        const { attributeId, ...normalized } = value;
        await db.listingAttributeValue.upsert({
          where: { listingId_attributeId: { listingId: id, attributeId } },
          create: { listingId: id, attributeId, ...normalized },
          update: normalized,
        });
      }
      await logAudit({
        actorId: user?.id ?? null,
        actorType: 'ADMIN',
        action: 'marketplace.listing_attribute_value.bulk_upsert',
        entityType: 'ListingAttributeValue',
        after: { count: normalizedAttributeValues.length },
      });
    }
    // Retain shared category/model attributes and delete only out-of-scope values.
    if (attributeScopeChanged && allowedAttributeIds) {
      const currentValues = await db.listingAttributeValue.findMany({
        where: { listingId: id },
        select: { attributeId: true },
      });
      const allowed = new Set(allowedAttributeIds);
      const staleIds = currentValues.map((value) => value.attributeId).filter((attributeId) => !allowed.has(attributeId));
      if (staleIds.length > 0) {
        await db.listingAttributeValue.deleteMany({
          where: { listingId: id, attributeId: { in: staleIds } },
        });
        await logAudit({
          actorId: user?.id ?? null,
          actorType: 'ADMIN',
          action: 'marketplace.listing_attribute_value.bulk_deleteMany',
          entityType: 'ListingAttributeValue',
          after: { count: staleIds.length },
        });
      }
    }

    const fresh = await db.listing.findUnique({
      where: { id },
      include: {
        brand: true,
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
      },
    });
    // STEP 15-B.5.4-C.2-P3: Invalidate Homepage cache
    try { revalidateTag(HOMEPAGE_CACHE_TAGS.listings, 'default'); } catch (e) { console.error('[admin/listings/id] revalidateTag failed:', e); }

    return NextResponse.json({ ok: true, listing: fresh ? serialize(fresh) : null });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Server error" }, { status: 500 });
  }
}

/* DELETE /api/admin/listings/[id]  (P0-RBAC: requires listing.delete) */
export async function DELETE(req: Request, { params }: Params) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await hasPermission(sessionUser.id, "listing.delete"))) {
    return NextResponse.json(
      { error: "Forbidden: missing permission 'listing.delete'" },
      { status: 403 },
    );
  }

  if (!checkCsrf(req)) {
    return NextResponse.json({ error: "CSRF check failed" }, { status: 403 });
  }
  try {
    const { id } = await params;
    const listingImages = await db.listingImage.findMany({
      where: { listingId: id },
      select: { url: true },
    });
    const mediaCleanup = await deleteListingMediaAssets({
      urls: listingImages.map((image) => image.url),
      listingId: id,
      actorId: sessionUser.id,
      actorType: "ADMIN",
    });
    if (!mediaCleanup.ok) {
      return NextResponse.json(
        { error: "پاک‌سازی رسانه‌های آگهی کامل نشد؛ آگهی حذف نشد.", mediaCleanup },
        { status: 503 },
      );
    }
    await db.listing.delete({ where: { id } });
    await logAudit({
      actorId: sessionUser?.id ?? null,
      actorType: 'ADMIN',
      action: 'marketplace.listing.delete',
      entityType: 'Listing',
      after: { deleted: true },
    });

    // STEP 15-B.5.4-C.2-P3: Invalidate Homepage cache
    try { revalidateTag(HOMEPAGE_CACHE_TAGS.listings, 'default'); } catch (e) { console.error('[admin/listings/id] revalidateTag failed:', e); }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Server error" }, { status: 500 });
  }
}
