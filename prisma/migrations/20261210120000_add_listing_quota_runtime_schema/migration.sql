-- Additive, idempotent migration for the monthly listing quota runtime.
-- Existing featured listings are preserved as legacy/admin placements.
-- No Payment, PremiumSubscription, or user rows are fabricated.

ALTER TABLE "Listing"
  ADD COLUMN IF NOT EXISTS "featuredUntil" TIMESTAMP(3);

ALTER TABLE "Listing"
  ADD COLUMN IF NOT EXISTS "featuredSource" TEXT NOT NULL DEFAULT 'NONE';

ALTER TABLE "SubscriptionPlan"
  ADD COLUMN IF NOT EXISTS "monthlyOrdinaryListings" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS "ListingQuotaUsage" (
  "id" TEXT NOT NULL,
  "sellerId" TEXT NOT NULL,
  "listingId" TEXT,
  "quotaType" TEXT NOT NULL,
  "periodStart" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ListingQuotaUsage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "ListingQuotaUsage_sellerId_periodStart_quotaType_idx"
  ON "ListingQuotaUsage"("sellerId", "periodStart", "quotaType");

CREATE INDEX IF NOT EXISTS "ListingQuotaUsage_listingId_idx"
  ON "ListingQuotaUsage"("listingId");

-- Preserve existing featured listings as admin/legacy placements.
UPDATE "Listing"
SET "featuredSource" = 'ADMIN'
WHERE "featured" = TRUE
  AND "featuredSource" = 'NONE';

-- Start quota accounting without granting extra ordinary listings during the
-- current calendar month. Legacy featured listings are not charged against a
-- new subscription's featured credits.
INSERT INTO "ListingQuotaUsage" (
  "id",
  "sellerId",
  "listingId",
  "quotaType",
  "periodStart",
  "createdAt"
)
SELECT
  gen_random_uuid()::text,
  listing."sellerId",
  listing."id",
  'ORDINARY',
  date_trunc('month', listing."createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'UTC',
  listing."createdAt"
FROM "Listing" AS listing
WHERE listing."sellerId" IS NOT NULL
  AND listing."featured" = FALSE
  AND listing."createdAt" >= date_trunc('month', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'
  AND listing."createdAt" < (
    date_trunc('month', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'
    + INTERVAL '1 month'
  )
  AND NOT EXISTS (
    SELECT 1
    FROM "ListingQuotaUsage" AS usage
    WHERE usage."listingId" = listing."id"
  );
