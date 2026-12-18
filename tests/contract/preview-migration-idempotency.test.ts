import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const migration = (name: string) =>
  readFileSync(path.join(process.cwd(), "prisma", "migrations", name, "migration.sql"), "utf8");

describe("Preview migration drift reconciliation", () => {
  it("makes the partially-applied Sell-in-7-Days listing migration safe to replay", () => {
    const sql = migration("20261207130000_sell7_dynamic_attributes_listing_link");
    expect(sql).toMatch(/ADD COLUMN IF NOT EXISTS "attributeValues"/);
    expect(sql).toMatch(/ADD COLUMN IF NOT EXISTS "listingId"/);
    expect(sql).toMatch(/CREATE INDEX IF NOT EXISTS "SellIn7DaysApplication_listingId_idx"/);
    expect(sql).toMatch(/IF NOT EXISTS \([\s\S]*SellIn7DaysApplication_listingId_fkey/);
  });

  it("keeps the quota migrations idempotent and prevents duplicate usage backfill", () => {
    const quota = migration("20261208190000_monthly_listing_quotas_and_featured_expiry");
    const runtime = migration("20261210120000_add_listing_quota_runtime_schema");
    expect(quota).toMatch(/ADD COLUMN IF NOT EXISTS/);
    expect(quota).toMatch(/CREATE TABLE IF NOT EXISTS "ListingQuotaUsage"/);
    expect(quota).toMatch(/CREATE INDEX IF NOT EXISTS/);
    expect(runtime).toMatch(/ADD COLUMN IF NOT EXISTS/);
    expect(runtime).toMatch(/CREATE TABLE IF NOT EXISTS "ListingQuotaUsage"/);
    expect(runtime).toMatch(/NOT EXISTS \([\s\S]*usage\."listingId" = listing\."id"/);
  });

  it("makes private upload grants and homepage layout singleton DDL safe to replay", () => {
    const uploads = migration("20261210193000_sell7_b2_upload_grants");
    const homepage = migration("20261212120000_add_homepage_layout_settings");
    expect(uploads).toMatch(/ADD COLUMN IF NOT EXISTS "mediaAssetIds"/);
    expect(uploads).toMatch(/CREATE TABLE IF NOT EXISTS "SellIn7DaysUploadGrant"/);
    expect(uploads).toMatch(/CREATE UNIQUE INDEX IF NOT EXISTS/);
    expect(uploads).toMatch(/IF NOT EXISTS \([\s\S]*SellIn7DaysUploadGrant_applicationId_fkey/);
    expect(homepage).toMatch(/CREATE TABLE IF NOT EXISTS "HomepageLayoutSettings"/);
    expect(homepage).toMatch(/ON CONFLICT \("id"\) DO NOTHING/);
    expect(homepage).toMatch(/HomepageLayoutSettings_singleton_id_check/);
  });

  it("makes private-auction invitation DDL idempotent and preserves its foreign-key guards", () => {
    const sql = migration("20261212130000_add_private_auction_invitations");
    expect(sql).toMatch(/ADD COLUMN IF NOT EXISTS "visibility"/);
    expect(sql).toMatch(/ADD COLUMN IF NOT EXISTS "sealedBids"/);
    expect(sql).toMatch(/CREATE TABLE IF NOT EXISTS "AuctionInvite"/);
    expect(sql).toMatch(/CREATE UNIQUE INDEX IF NOT EXISTS "AuctionInvite_auctionId_userId_key"/);
    expect(sql).toMatch(/AuctionInvite_auctionId_fkey/);
    expect(sql).toMatch(/AuctionInvite_userId_fkey/);
    expect(sql).toMatch(/AuctionInvite_companyId_fkey/);
  });

  it("fails closed on duplicate pending payment intents before adding unique indexes", () => {
    const sql = migration("20261217220000_payment_pending_intent_uniqueness");
    expect(sql).toMatch(/RAISE EXCEPTION 'Duplicate pending subscription payments exist/);
    expect(sql).toMatch(/RAISE EXCEPTION 'Duplicate pending featured-listing payments exist/);
    expect(sql).toMatch(/CREATE UNIQUE INDEX IF NOT EXISTS "Payment_one_pending_subscription_per_user"/);
    expect(sql).toMatch(/CREATE UNIQUE INDEX IF NOT EXISTS "Payment_one_pending_featured_per_listing"/);
  });
});
