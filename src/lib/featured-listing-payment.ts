export const FEATURED_LISTING_PRICE_TOMAN = 100_000;

export type FeaturedListingDecision = {
  requiresPayment: boolean;
  consumesSubscriptionCredit: boolean;
};

/**
 * Resolve one listing's featured entitlement from server-derived quota data.
 * Admin quota exemption never implies a paid subscription or a checkout.
 */
export function resolveFeaturedListingDecision(input: {
  wantsFeatured: boolean;
  isQuotaExempt: boolean;
  featuredRemaining: number;
}): FeaturedListingDecision {
  if (!input.wantsFeatured || input.isQuotaExempt) {
    return { requiresPayment: false, consumesSubscriptionCredit: false };
  }
  if (input.featuredRemaining > 0) {
    return { requiresPayment: false, consumesSubscriptionCredit: true };
  }
  return { requiresPayment: true, consumesSubscriptionCredit: false };
}
