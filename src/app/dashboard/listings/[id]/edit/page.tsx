// @ts-nocheck — HEAVIX Legacy: Owner=Migration, Scope=OldAdmin, Ticket=STEP-14.6-LEGACY
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import ListingEditForm from "@/app/admin/listings/[id]/edit/ListingEditForm";
import Link from "next/link";

export const dynamic = "force-dynamic";

interface Args {
  params: Promise<{ id: string }>;
}

/* ─────────────────────────────────────────────────────────────
   /dashboard/listings/[id]/edit — seller's own listing editor.
   Reuses the same ListingEditForm (mode="seller") which posts
   to /api/listings/[id] (ownership-checked).
───────────────────────────────────────────────────────────── */
export default async function SellerListingEditPage({ params }: Args) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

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
  let listing: any = null;
  try {
    listing = await db.listing.findUnique({ where: { id }, include: fullInclude });
  } catch (fullErr: any) {
    if (!isSchemaCompatibilityError(fullErr)) throw fullErr;
    try {
      listing = await db.listing.findUnique({ where: { id }, include: legacyInclude });
    } catch (legacyErr: any) {
      if (!isSchemaCompatibilityError(legacyErr)) throw legacyErr;
      // Last-resort compatibility path: keep the seller's core listing and
      // image manager available even if optional attribute tables lag behind.
      listing = await db.listing.findUnique({ where: { id }, include: minimalInclude });
    }
  }

  if (!listing) notFound();
  if (listing.sellerId !== user.id) {
    // Not the owner — forbid.
    notFound();
  }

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
    // P1-5/6 — new fields (additive)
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
    images: (listing.images ?? []).map((i) => ({
      id: i.id,
      url: i.url,
      alt: i.alt,
      isPrimary: i.isPrimary,
      sortOrder: i.sortOrder,
    })),
    attributeValues: (listing.attributeValues ?? []).filter((av) => av.attribute).map((av) => ({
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

  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-900">
      <div className="mx-auto max-w-7xl p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg font-bold">ویرایش آگهی</h1>
          <Link href={`/dashboard/listings/${listing.id}/preview`} className="rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-zinc-50">پیش‌نمایش آگهی</Link>
        </div>
        <ListingEditForm initial={initial} mode="seller" />
      </div>
    </div>
  );
}
