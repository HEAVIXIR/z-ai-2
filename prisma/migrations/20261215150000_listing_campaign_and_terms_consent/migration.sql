-- Additive consent fields for supply listings and demand requests. Existing records remain unchanged; campaign opt-in defaults to false.
ALTER TABLE "Listing"
  ADD COLUMN IF NOT EXISTS "sellIn7DaysOptIn" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "termsAcceptedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "termsVersion" TEXT;

CREATE INDEX IF NOT EXISTS "Listing_sellIn7DaysOptIn_idx"
  ON "Listing"("sellIn7DaysOptIn");

ALTER TABLE "BuyRequest"
  ADD COLUMN IF NOT EXISTS "termsAcceptedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "termsVersion" TEXT;
