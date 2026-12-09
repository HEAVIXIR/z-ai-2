type PrismaSchemaErrorLike = {
  code?: unknown;
  message?: unknown;
  meta?: { table?: unknown; column?: unknown; modelName?: unknown };
};

/**
 * Detect only the known, not-yet-applied monthly listing quota schema.
 * This lets public APIs fail with a stable 503 instead of leaking a Prisma
 * P2021/P2022 as an opaque 500 while the Preview migration is pending.
 */
export function isListingQuotaSchemaUnavailable(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const candidate = error as PrismaSchemaErrorLike;
  const code = typeof candidate.code === "string" ? candidate.code : "";
  const detail = [
    typeof candidate.message === "string" ? candidate.message : "",
    typeof candidate.meta?.table === "string" ? candidate.meta.table : "",
    typeof candidate.meta?.column === "string" ? candidate.meta.column : "",
    typeof candidate.meta?.modelName === "string" ? candidate.meta.modelName : "",
  ].join(" ");

  if (code === "P2021") return /ListingQuotaUsage|SubscriptionPlan/i.test(detail);
  if (code === "P2022" || code === "42703") {
    return /monthlyOrdinaryListings|featuredCredits|featuredUntil|featuredSource/i.test(detail);
  }
  return false;
}
