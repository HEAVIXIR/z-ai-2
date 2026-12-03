import {
  FREE_LISTING_IMAGE_POLICY,
  type ListingImagePolicy,
} from "@/lib/listing-image-policy-shared";
import { resolveSubscriptionEntitlements } from "@/lib/subscriptions/entitlements";

/**
 * Resolve listing/media quotas from server-side subscription entitlements.
 * Client-provided plan names and quota values are never trusted.
 * BASIC/inactive/expired subscriptions receive the free policy.
 * Custom active plans are supported and use their configured numeric quotas.
 */
export async function getListingImagePolicy(userId: string): Promise<ListingImagePolicy> {
  const entitlements = await resolveSubscriptionEntitlements(userId);
  if (!entitlements.active) return FREE_LISTING_IMAGE_POLICY;

  const planCode = entitlements.planCode.trim().toUpperCase();
  if (!planCode || planCode === "BASIC") return FREE_LISTING_IMAGE_POLICY;

  // ListingImagePolicy's tier is a legacy UI label; quotas are the source
  // of truth. Custom plan codes are represented as PRO without changing limits.
  const tier: ListingImagePolicy["tier"] = planCode === "PREMIUM" ? "PREMIUM" : "PRO";
  const fallbackMaxImages = 8;
  const fallbackMaxListings = planCode === "PRO" ? 10 : planCode === "PREMIUM" ? 20 : 0;
  const fallbackBytes = 2 * 1024 * 1024;
  const dynamicByteFeature = entitlements.features.find(
    (feature) => feature.key === "listing.image.maxBytes" && feature.type === "INTEGER",
  );
  const dynamicByteLimit =
    typeof dynamicByteFeature?.value === "number" && Number.isSafeInteger(dynamicByteFeature.value)
      ? dynamicByteFeature.value
      : fallbackBytes;

  return {
    tier,
    // Preserve intentional zero limits. Fallbacks are only for missing/null
    // catalog values; entitlements currently normalizes null to legacy defaults.
    maxImages: Math.max(0, entitlements.maxImages ?? fallbackMaxImages),
    maxListings: Math.max(0, entitlements.maxListings ?? fallbackMaxListings),
    // 2 MiB remains a safety ceiling; admin-managed feature can lower it.
    maxImageBytes: Math.min(fallbackBytes, Math.max(1, dynamicByteLimit)),
  };
}
