import { describe, expect, it } from "vitest";
import {
  FEATURED_LISTING_PRICE_TOMAN,
  resolveFeaturedListingDecision,
} from "@/lib/featured-listing-payment";

describe("featured listing payment decision", () => {
  it("uses a remaining PRO or PREMIUM featured credit", () => {
    expect(resolveFeaturedListingDecision({
      wantsFeatured: true, isQuotaExempt: false, featuredRemaining: 2,
    })).toEqual({ requiresPayment: false, consumesSubscriptionCredit: true });
  });

  it("requires a one-off 100,000 Toman payment when no featured credit remains", () => {
    expect(resolveFeaturedListingDecision({
      wantsFeatured: true, isQuotaExempt: false, featuredRemaining: 0,
    })).toEqual({ requiresPayment: true, consumesSubscriptionCredit: false });
    expect(FEATURED_LISTING_PRICE_TOMAN).toBe(100_000);
  });

  it("does not charge ordinary listings or quota-exempt administrators", () => {
    expect(resolveFeaturedListingDecision({
      wantsFeatured: false, isQuotaExempt: false, featuredRemaining: 0,
    })).toEqual({ requiresPayment: false, consumesSubscriptionCredit: false });
    expect(resolveFeaturedListingDecision({
      wantsFeatured: true, isQuotaExempt: true, featuredRemaining: 0,
    })).toEqual({ requiresPayment: false, consumesSubscriptionCredit: false });
  });
});
