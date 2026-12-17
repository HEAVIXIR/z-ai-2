import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("HEAVIX monthly listing quota enforcement contract", () => {
  const schema = readFileSync("prisma/schema.prisma", "utf8");
  const previewSchema = readFileSync("prisma/preview-schema.prisma", "utf8");
  const seed = readFileSync("prisma/seed-phase6-7-automation-monetization.ts", "utf8");
  const createRoute = readFileSync("src/app/api/listings/route.ts", "utf8");
  const policyInput = readFileSync("src/lib/admin/subscription-plan-input.ts", "utf8");
  const entitlementPolicy = readFileSync("src/lib/listing-image-policy.ts", "utf8");
  const migration = readFileSync("prisma/migrations/20261208190000_monthly_listing_quotas_and_featured_expiry/migration.sql", "utf8");
  const adminListingRoute = readFileSync("src/app/api/admin/listings/[id]/route.ts", "utf8");
  const publicPlansRoute = readFileSync("src/app/api/subscription-plans/route.ts", "utf8");
  const listingWizard = readFileSync("src/app/listings/new/NewListingWizard.tsx", "utf8");
  const listingDetail = readFileSync("src/app/listings/[slug]/page.tsx", "utf8");

  it("sets the agreed monthly quotas without changing the existing active listing caps", () => {
    expect(seed).toContain("monthlyOrdinaryListings: 2");
    expect(seed).toContain("monthlyOrdinaryListings: 4");
    expect(seed).toContain("featuredCredits: 4");
    expect(seed).toContain("featuredCredits: 8");
    expect(seed).toContain("maxListings: 4");
    expect(seed).toContain("maxListings: 10");
    expect(seed).toContain("maxListings: 20");
  });

  it("keeps plan quotas editable in the admin plan API", () => {
    expect(policyInput).toContain('"monthlyOrdinaryListings"');
    expect(entitlementPolicy).toContain('where: { code: "BASIC" }');
    expect(entitlementPolicy).toContain("monthlyOrdinaryListings: Math.max(0, Number(basicPlan.monthlyOrdinaryListings))");
    expect(schema).toContain("monthlyOrdinaryListings Int");
    expect(previewSchema).toContain("monthlyOrdinaryListings Int");
  });

  it("updates only quota fields on existing admin-managed plans", () => {
    expect(seed).toContain("monthlyOrdinaryListings: plan.monthlyOrdinaryListings");
    expect(seed).toContain("featuredCredits: plan.featuredCredits");
    expect(seed).not.toContain('where: { code: plan.code }, data: plan as any');
    expect(migration).toContain("WHEN 'PRO' THEN 2");
    expect(migration).toContain("WHEN 'PRO' THEN 2");
    expect(migration).toContain("WHEN 'PREMIUM' THEN 4");
    expect(migration).not.toContain('SET "featuredCredits"');
  });

  it("shows the live plan quotas in public plan selection", () => {
    expect(publicPlansRoute).toContain("monthlyOrdinaryListings: true");
    expect(publicPlansRoute).toContain("featuredCredits: true");
    expect(listingWizard).toContain('fetch("/api/listings/quota"');
    expect(listingWizard).toContain("آگهی پایه");
    expect(listingWizard).toContain("ویژه‌سازی همین آگهی");
    expect(listingWizard).not.toContain('fetch("/api/subscription-plans"');
    expect(listingDetail).toContain("featuredUntil: true");
    expect(listingDetail).toContain("listing.featuredUntil.getTime() > Date.now()");
  });

  it("uses a durable quota ledger that is not cascaded when an ad is deleted", () => {
    expect(schema).toContain("model ListingQuotaUsage");
    expect(previewSchema).toContain("model ListingQuotaUsage");
    expect(migration).toContain('CREATE TABLE IF NOT EXISTS "ListingQuotaUsage"');
    expect(migration).toContain("Usage rows intentionally survive listing deletion");
  });

  it("keeps the initial quota migration idempotent for safe Preview reconciliation", () => {
    expect(migration).toContain('ADD COLUMN IF NOT EXISTS "monthlyOrdinaryListings"');
    expect(migration).toContain('ADD COLUMN IF NOT EXISTS "featuredUntil"');
    expect(migration).toContain('ADD COLUMN IF NOT EXISTS "featuredSource"');
    expect(migration).toContain('CREATE TABLE IF NOT EXISTS "ListingQuotaUsage"');
    expect(migration).toContain('CREATE INDEX IF NOT EXISTS "ListingQuotaUsage_sellerId_periodStart_quotaType_idx"');
    expect(migration).toContain('CREATE INDEX IF NOT EXISTS "ListingQuotaUsage_listingId_idx"');
    expect(migration).toContain('AND "monthlyOrdinaryListings" = 0');
    expect(migration).not.toContain('SET "featuredCredits"');
  });

  it("surfaces an unapplied quota schema as a stable 503 instead of a generic 500", () => {
    const quotaRoute = readFileSync("src/app/api/listings/quota/route.ts", "utf8");
    expect(quotaRoute).toContain("isListingQuotaSchemaUnavailable");
    expect(quotaRoute).toContain("LISTING_QUOTA_SCHEMA_UNAVAILABLE");
    expect(createRoute).toContain("isListingQuotaSchemaUnavailable");
    expect(createRoute).toContain("LISTING_QUOTA_SCHEMA_UNAVAILABLE");
    expect(listingWizard).toContain("quotaError");
    expect(listingWizard).toContain("setQuotaRetryKey");
    // Quota loading failures are surfaced with a retry affordance in Step 8.
    // Do not pin this contract to an obsolete conditional around demand-vs-sale
    // submissions: the wizard now has a dedicated quota summary and retry UI.
    expect(listingWizard).toContain("{quotaError && (");
    expect(listingWizard).toContain("دریافت دوباره سهمیه");
    expect(listingWizard).toContain("setQuotaRetryKey((current) => current + 1)");
    expect(listingWizard).not.toContain("ثبت آگهی عادی همچنان امکان‌پذیر است");
  });

  it("enforces ordinary and featured quotas in the serializable listing transaction", () => {
    expect(createRoute).toContain("tx.listingQuotaUsage.count");
    expect(createRoute).toContain("tx.listingQuotaUsage.create");
    expect(createRoute).toContain("Prisma.TransactionIsolationLevel.Serializable");
    expect(createRoute).toContain("MONTHLY_FEATURED_QUOTA_REACHED");
    expect(createRoute).toContain("MONTHLY_ORDINARY_QUOTA_REACHED");
  });

  it("assigns subscription featured placement a one-calendar-month expiry", () => {
    expect(createRoute).toContain('featuredSource: wantsFeatured ? "SUBSCRIPTION" : "NONE"');
    expect(createRoute).toContain("featuredUntil: null");
    expect(adminListingRoute).toContain("featuredUntil = addOneCalendarMonth(new Date())");
    expect(adminListingRoute).toContain('["SUBSCRIPTION", "PURCHASE"].includes(existing.featuredSource)');
  });
});
