#!/usr/bin/env bash
set -euo pipefail

fail() { echo "::error::$1"; exit 1; }

EXPECTED_REF="refs/heads/integration/preview-readiness-workerd-2026-11-15"
[[ "$GITHUB_REF" == "$EXPECTED_REF" ]] || fail "Migration Gate is restricted to canonical Integration."
[[ "$SOURCE_SHA" == "$GITHUB_SHA" ]] || fail "Source SHA changed after request validation."
[[ "$PGSSLMODE" == "verify-full" ]] || fail "TLS verify-full is mandatory."
[[ -n "${DATABASE_URL:-}" ]] || fail "App Preview database URL is missing."
[[ -n "${EXPECTED_DATABASE_OID:-}" ]] || fail "App Preview database OID is missing."
[[ "$EXPECTED_DATABASE_OID" =~ ^[0-9]+$ ]] || fail "App Preview database OID pin is invalid."
[[ "$EXPECTED_SYSTEM_IDENTIFIER" =~ ^[0-9]+$ ]] || fail "A verified PostgreSQL system-identifier pin is required."
[[ "$EXPECTED_DATABASE_NAME" == "postgres" ]] || fail "Only the pinned App Preview database name is in scope."

# Keep this runner safe even if invoked outside the Node request validator.
case "$MIGRATION_NAME" in
  20261207130000_sell7_dynamic_attributes_listing_link|20261208190000_monthly_listing_quotas_and_featured_expiry|20261210120000_add_listing_quota_runtime_schema)
    [[ "$OPERATION" == "RECONCILE_ALREADY_PRESENT" ]] || fail "This migration is reconciliation-only."
    ;;
  20261210193000_sell7_b2_upload_grants|20261212120000_add_homepage_layout_settings|20261212130000_add_private_auction_invitations|20270101190000_sms_abuse_controls)
    [[ "$OPERATION" == "APPLY_ONE_PENDING" ]] || fail "This migration is apply-only."
    ;;
  *) fail "Migration name is not in the exact reviewed allowlist." ;;
esac
node -e 'const u = new URL(process.env.DATABASE_URL); if (u.searchParams.get("sslmode") !== "verify-full") process.exit(1)' || fail "DATABASE_URL must explicitly enforce sslmode=verify-full."
MIGRATION_FILE="prisma/migrations/$MIGRATION_NAME/migration.sql"
[[ -f "$MIGRATION_FILE" ]] || fail "Selected migration file is missing."
ACTUAL_SHA="$(sha256sum "$MIGRATION_FILE" | awk '{print $1}')"
[[ "$ACTUAL_SHA" == "$EXPECTED_MIGRATION_SHA256" ]] || fail "Migration SQL checksum changed after request validation."

scalar() {
  psql "$DATABASE_URL" -XAtq -v ON_ERROR_STOP=1 -c "$1" | tr -d '\r'
}

# The system identifier is a protected out-of-band pin. Never query pg_control_system() with this role.
export PGOPTIONS="-c default_transaction_read_only=on"
identity="$(scalar "SELECT current_database() || '|' || (SELECT oid::text FROM pg_database WHERE datname=current_database())")"
[[ "$identity" == "$EXPECTED_DATABASE_NAME|$EXPECTED_DATABASE_OID" ]] || fail "App Preview database name or OID mismatch."
history="$(scalar "SELECT count(*)::text || '|' || COALESCE(string_agg(migration_name, ',' ORDER BY migration_name),'') FROM public._prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL")"
[[ "$history" == "$EXPECTED_PRE_HISTORY" ]] || fail "Exact App Preview pre-migration history mismatch."
unfinished="$(scalar "SELECT count(*) FROM public._prisma_migrations WHERE finished_at IS NULL AND rolled_back_at IS NULL")"
rolled_back="$(scalar "SELECT count(*) FROM public._prisma_migrations WHERE rolled_back_at IS NOT NULL")"
[[ "$unfinished" == "0" && "$rolled_back" == "0" ]] || fail "Unfinished or rolled-back migration records exist."

