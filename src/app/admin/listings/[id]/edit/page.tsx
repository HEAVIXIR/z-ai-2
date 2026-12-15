// @ts-nocheck — HEAVIX Legacy: Owner=Migration, Scope=OldAdmin, Ticket=STEP-14.6-LEGACY
import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { logSafeAdminError } from "@/lib/safe-admin-error-diagnostics";
import { db } from "@/lib/db";
import ListingEditForm from "./ListingEditForm";

export const dynamic = "force-dynamic";

interface Args {
  params: Promise<{ id: string }>;
}

/* ─────────────────────────────────────────────────────────────
   /admin/listings/[id]/edit — full listing editor (server).
   Fetches the listing with all relations needed for the form.
───────────────────────────────────────────────────────────── */
export default async function AdminListingEditPage({ params }: Args) {
  const { id } = await params;
  const requestId = randomUUID();
  let stage = "listing.findUnique.fullInclude";

  // NOTE: P1-5/6 relations are additive. Defensive include — fall back to
  // legacy include if the running PrismaClient is stale.
  const fullInclude = {
    brand: { select: { id: true, name: true, nameEn: true, slug: true } },
    category: { select: { id: true, name: true, slug: true, parentId: true } },
    model: { select: { id: true, name: true, nameEn: true } },
    product: { select: { id: true, canonicalName: true, slug: true } },
    transactionType: true,
    country: { select: { id: true, name: true, nameEn: true, code: true } },
    provinceRel: { select: { id: true, name: true, nameEn: true, code: true, countryId: true } },
    cityRel: { select: { id: true, name: true, nameEn: true, provinceId: true } },
    images: { orderBy: { sortOrder: "asc" } },
    auctions: { orderBy: { createdAt: "desc" }, take: 1 },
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
  let listing: any = null;
  try {
    listing = await db.listing.findUnique({ where: { id }, include: fullInclude });
  } catch (includeErr: any) {
    // A relation/table mismatch can surface from the Worker Prisma adapter as
    // a generic Error (not only PrismaClientValidationError). Always retry
    // without the additive P1-5/6 relations before failing the whole editor.
    logSafeAdminError({
      event: "admin.listing.edit.fallback",
      requestId,
      resourceId: id,
      stage: "listing.findUnique.fullInclude",
      error: includeErr,
    });

    const {
      product: _p,
      transactionType: _t,
      country: _c,
      provinceRel: _pr,
      cityRel: _ci,
      ...legacyInclude
    } = fullInclude;

    try {
      listing = await db.listing.findUnique({ where: { id }, include: legacyInclude });
    } catch (fallbackError) {
      logSafeAdminError({
        event: "admin.listing.edit.fallback",
        requestId,
        resourceId: id,
        stage: "listing.findUnique.legacyFallback",
        error: fallbackError,
      });

      // Last-resort scalar read keeps core title/price/status editing usable
      // if an older preview database is missing a legacy relation table.
      try {
        listing = await db.listing.findUnique({ where: { id } });
      } catch (scalarError) {
        logSafeAdminError({
          event: "admin.listing.edit.failed",
          requestId,
          resourceId: id,
          stage: "listing.findUnique.scalarFallback",
          error: scalarError,
        });
        throw scalarError;
      }
    }
  }

  if (!listing) notFound();

  // Serialize BigInt + Dates for the client component.
  const initial = {
    id: listing.id,
    slug: listing.slug,
    title: listing.title,
    description: listing.description ?? "",
    shortDesc: listing.shortDesc ?? "",
    price: listing.price ? listing.price.toString() : "",
    priceType: listing.priceType,
    listingType: listing.listingType,
    condition: listing.condition ?? "",
    province: listing.province ?? "",
    city: listing.city ?? "",
    year: listing.year ?? null,
    workingHours: listing.workingHours ?? null,
    status: listing.status,
    featured: listing.featured,
    verified: listing.verified,
    showInLatest: listing.showInLatest,
    sellerPhone: listing.sellerPhone ?? "",
    sellerName: listing.sellerName ?? "",
    adminNotes: listing.adminNotes ?? "",
    brandId: listing.brandId ?? "",
    brandName: listing.brand?.name ?? "",
    categoryId: listing.categoryId ?? "",
    categoryName: listing.category?.name ?? "",
    modelId: listing.modelId ?? "",
    publishedAt: listing.publishedAt ? listing.publishedAt.toISOString() : null,
    expiresAt: listing.expiresAt ? listing.expiresAt.toISOString() : null,
    // P1-5/6 — new fields
    transactionTypeId: listing.transactionTypeId ?? "",
    countryId: listing.countryId ?? "",
    provinceId: listing.provinceId ?? "",
    cityId: listing.cityId ?? "",
    locationLatitude: listing.locationLatitude ?? null,
    locationLongitude: listing.locationLongitude ?? null,
    serviceTypeId: listing.serviceTypeId ?? "",
    rentalPeriod: listing.rentalPeriod ?? null,
    deposit: listing.deposit === null || listing.deposit === undefined ? null : listing.deposit.toString(),
    minimumRentalPeriod: listing.minimumRentalPeriod ?? null,
    operatorIncluded: Boolean(listing.operatorIncluded),
    fuelIncluded: Boolean(listing.fuelIncluded),
    transportIncluded: Boolean(listing.transportIncluded),
    availabilityStart: listing.availabilityStart ? listing.availabilityStart.toISOString() : null,
    availabilityEnd: listing.availabilityEnd ? listing.availabilityEnd.toISOString() : null,
    auction: listing.auctions?.[0] ? {
      id: listing.auctions[0].id,
      startPrice: listing.auctions[0].startPrice.toString(),
      reservePrice: listing.auctions[0].reservePrice === null ? null : listing.auctions[0].reservePrice.toString(),
      minIncrement: listing.auctions[0].minIncrement.toString(),
      startDate: listing.auctions[0].startDate.toISOString(),
      endDate: listing.auctions[0].endDate.toISOString(),
      status: listing.auctions[0].status,
    } : null,
    productId: listing.productId ?? "",
    productCanonicalName: listing.product?.canonicalName ?? "",
    images: (Array.isArray(listing.images) ? listing.images : []).map((i) => ({
      id: i.id,
      url: i.url,
      alt: i.alt,
      isPrimary: i.isPrimary,
      sortOrder: i.sortOrder,
    })),
    attributeValues: (Array.isArray(listing.attributeValues) ? listing.attributeValues : []).map((av) => ({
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
  };

  return <ListingEditForm initial={initial} mode="admin" />;
}
