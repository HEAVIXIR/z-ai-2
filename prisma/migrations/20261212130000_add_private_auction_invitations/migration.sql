ALTER TABLE "Auction"
  ADD COLUMN "visibility" TEXT NOT NULL DEFAULT 'PUBLIC',
  ADD COLUMN "sealedBids" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "sellerDecision" TEXT NOT NULL DEFAULT 'PENDING',
  ADD COLUMN "sellerDecisionAt" TIMESTAMP(3),
  ADD COLUMN "sellerDecisionById" TEXT;

CREATE INDEX "Auction_visibility_status_endDate_idx"
  ON "Auction"("visibility", "status", "endDate");

CREATE TABLE "AuctionInvite" (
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

CREATE UNIQUE INDEX "AuctionInvite_auctionId_userId_key"
  ON "AuctionInvite"("auctionId", "userId");
CREATE INDEX "AuctionInvite_userId_status_expiresAt_idx"
  ON "AuctionInvite"("userId", "status", "expiresAt");
CREATE INDEX "AuctionInvite_auctionId_status_idx"
  ON "AuctionInvite"("auctionId", "status");

ALTER TABLE "AuctionInvite"
  ADD CONSTRAINT "AuctionInvite_auctionId_fkey"
  FOREIGN KEY ("auctionId") REFERENCES "Auction"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuctionInvite"
  ADD CONSTRAINT "AuctionInvite_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuctionInvite"
  ADD CONSTRAINT "AuctionInvite_companyId_fkey"
  FOREIGN KEY ("companyId") REFERENCES "Company"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
