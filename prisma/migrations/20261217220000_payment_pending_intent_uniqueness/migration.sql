-- Prevent concurrent checkout attempts from creating multiple pending
-- subscription intents per user or featured intents per listing.
-- Existing duplicates are not silently deleted or settled: migration stops
-- and requires explicit manual reconciliation before these indexes are added.

DO $$
BEGIN
  IF EXISTS (
    SELECT "userId"
    FROM "Payment"
    WHERE "type" = 'SUBSCRIPTION' AND "status" = 'PENDING'
    GROUP BY "userId"
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate pending subscription payments exist; reconcile them before applying this migration.';
  END IF;

  IF EXISTS (
    SELECT "userId", "listingId"
    FROM "Payment"
    WHERE "type" = 'FEATURED_LISTING'
      AND "status" = 'PENDING'
      AND "listingId" IS NOT NULL
    GROUP BY "userId", "listingId"
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate pending featured-listing payments exist; reconcile them before applying this migration.';
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "Payment_one_pending_subscription_per_user"
  ON "Payment" ("userId")
  WHERE "type" = 'SUBSCRIPTION' AND "status" = 'PENDING';

CREATE UNIQUE INDEX IF NOT EXISTS "Payment_one_pending_featured_per_listing"
  ON "Payment" ("userId", "listingId")
  WHERE "type" = 'FEATURED_LISTING'
    AND "status" = 'PENDING'
    AND "listingId" IS NOT NULL;