postcondition_query() {
  case "$MIGRATION_NAME" in
    20261207130000_sell7_dynamic_attributes_listing_link)
      printf '%s' "SELECT
        (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='SellIn7DaysApplication' AND column_name='attributeValues' AND data_type='jsonb')=1
        AND (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='SellIn7DaysApplication' AND column_name='listingId' AND data_type='text')=1
        AND EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='SellIn7DaysApplication_listingId_idx')
        AND EXISTS (SELECT 1 FROM pg_constraint WHERE conname='SellIn7DaysApplication_listingId_fkey' AND contype='f')"
      ;;
    20261208190000_monthly_listing_quotas_and_featured_expiry)
      printf '%s' "SELECT
        (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='SubscriptionPlan' AND column_name='monthlyOrdinaryListings' AND data_type='integer' AND is_nullable='NO')=1
        AND (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='Listing' AND column_name IN ('featuredUntil','featuredSource'))=2
        AND to_regclass('public.\"ListingQuotaUsage\"') IS NOT NULL
        AND EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='ListingQuotaUsage_sellerId_periodStart_quotaType_idx')
        AND EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='ListingQuotaUsage_listingId_idx')
        AND (SELECT count(*) FROM public.\"SubscriptionPlan\" WHERE (code='BASIC' AND \"monthlyOrdinaryListings\"=2 AND \"featuredCredits\"=0) OR (code='PRO' AND \"monthlyOrdinaryListings\"=2 AND \"featuredCredits\"=4) OR (code='PREMIUM' AND \"monthlyOrdinaryListings\"=4 AND \"featuredCredits\"=8))=3"
      ;;
    20261210120000_add_listing_quota_runtime_schema)
      printf '%s' "SELECT
        (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='SubscriptionPlan' AND column_name='monthlyOrdinaryListings')=1
        AND (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='Listing' AND column_name IN ('featuredUntil','featuredSource'))=2
        AND to_regclass('public.\"ListingQuotaUsage\"') IS NOT NULL
        AND EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='ListingQuotaUsage_sellerId_periodStart_quotaType_idx')
        AND EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='ListingQuotaUsage_listingId_idx')
        AND NOT EXISTS (SELECT 1 FROM public.\"Listing\" WHERE featured=TRUE AND \"featuredSource\"='NONE')
        AND NOT EXISTS (
          SELECT 1 FROM public.\"Listing\" l
          WHERE l.\"sellerId\" IS NOT NULL AND l.featured=FALSE
            AND l.\"createdAt\" >= date_trunc('month', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'
            AND l.\"createdAt\" < (date_trunc('month', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC' + INTERVAL '1 month')
            AND NOT EXISTS (SELECT 1 FROM public.\"ListingQuotaUsage\" q WHERE q.\"listingId\"=l.id)
        )"
      ;;
    20261210193000_sell7_b2_upload_grants)
      printf '%s' "SELECT
        (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='SellIn7DaysApplication' AND column_name='mediaAssetIds' AND data_type='jsonb')=1
        AND to_regclass('public.\"SellIn7DaysUploadGrant\"') IS NOT NULL
        AND EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='SellIn7DaysUploadGrant_tokenHash_key')
        AND EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='SellIn7DaysUploadGrant_applicationId_key')
        AND EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='SellIn7DaysUploadGrant_expiresAt_consumedAt_idx')
        AND EXISTS (SELECT 1 FROM pg_constraint WHERE conname='SellIn7DaysUploadGrant_applicationId_fkey' AND contype='f')"
      ;;
    20261212120000_add_homepage_layout_settings)
      printf '%s' "SELECT
        to_regclass('public.\"HomepageLayoutSettings\"') IS NOT NULL
        AND EXISTS (SELECT 1 FROM pg_constraint WHERE conname='HomepageLayoutSettings_singleton_id_check' AND contype='c')
        AND (SELECT count(*) FROM public.\"HomepageLayoutSettings\" WHERE id='main')=1"
      ;;
    20261212130000_add_private_auction_invitations)
      printf '%s' "SELECT
        (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='Auction' AND column_name IN ('visibility','sealedBids','sellerDecision','sellerDecisionAt','sellerDecisionById'))=5
        AND EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='Auction_visibility_status_endDate_idx')
        AND to_regclass('public.\"AuctionInvite\"') IS NOT NULL
        AND (SELECT count(*) FROM pg_indexes WHERE schemaname='public' AND tablename='AuctionInvite')=4
        AND (SELECT count(*) FROM pg_constraint WHERE conrelid='public.\"AuctionInvite\"'::regclass AND contype='f')=3"
      ;;
    20270101190000_sms_abuse_controls)
      printf '%s' "SELECT
        to_regclass('public.\"SmsAbuseCounter\"') IS NOT NULL
        AND (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='SmsAbuseCounter')=5
        AND (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='SmsAbuseCounter' AND (
          (column_name='key' AND data_type='text' AND is_nullable='NO')
          OR (column_name='count' AND data_type='integer' AND is_nullable='NO' AND column_default='0')
          OR (column_name='resetAt' AND data_type='timestamp without time zone' AND datetime_precision=3 AND is_nullable='NO')
          OR (column_name='createdAt' AND data_type='timestamp without time zone' AND datetime_precision=3 AND is_nullable='NO' AND column_default LIKE 'CURRENT_TIMESTAMP%')
          OR (column_name='updatedAt' AND data_type='timestamp without time zone' AND datetime_precision=3 AND is_nullable='NO' AND column_default IS NULL)
        ))=5
        AND EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.\"SmsAbuseCounter\"'::regclass AND conname='SmsAbuseCounter_pkey' AND contype='p' AND pg_get_constraintdef(oid)='PRIMARY KEY (key)')
        AND (SELECT count(*) FROM pg_indexes WHERE schemaname='public' AND tablename='SmsAbuseCounter')=2
        AND EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND tablename='SmsAbuseCounter' AND indexname='SmsAbuseCounter_resetAt_idx' AND indexdef LIKE '%(\"resetAt\")')
        AND EXISTS (SELECT 1 FROM pg_index i JOIN pg_class t ON t.oid=i.indrelid JOIN pg_class x ON x.oid=i.indexrelid JOIN pg_namespace n ON n.oid=t.relnamespace WHERE n.nspname='public' AND t.relname='SmsAbuseCounter' AND x.relname='SmsAbuseCounter_resetAt_idx' AND i.indisvalid AND i.indisready AND NOT i.indisunique)
        AND (SELECT count(*) FROM pg_constraint WHERE conrelid='public.\"SmsAbuseCounter\"'::regclass)=1"
      ;;
    *) fail "No postcondition contract exists for the selected migration." ;;
  esac
}

