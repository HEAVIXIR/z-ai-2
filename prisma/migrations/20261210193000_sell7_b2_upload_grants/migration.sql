-- Private, short-lived capability grants for anonymous Sell in 7 Days B2 uploads.
-- Existing applications remain valid; mediaAssetIds is nullable and grants are additive.
-- All DDL is idempotent so an interrupted Preview rollout can be reconciled safely.
ALTER TABLE "SellIn7DaysApplication"
  ADD COLUMN IF NOT EXISTS "mediaAssetIds" JSONB;

CREATE TABLE IF NOT EXISTS "SellIn7DaysUploadGrant" (
  "id" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "maxUploads" INTEGER NOT NULL DEFAULT 8,
  "uploadCount" INTEGER NOT NULL DEFAULT 0,
  "applicationId" TEXT,
  "consumedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SellIn7DaysUploadGrant_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "SellIn7DaysUploadGrant_tokenHash_key"
  ON "SellIn7DaysUploadGrant"("tokenHash");

CREATE UNIQUE INDEX IF NOT EXISTS "SellIn7DaysUploadGrant_applicationId_key"
  ON "SellIn7DaysUploadGrant"("applicationId");

CREATE INDEX IF NOT EXISTS "SellIn7DaysUploadGrant_expiresAt_consumedAt_idx"
  ON "SellIn7DaysUploadGrant"("expiresAt", "consumedAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'SellIn7DaysUploadGrant_pkey'
      AND conrelid = '"SellIn7DaysUploadGrant"'::regclass
  ) THEN
    ALTER TABLE "SellIn7DaysUploadGrant"
      ADD CONSTRAINT "SellIn7DaysUploadGrant_pkey" PRIMARY KEY ("id");
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'SellIn7DaysUploadGrant_applicationId_fkey'
      AND conrelid = '"SellIn7DaysUploadGrant"'::regclass
  ) THEN
    ALTER TABLE "SellIn7DaysUploadGrant"
      ADD CONSTRAINT "SellIn7DaysUploadGrant_applicationId_fkey"
      FOREIGN KEY ("applicationId") REFERENCES "SellIn7DaysApplication"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
