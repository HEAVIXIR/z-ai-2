-- Additive monthly listing quota ledger and one-calendar-month featured expiry.
-- Usage rows intentionally survive listing deletion so deleting an ad cannot refund quota.

ALTER TABLE "SubscriptionPlan"
  ADD COLUMN "monthlyOrdinaryListings" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "Listing"
  ADD COLUMN "featuredUntil" TIMESTAMP(3),
  ADD COLUMN "featuredSource" TEXT NOT NULL DEFAULT 'NONE';

CREATE TABLE "ListingQuotaUsage" (
  "id" TEXT NOT NULL,
  "sellerId" TEXT NOT NULL,
  "listingId" TEXT,
  "quotaType" TEXT NOT NULL,
  "periodStart" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ListingQuotaUsage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ListingQuotaUsage_sellerId_periodStart_quotaType_idx"
  ON "ListingQuotaUsage"("sellerId", "periodStart", "quotaType");

CREATE INDEX "ListingQuotaUsage_listingId_idx"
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
