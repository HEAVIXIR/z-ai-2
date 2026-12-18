-- Additive, idempotent Sell in 7 Days structured-attribute and Listing linkage.
-- Existing applications remain valid; both fields are nullable. Preview may
-- already contain these objects even when the migration ledger does not.
ALTER TABLE "SellIn7DaysApplication"
  ADD COLUMN IF NOT EXISTS "attributeValues" JSONB;

ALTER TABLE "SellIn7DaysApplication"
  ADD COLUMN IF NOT EXISTS "listingId" TEXT;

CREATE INDEX IF NOT EXISTS "SellIn7DaysApplication_listingId_idx"
  ON "SellIn7DaysApplication"("listingId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'SellIn7DaysApplication_listingId_fkey'
      AND conrelid = '"SellIn7DaysApplication"'::regclass
  ) THEN
    ALTER TABLE "SellIn7DaysApplication"
      ADD CONSTRAINT "SellIn7DaysApplication_listingId_fkey"
      FOREIGN KEY ("listingId") REFERENCES "Listing"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
