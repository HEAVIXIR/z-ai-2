-- Additive monthly listing quota ledger and one-calendar-month featured expiry.
-- Usage rows intentionally survive listing deletion so deleting an ad cannot refund quota.
-- IF NOT EXISTS is intentional: an earlier Preview-only preflight may have applied
-- this additive schema before Prisma recorded the migration. Keep this migration
-- safe to reconcile on that Preview while preserving all existing data.

ALTER TABLE "SubscriptionPlan"
  ADD COLUMN IF NOT EXISTS "monthlyOrdinaryListings" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "Listing"
  ADD COLUMN IF NOT EXISTS "featuredUntil" TIMESTAMP(3);

ALTER TABLE "Listing"
  ADD COLUMN IF NOT EXISTS "featuredSource" TEXT NOT NULL DEFAULT 'NONE';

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

-- Apply the agreed quotas to existing standard plans without changing
-- any admin-managed price, image limit, feature flag, or support setting.
UPDATE "SubscriptionPlan"
SET "monthlyOrdinaryListings" = CASE "code"
  WHEN 'BASIC' THEN 2
  WHEN 'PRO' THEN 2
  WHEN 'PREMIUM' THEN 4
  ELSE "monthlyOrdinaryListings"
END
WHERE "code" IN ('BASIC', 'PRO', 'PREMIUM');

UPDATE "SubscriptionPlan"
SET "featuredCredits" = CASE "code"
  WHEN 'BASIC' THEN 0
  WHEN 'PRO' THEN 4
  WHEN 'PREMIUM' THEN 8
  ELSE "featuredCredits"
END
WHERE "code" IN ('BASIC', 'PRO', 'PREMIUM');
