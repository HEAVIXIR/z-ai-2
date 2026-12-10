export type ListingImageTier = "FREE" | "PRO" | "PREMIUM";

export interface ListingImagePolicy {
  tier: ListingImageTier;
  maxImages: number;
  maxImageBytes: number;
  /** Maximum simultaneously active supply listings for this plan. */
  maxListings: number;
  monthlyOrdinaryListings: number;
  monthlyFeaturedListings: number;
}

export const FREE_LISTING_IMAGE_POLICY: ListingImagePolicy = {
  tier: "FREE",
  maxImages: 4,
  maxImageBytes: 1 * 1024 * 1024,
  maxListings: 4,
  monthlyOrdinaryListings: 2,
  monthlyFeaturedListings: 0,
};

export const PRO_LISTING_IMAGE_POLICY: ListingImagePolicy = {
  tier: "PRO",
  maxImages: 8,
  maxImageBytes: 2 * 1024 * 1024,
  maxListings: 10,
  monthlyOrdinaryListings: 2,
  monthlyFeaturedListings: 4,
};

export const PREMIUM_LISTING_IMAGE_POLICY: ListingImagePolicy = {
  tier: "PREMIUM",
  maxImages: 8,
  maxImageBytes: 2 * 1024 * 1024,
  maxListings: 20,
  monthlyOrdinaryListings: 4,
  monthlyFeaturedListings: 8,
};
