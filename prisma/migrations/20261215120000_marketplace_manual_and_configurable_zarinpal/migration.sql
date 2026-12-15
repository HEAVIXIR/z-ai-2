-- Marketplace listing subscription checkout: additive only.
-- Existing listings, payments, and SubscriptionPlan values are preserved.
ALTER TABLE "SiteSettings"
  ADD COLUMN IF NOT EXISTS "manualPaymentEnabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "manualPaymentCardNumber" TEXT,
  ADD COLUMN IF NOT EXISTS "manualPaymentCardholder" TEXT,
  ADD COLUMN IF NOT EXISTS "zarinpalEnabled" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "zarinpalMerchantIdEncrypted" TEXT,
  ADD COLUMN IF NOT EXISTS "zarinpalConfiguredAt" TIMESTAMP(3);

ALTER TABLE "Payment"
  ADD COLUMN IF NOT EXISTS "listingId" TEXT,
  ADD COLUMN IF NOT EXISTS "planCode" TEXT,
  ADD COLUMN IF NOT EXISTS "billingPeriod" TEXT,
  ADD COLUMN IF NOT EXISTS "receiptUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "receiptSubmittedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "reviewedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "reviewedBy" TEXT,
  ADD COLUMN IF NOT EXISTS "rejectionReason" TEXT,
  ADD COLUMN IF NOT EXISTS "manualCardNumberSnapshot" TEXT,
  ADD COLUMN IF NOT EXISTS "manualCardholderSnapshot" TEXT;

CREATE INDEX IF NOT EXISTS "Payment_listingId_status_idx" ON "Payment"("listingId", "status");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Payment_listingId_fkey'
  ) THEN
    ALTER TABLE "Payment"
      ADD CONSTRAINT "Payment_listingId_fkey"
      FOREIGN KEY ("listingId") REFERENCES "Listing"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
