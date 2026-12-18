-- Private auction invitations and sealed-bid controls.
-- Idempotent DDL supports a reviewed reconciliation when Preview schema objects
-- exist without their corresponding _prisma_migrations ledger entry.
ALTER TABLE "Auction"
  ADD COLUMN IF NOT EXISTS "visibility" TEXT NOT NULL DEFAULT 'PUBLIC';

ALTER TABLE "Auction"
  ADD COLUMN IF NOT EXISTS "sealedBids" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "Auction"
  ADD COLUMN IF NOT EXISTS "sellerDecision" TEXT NOT NULL DEFAULT 'PENDING';

ALTER TABLE "Auction"
  ADD COLUMN IF NOT EXISTS "sellerDecisionAt" TIMESTAMP(3);

ALTER TABLE "Auction"
  ADD COLUMN IF NOT EXISTS "sellerDecisionById" TEXT;

CREATE INDEX IF NOT EXISTS "Auction_visibility_status_endDate_idx"
  ON "Auction"("visibility", "status", "endDate");

CREATE TABLE IF NOT EXISTS "AuctionInvite" (
  "id" TEXT NOT NULL,
  "auctionId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "companyId" TEXT,
  "invitedById" TEXT,
  "status" TEXT NOT NULL DEFAULT 'INVITED',
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "respondedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuctionInvite_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AuctionInvite_auctionId_userId_key"
  ON "AuctionInvite"("auctionId", "userId");
CREATE INDEX IF NOT EXISTS "AuctionInvite_userId_status_expiresAt_idx"
  ON "AuctionInvite"("userId", "status", "expiresAt");
CREATE INDEX IF NOT EXISTS "AuctionInvite_auctionId_status_idx"
  ON "AuctionInvite"("auctionId", "status");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'AuctionInvite_pkey'
      AND conrelid = '"AuctionInvite"'::regclass
  ) THEN
    ALTER TABLE "AuctionInvite"
      ADD CONSTRAINT "AuctionInvite_pkey" PRIMARY KEY ("id");
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'AuctionInvite_auctionId_fkey'
      AND conrelid = '"AuctionInvite"'::regclass
  ) THEN
    ALTER TABLE "AuctionInvite"
      ADD CONSTRAINT "AuctionInvite_auctionId_fkey"
      FOREIGN KEY ("auctionId") REFERENCES "Auction"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'AuctionInvite_userId_fkey'
      AND conrelid = '"AuctionInvite"'::regclass
  ) THEN
    ALTER TABLE "AuctionInvite"
      ADD CONSTRAINT "AuctionInvite_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'AuctionInvite_companyId_fkey'
      AND conrelid = '"AuctionInvite"'::regclass
  ) THEN
    ALTER TABLE "AuctionInvite"
      ADD CONSTRAINT "AuctionInvite_companyId_fkey"
      FOREIGN KEY ("companyId") REFERENCES "Company"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
