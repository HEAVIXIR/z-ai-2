import {
  FREE_LISTING_IMAGE_POLICY,
  type ListingImagePolicy,
} from "@/lib/listing-image-policy-shared";
import { resolveSubscriptionEntitlements } from "@/lib/subscriptions/entitlements";

/**
 * Resolve listing/media quotas from server-side subscription entitlements.
 * Client-provided plan names and quota values are never trusted.
 * BASIC/inactive/expired/unknown subscriptions receive the free policy.
 */
export async function getListingImagePolicy(userId: string): Promise<ListingImagePolicy> {
  const entitlements = await resolveSubscriptionEntitlements(userId);
  if (!entitlements.active) return FREE_LISTING_IMAGE_POLICY;

  const planCode = entitlements.planCode.trim().toUpperCase();
  if (planCode !== "PRO" && planCode !== "PREMIUM") return FREE_LISTING_IMAGE_POLICY;

  const tier: ListingImagePolicy["tier"] = planCode === "PREMIUM" ? "PREMIUM" : "PRO";
  const fallbackMaxImages = tier === "PREMIUM" ? 8 : 8;
  const fallbackMaxListings = tier === "PREMIUM" ? 20 : 10;
  const fallbackBytes = 2 * 1024 * 1024;
  const dynamicByteFeature = entitlements.features.find(
    (feature) => feature.key === "listing.image.maxBytes" && feature.type === "INTEGER",
  );
  const dynamicByteLimit = typeof dynamicByteFeature?.value === "number" && Number.isSafeInteger(dynamicByteFeature.value)
    ? dynamicByteFeature.value
    : fallbackBytes;

  return {
    tier,
    maxImages: Math.max(0, entitlements.maxImages || fallbackMaxImages),
    maxListings: Math.max(0, entitlements.maxListings || fallbackMaxListings),
    // Existing tier caps remain safety ceilings. Dynamic feature values can
    // tighten the byte cap, but cannot increase it above the approved 2 MiB.
    maxImageBytes: Math.min(fallbackBytes, Math.max(1, dynamicByteLimit)),
  };
}
