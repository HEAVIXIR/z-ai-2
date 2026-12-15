import { addOneCalendarMonth } from "@/lib/listing-featured-expiry";

export const FEATURED_LISTING_PRICE_TOMAN = 100_000n;
export const FEATURED_LISTING_DURATION_MONTHS = 1;

/**
 * Activate a one-time paid promotion after a verified manual or gateway
 * payment. This must be called inside the same transaction that marks the
 * Payment as PAID, so a failed listing update cannot leave a paid row without
 * the purchased entitlement.
 */
export async function activateFeaturedListing(
  tx: any,
  payment: {
    type: string;
    userId: string;
    listingId: string | null;
    amount: bigint;
    currency: string;
  },
  now = new Date(),
) {
  if (
    payment.type !== "FEATURED_LISTING" ||
    payment.amount !== FEATURED_LISTING_PRICE_TOMAN ||
    payment.currency !== "IRT" ||
    !payment.listingId
  ) {
    throw new Error("Featured listing payment snapshot is invalid");
  }

  const listing = await tx.listing.findFirst({
    where: { id: payment.listingId, sellerId: payment.userId },
    select: { id: true, status: true, featured: true, featuredUntil: true, featuredSource: true },
  });
  if (!listing) {
    throw new Error("The paid listing does not belong to the payment owner");
  }

  if (listing.featured && !listing.featuredUntil) {
    throw new Error("This listing already has a paid or admin-granted promotion awaiting publication");
  }

  const anchor =
    listing.featuredUntil && listing.featuredUntil.getTime() > now.getTime()
      ? listing.featuredUntil
      : now;
  const featuredUntil = listing.status === "PUBLISHED" ? addOneCalendarMonth(anchor) : null;

  return tx.listing.update({
    where: { id: listing.id },
    data: {
      featured: true,
      featuredUntil,
      featuredSource: "PURCHASE",
    },
    select: { id: true, featured: true, featuredUntil: true, featuredSource: true },
  });
}
