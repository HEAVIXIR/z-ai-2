import { db } from "@/lib/db";
import { slugify } from "@/lib/api-helpers";
import { getAsset, attachAsset } from "@/lib/media-service";
import { validateListingAttributeValues } from "@/lib/listing-attributes";

export type Sell7ListingConversionResult = { listingId?: string; error?: string; status?: number };

/**
 * Convert a reviewed Sell7 application into the canonical Listing + ListingImage +
 * ListingAttributeValue records. DB creation/link is atomic; B2 attachment is
 * resumable/idempotent because external object copies cannot join a SQL transaction.
 */
export async function createOrResumeSell7Listing(app: any, adminId: string): Promise<Sell7ListingConversionResult> {
  if (app.status !== "VALUATION_DONE" && !app.listingId) return { error: "تبدیل کمپین به آگهی فقط پس از تکمیل کارشناسی و ارزش‌گذاری مجاز است.", status: 409 };
  if (!app.prepaymentPaid) return { error: "پیش‌پرداخت کمپین هنوز توسط مدیر تأیید نشده است.", status: 409 };

  const assetIds = Array.isArray(app.mediaAssetIds)
    ? app.mediaAssetIds.filter((id: unknown): id is string => typeof id === "string" && /^[a-f0-9]{24}$/.test(id)).slice(0, 8)
    : [];
  if (assetIds.length < 3 || new Set(assetIds).size !== assetIds.length) return { error: "برای ایجاد آگهی، حداقل ۳ تصویر معتبر دستگاه لازم است.", status: 422 };

  const grant = await db.sellIn7DaysUploadGrant.findUnique({ where: { applicationId: app.id }, select: { id: true } });
  if (!grant) return { error: "مجوز رسانهٔ کمپین یافت نشد؛ اتصال امن تصاویر قابل تأیید نیست.", status: 409 };
  const assets = await Promise.all(assetIds.map((assetId: string) => getAsset(assetId)));
  if (assets.some((asset) => {
    if (!asset || asset.size <= 0 || asset.size > 500_000) return true;
    const stagedForGrant = asset.status === "STAGED" && asset.visibility === "PRIVATE" && asset.uploadedBy === grant.id && asset.entityType === "SellIn7DaysUploadGrant" && asset.entityId === grant.id && asset.relativePath.includes("/staging/");
    const alreadyAttachedToListing = Boolean(app.listingId) && asset.status === "ATTACHED" && asset.entityType === "Listing" && asset.entityId === app.listingId;
    return !stagedForGrant && !alreadyAttachedToListing;
  })) {
    return { error: "یکی از تصاویر کمپین دیگر در وضعیت staging خصوصی یا اتصال امن به همین آگهی معتبر نیست.", status: 409 };
  }

  const seller = await db.user.findFirst({ where: { mobile: app.sellerMobile, status: "ACTIVE" }, select: { id: true, companyId: true } });
  if (!seller) return { error: "برای فروشنده با این شماره موبایل حساب فعال HEAVIX پیدا نشد؛ ابتدا حساب فروشنده را به درخواست متصل کنید.", status: 409 };

  const rawAttributes = Array.isArray(app.attributeValues) ? app.attributeValues : [];
  const validation = await validateListingAttributeValues(db, { categoryId: app.categoryId, modelId: null }, rawAttributes, true, true);
  if (!validation.ok) return { error: validation.error || "مشخصات فنی کمپین معتبر نیست.", status: 422 };

  let listing;
  try {
    listing = await db.$transaction(async (tx) => {
      const current = await tx.sellIn7DaysApplication.findUnique({ where: { id: app.id }, select: { listingId: true } });
      if (current?.listingId) {
        const linked = await tx.listing.findUnique({ where: { id: current.listingId } });
        if (!linked) throw new Error("SELL7_LINKED_LISTING_MISSING");
        return linked;
      }
      const baseSlug = slugify(app.deviceName) || ("sell7-" + app.trackingCode.toLowerCase());
      let slug = baseSlug;
      let suffix = 1;
      while (await tx.listing.findUnique({ where: { slug }, select: { id: true } })) slug = baseSlug + "-" + suffix++;
      const created = await tx.listing.create({ data: {
        slug, title: app.deviceName, description: app.description,
        price: app.valuationPrice ?? app.expectedPrice,
        priceType: app.valuationPrice || app.expectedPrice ? "FIXED" : "NEGOTIABLE",
        listingType: "SALE", condition: app.condition, province: app.province, city: app.city,
        year: app.year, workingHours: app.workingHours, status: "PENDING_REVIEW",
        featured: false, verified: false, showInLatest: false,
        sellerPhone: app.sellerMobile, sellerName: app.sellerName, sellerId: seller.id, companyId: seller.companyId,
        brandId: app.brandId, categoryId: app.categoryId, modelName: app.modelName,
      } });
      const linked = await tx.sellIn7DaysApplication.updateMany({ where: { id: app.id, listingId: null }, data: { listingId: created.id } });
      if (linked.count !== 1) throw new Error("SELL7_LISTING_LINK_RACE");
      return created;
    });
  } catch {
    return { error: "ساخت آگهی یا اتصال اتمیک آن به درخواست کمپین ناموفق بود.", status: 503 };
  }

  // B2 sidecar operations are external to PostgreSQL. The canonical link is
  // persisted first so retries resume against the same Listing ID.
  for (let index = 0; index < assetIds.length; index += 1) {
    const attached = await attachAsset(assetIds[index], "Listing", listing.id, adminId, "ADMIN");
    if (!attached.ok || !attached.asset) {
      return { listingId: listing.id, error: attached.error || "اتصال تصویر به آگهی در B2 ناموفق بود؛ عملیات قابل تکرار است.", status: 503 };
    }
    const imageExists = await db.listingImage.findFirst({ where: { listingId: listing.id, url: attached.asset.url }, select: { id: true } });
    if (!imageExists) {
      await db.listingImage.create({ data: { listingId: listing.id, url: attached.asset.url, alt: attached.asset.altText || app.deviceName, isPrimary: index === 0, sortOrder: index } });
    }
  }

  if (validation.values.length) {
    await db.listingAttributeValue.createMany({
      data: validation.values.map((value) => ({
        listingId: listing.id, attributeId: value.attributeId, textValue: value.textValue,
        numberValue: value.numberValue, booleanValue: value.booleanValue, dateValue: value.dateValue,
        optionId: value.optionId, unit: value.unit, sourceType: "SELLER_INPUT",
      })),
      skipDuplicates: true,
    });
  }

  return { listingId: listing.id };
}