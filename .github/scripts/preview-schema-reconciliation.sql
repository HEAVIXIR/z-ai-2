-- Read-only forensic inventory for the six App Preview migrations reported pending.
-- Execute with PGOPTIONS='-c default_transaction_read_only=on'.
-- This script MUST remain SELECT-only: no DDL, DML, migration repair, or ledger writes.

\echo '=== Preview schema reconciliation: object inventory ==='
SELECT
  expected.object_name,
  to_regclass(format('%I.%I', 'public', expected.object_name)) IS NOT NULL AS table_exists
FROM (VALUES
  ('SellIn7DaysUploadGrant'),
  ('ListingQuotaUsage'),
  ('HomepageLayoutSettings'),
  ('AuctionInvite')
) AS expected(object_name)
ORDER BY expected.object_name;

\echo '=== Preview schema reconciliation: required columns ==='
WITH expected(table_name, column_name) AS (
  VALUES
    ('SellIn7DaysApplication','attributeValues'),
    ('SellIn7DaysApplication','listingId'),
    ('SellIn7DaysApplication','mediaAssetIds'),
    ('SubscriptionPlan','monthlyOrdinaryListings'),
    ('Listing','featuredUntil'),
    ('Listing','featuredSource'),
    ('Auction','visibility'),
    ('Auction','sealedBids'),
    ('Auction','sellerDecision'),
    ('Auction','sellerDecisionAt'),
    ('Auction','sellerDecisionById'),
    ('BuyRequestAttributeValue','updatedAt')
)
SELECT
  e.table_name,
  e.column_name,
  (c.column_name IS NOT NULL) AS column_exists,
  c.data_type,
  c.is_nullable,
  c.column_default
FROM expected e
LEFT JOIN information_schema.columns c
  ON c.table_schema = 'public'
 AND c.table_name = e.table_name
 AND c.column_name = e.column_name
ORDER BY e.table_name, e.column_name;

\echo '=== Preview schema reconciliation: indexes ==='
WITH expected(table_name, index_name) AS (
  VALUES
    ('SellIn7DaysApplication','SellIn7DaysApplication_listingId_idx'),
    ('ListingQuotaUsage','ListingQuotaUsage_sellerId_periodStart_quotaType_idx'),
    ('ListingQuotaUsage','ListingQuotaUsage_listingId_idx'),
    ('SellIn7DaysUploadGrant','SellIn7DaysUploadGrant_tokenHash_key'),
    ('SellIn7DaysUploadGrant','SellIn7DaysUploadGrant_applicationId_key'),
    ('SellIn7DaysUploadGrant','SellIn7DaysUploadGrant_expiresAt_consumedAt_idx'),
    ('Auction','Auction_visibility_status_endDate_idx'),
    ('AuctionInvite','AuctionInvite_auctionId_userId_key'),
    ('AuctionInvite','AuctionInvite_userId_status_expiresAt_idx'),
    ('AuctionInvite','AuctionInvite_auctionId_status_idx')
)
SELECT
  e.table_name,
  e.index_name,
  (i.indexname IS NOT NULL) AS index_exists,
  i.indexdef
FROM expected e
LEFT JOIN pg_indexes i
  ON i.schemaname = 'public'
 AND i.tablename = e.table_name
 AND i.indexname = e.index_name
ORDER BY e.table_name, e.index_name;

\echo '=== Preview schema reconciliation: foreign keys ==='
WITH expected(table_name, constraint_name) AS (
  VALUES
    ('SellIn7DaysApplication','SellIn7DaysApplication_listingId_fkey'),
    ('SellIn7DaysUploadGrant','SellIn7DaysUploadGrant_applicationId_fkey'),
    ('AuctionInvite','AuctionInvite_auctionId_fkey'),
    ('AuctionInvite','AuctionInvite_userId_fkey'),
    ('AuctionInvite','AuctionInvite_companyId_fkey')
)
SELECT
  e.table_name,
  e.constraint_name,
  (c.constraint_name IS NOT NULL) AS constraint_exists,
  c.constraint_type
FROM expected e
LEFT JOIN information_schema.table_constraints c
  ON c.constraint_schema = 'public'
 AND c.table_name = e.table_name
 AND c.constraint_name = e.constraint_name
ORDER BY e.table_name, e.constraint_name;

\echo '=== Preview schema reconciliation: quota backfill evidence ==='
SELECT
  code,
  monthlyOrdinaryListings,
  featuredCredits
FROM "SubscriptionPlan"
WHERE code IN ('BASIC','PRO','PREMIUM')
ORDER BY code;

SELECT
  count(*) AS quota_usage_rows,
  count(*) FILTER (WHERE "quotaType" = 'ORDINARY') AS ordinary_rows,
  count(*) FILTER (WHERE "quotaType" = 'FEATURED') AS featured_rows,
  count(*) FILTER (WHERE "listingId" IS NULL) AS rows_without_listing_link
FROM "ListingQuotaUsage";

SELECT
  count(*) FILTER (WHERE "featured" = TRUE AND "featuredSource" = 'ADMIN') AS legacy_featured_admin_rows,
  count(*) FILTER (WHERE "featured" = TRUE AND "featuredSource" = 'NONE') AS featured_rows_still_marked_none
FROM "Listing";

\echo '=== Preview schema reconciliation: Sell in 7 Days media evidence ==='
SELECT
  count(*) AS applications,
  count(*) FILTER (WHERE "mediaAssetIds" IS NOT NULL) AS applications_with_media_asset_ids,
  count(*) FILTER (WHERE "attributeValues" IS NOT NULL) AS applications_with_attribute_values,
  count(*) FILTER (WHERE "listingId" IS NOT NULL) AS applications_linked_to_listing
FROM "SellIn7DaysApplication";

\echo '=== Preview schema reconciliation: homepage singleton evidence ==='
SELECT count(*) AS homepage_layout_rows,
       count(*) FILTER (WHERE id = 'main') AS main_singleton_rows
FROM "HomepageLayoutSettings";

\echo '=== Preview schema reconciliation: auction invitation evidence ==='
SELECT count(*) AS auction_invite_rows
FROM "AuctionInvite";