absence_query() {
  case "$MIGRATION_NAME" in
    20261210193000_sell7_b2_upload_grants)
      printf '%s' "SELECT
        (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='SellIn7DaysApplication' AND column_name='mediaAssetIds')=0
        AND to_regclass('public.\"SellIn7DaysUploadGrant\"') IS NULL
        AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname LIKE 'SellIn7DaysUploadGrant_%')
        AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='SellIn7DaysUploadGrant_applicationId_fkey')"
      ;;
    20261212120000_add_homepage_layout_settings)
      printf '%s' "SELECT to_regclass('public.\"HomepageLayoutSettings\"') IS NULL"
      ;;
    20261212130000_add_private_auction_invitations)
      printf '%s' "SELECT
        (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='Auction' AND column_name IN ('visibility','sealedBids','sellerDecision','sellerDecisionAt','sellerDecisionById'))=0
        AND to_regclass('public.\"AuctionInvite\"') IS NULL
        AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='Auction_visibility_status_endDate_idx')"
      ;;
    20270101190000_sms_abuse_controls)
      printf '%s' "SELECT
        to_regclass('public.\"SmsAbuseCounter\"') IS NULL
        AND NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='SmsAbuseCounter_resetAt_idx')
        AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='SmsAbuseCounter_pkey')"
      ;;
    *) fail "No absent-state contract exists for the selected migration." ;;
  esac
}

