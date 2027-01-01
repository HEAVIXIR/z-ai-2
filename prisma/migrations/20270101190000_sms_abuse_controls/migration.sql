CREATE TABLE "SmsAbuseCounter" (
  "key" TEXT NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 0,
  "resetAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SmsAbuseCounter_pkey" PRIMARY KEY ("key")
);

CREATE INDEX "SmsAbuseCounter_resetAt_idx" ON "SmsAbuseCounter"("resetAt");
