-- Additive Sell in 7 Days structured-attribute and Listing linkage.
-- Existing applications remain valid; both fields are nullable.
ALTER TABLE "SellIn7DaysApplication"
  ADD COLUMN "attributeValues" JSONB,
  ADD COLUMN "listingId" TEXT;

CREATE INDEX "SellIn7DaysApplication_listingId_idx"
  ON "SellIn7DaysApplication"("listingId");

ALTER TABLE "SellIn7DaysApplication"
  ADD CONSTRAINT "SellIn7DaysApplication_listingId_fkey"
  FOREIGN KEY ("listingId") REFERENCES "Listing"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
