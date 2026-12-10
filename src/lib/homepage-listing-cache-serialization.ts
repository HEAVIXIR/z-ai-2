export type HomepageListingCacheInput<T extends { price: bigint | null }> = T;

export type HomepageListingCacheOutput<T extends { price: bigint | null }> =
  Omit<T, "price"> & { price: string | null };

/**
 * Next.js unstable_cache serializes values through JSON. Native BigInt values
 * cannot be JSON.stringify'd, so convert listing prices to decimal strings
 * before a Prisma result enters the cache.
 */
export function serializeHomepageListingForCache<T extends { price: bigint | null }>(
  listing: T,
): HomepageListingCacheOutput<T> {
  return {
    ...listing,
    price: listing.price === null ? null : listing.price.toString(),
  };
}