if [[ "$OPERATION" == "RECONCILE_ALREADY_PRESENT" ]]; then
  state_query="$(postcondition_query)"
elif [[ "$OPERATION" == "APPLY_ONE_PENDING" ]]; then
  state_query="$(absence_query)"
else
  fail "Unsupported migration operation."
fi
state_ok="$(scalar "$state_query")"
[[ "$state_ok" == "t" ]] || fail "Migration-specific schema/data precondition failed; no migration or ledger write was attempted."
unset PGOPTIONS

QUARANTINE="$RUNNER_TEMP/heavix-app-preview-migration-quarantine"
mkdir -p "$QUARANTINE"
restore_quarantine() {
  shopt -s nullglob
  for directory in "$QUARANTINE"/*; do
    [[ -d "$directory" ]] && mv "$directory" prisma/migrations/
  done
}
trap restore_quarantine EXIT

PENDING=(
  20261207130000_sell7_dynamic_attributes_listing_link
  20261208190000_monthly_listing_quotas_and_featured_expiry
  20261210120000_add_listing_quota_runtime_schema
  20261210193000_sell7_b2_upload_grants
  20261212120000_add_homepage_layout_settings
  20261212130000_add_private_auction_invitations
  20270101190000_sms_abuse_controls
)
for directory in "${PENDING[@]}"; do
  if [[ "$directory" != "$MIGRATION_NAME" ]]; then
    [[ -d "prisma/migrations/$directory" ]] || fail "Expected pending migration directory is missing: $directory"
    mv "prisma/migrations/$directory" "$QUARANTINE/"
  fi
done

visible="$(find prisma/migrations -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort | paste -sd, -)"
[[ "$visible" == "$EXPECTED_VISIBLE_DIRECTORIES" ]] || fail "Prisma migration discovery is not restricted to the exact 16 applied folders plus one target."

if [[ "$OPERATION" == "RECONCILE_ALREADY_PRESENT" ]]; then
  bunx prisma migrate resolve --applied "$MIGRATION_NAME" --schema=prisma/schema.prisma
else
  bunx prisma migrate deploy --schema=prisma/schema.prisma
fi

export PGOPTIONS="-c default_transaction_read_only=on"
history_after="$(scalar "SELECT count(*)::text || '|' || COALESCE(string_agg(migration_name, ',' ORDER BY migration_name),'') FROM public._prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL")"
[[ "$history_after" == "$EXPECTED_POST_HISTORY" ]] || fail "Exact post-migration history mismatch."
unfinished_after="$(scalar "SELECT count(*) FROM public._prisma_migrations WHERE finished_at IS NULL AND rolled_back_at IS NULL")"
rolled_back_after="$(scalar "SELECT count(*) FROM public._prisma_migrations WHERE rolled_back_at IS NOT NULL")"
[[ "$unfinished_after" == "0" && "$rolled_back_after" == "0" ]] || fail "Post-migration ledger contains unfinished or rolled-back records."

recorded_checksum="$(scalar "SELECT checksum FROM public._prisma_migrations WHERE migration_name='$MIGRATION_NAME' AND finished_at IS NOT NULL AND rolled_back_at IS NULL")"
[[ "$recorded_checksum" == "$EXPECTED_MIGRATION_SHA256" ]] || fail "Recorded Prisma migration checksum does not match the reviewed SQL checksum."

post_state="$(scalar "$(postcondition_query)")"
[[ "$post_state" == "t" ]] || fail "Migration-specific schema/data postcondition failed after the single operation."

echo "PASS: one App Preview migration operation completed and exact ledger/schema postconditions were verified."
echo "Operation: $OPERATION"
echo "Migration: $MIGRATION_NAME"
echo "Source SHA: $SOURCE_SHA"
echo "System identifier provenance: protected-out-of-band-pin (no privileged SQL probe)."
echo "Store and Production credentials were not provided to this job."
