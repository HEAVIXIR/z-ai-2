# HEAVIX SMS abuse-counter migration — independent review

**Review ID:** HEAVIX-SMS-MIG-001  
**Review date:** 2027-01-01  
**Target migration:** `20270101190000_sms_abuse_controls`  
**SQL SHA-256:** `abe33c9e1921cb7ebbddec2c3dabd4264e94af1bc29c7c7f7f0c7db7954edfbe`  
**Scope:** App Preview only. Store and Production are excluded.  
**Execution status:** NOT EXECUTED. This document and its gate changes do not authorize a database operation.

## 1. Change reviewed

The 365-byte SQL migration is additive. It creates one table and one non-unique index:

- `public."SmsAbuseCounter"`
- `public."SmsAbuseCounter_resetAt_idx"`

It does not alter existing tables, delete or rewrite rows, add foreign keys, or change existing application data.

| Column | PostgreSQL type | Nullability | Default |
|---|---|---|---|
| `key` | `TEXT` | NOT NULL | none |
| `count` | `INTEGER` | NOT NULL | `0` |
| `resetAt` | `TIMESTAMP(3)` | NOT NULL | none |
| `createdAt` | `TIMESTAMP(3)` | NOT NULL | `CURRENT_TIMESTAMP` |
| `updatedAt` | `TIMESTAMP(3)` | NOT NULL | none |

Primary key: `SmsAbuseCounter_pkey` on `key`.  
Secondary index: `SmsAbuseCounter_resetAt_idx` on `resetAt`, non-unique.

The SQL checksum is pinned in `scripts/ops/validate-app-preview-migration-gate.mjs`; the runner independently recalculates it before any possible operation.

## 2. Required migration history

This migration is seventh in the App Preview pending set and must not be applied before all six earlier entries have been reconciled/applied. The exact precondition is 22 successful, non-rolled-back ledger entries:

1. `20261025081255_init_postgresql_baseline`
2. `20261025193000_add_auditlog_idempotency_key`
3. `20261112160000_add_selectable_hero_templates`
4. `20261114150000_product_model_attributes`
5. `20261116120000_industrial_marketplace_identity_core`
6. `20261116130000_company_invitations`
7. `20261118152000_link_listing_service_rfq`
8. `20261119160000_wanted_structural_storage`
9. `20261119190000_first_party_geospatial_foundation`
10. `20261120113000_location_source_codes`
11. `20261120130000_category_attribute_active_policy`
12. `20261120150000_buy_request_images`
13. `20261122203000_listing_model_name`
14. `20261123120000_buy_request_model_name`
15. `20261215120000_marketplace_manual_and_configurable_zarinpal`
16. `20261215150000_listing_campaign_and_terms_consent`
17. `20261207130000_sell7_dynamic_attributes_listing_link`
18. `20261208190000_monthly_listing_quotas_and_featured_expiry`
19. `20261210120000_add_listing_quota_runtime_schema`
20. `20261210193000_sell7_b2_upload_grants`
21. `20261212120000_add_homepage_layout_settings`
22. `20261212130000_add_private_auction_invitations`

The exact set is compared by sorted migration name, not by count alone. The runner also rejects unfinished or rolled-back records. The selected operation is `APPLY_ONE_PENDING`; `RECONCILE_ALREADY_PRESENT` is prohibited for this migration.

## 3. Precondition contract (read-only)

The migration runner must verify all of the following before releasing its read-only session:

- PostgreSQL database name equals the protected App Preview name `postgres`.
- Database OID equals the protected App Preview OID.
- TLS uses `sslmode=verify-full`.
- The system identifier is bound to the protected out-of-band pin; the least-privilege SQL role must not query `pg_control_system()`.
- The exact 22-entry migration history above is present, with zero unfinished and zero rolled-back rows.
- `to_regclass('public."SmsAbuseCounter"') IS NULL`.
- No conflicting index named `SmsAbuseCounter_resetAt_idx` and no conflicting constraint named `SmsAbuseCounter_pkey` exists in `public`.
- The checked-out SQL SHA-256 equals the pinned digest above.

Any mismatch is a hard stop. No `migrate resolve`, `migrate deploy`, manual DDL, or retry is allowed after a failed precondition.

## 4. Postcondition contract (read-only)

After a separately authorized one-migration operation, require:

- Exactly five columns in `public."SmsAbuseCounter"`, with exact names, types, precision, nullability and defaults listed in §1.
- Exactly one primary-key constraint, named `SmsAbuseCounter_pkey`, defined as `PRIMARY KEY (key)`.
- Exactly two indexes total (the primary-key index and `SmsAbuseCounter_resetAt_idx`).
- The secondary index is valid, ready, non-unique, and indexes only `resetAt`.
- No unexpected constraints or extra columns.
- Exactly 23 successful, non-rolled-back migration records, with the target migration included and no unfinished or rolled-back records.
- The checksum stored in `_prisma_migrations` equals the pinned SQL SHA-256.
- App Preview database identity still matches the protected name/OID/system-identifier pins.

The postcondition query is executed read-only after Prisma returns. A command exit code alone is not sufficient evidence.

## 5. Backup and restore design

The migration-bound backup must be captured **before** applying the SMS migration and must bind:

- Exact Integration source SHA, migration name, operation and checksum.
- App Preview database name/OID and protected system-identifier pin.
- Exact 22-entry source pre-migration history.
- Export plan `pre-sms-abuse-controls-v1`.
- Exact ciphertext object key, byte count and SHA-256.
- Sigstore provenance for ciphertext and manifest.
- Offline minisign-signed restore attestation for a disposable PostgreSQL 17 restore.

The stage-specific logical export includes the schema already established by all six earlier migrations (including Auction/AuctionInvite fields), while `SmsAbuseCounter` remains explicitly excluded. This is intentional: the counters contain short-lived HMAC-derived pseudonyms and rate-limit state, are not business records, and must not be resurrected from a recovery backup. A restored pre-migration snapshot therefore has the 22-entry migration history; this is correct for a backup taken before the target migration.

The restore must use a loopback-only disposable PostgreSQL 17 database whose name begins `heavix_restore_`. The age private identity and minisign private key remain offline. No private key is supplied to GitHub Actions.

## 6. Recovery and rollback policy

This migration has no destructive rollback SQL. Do not automatically drop the table if application rollout is reversed. If SMS must be disabled, use the approved kill switch and leave the table/ledger intact until a separately reviewed forward recovery plan is approved.

If the migration operation fails or ledger/schema postconditions disagree:

1. Stop all subsequent migration runs.
2. Preserve the exact GitHub run, SHA, selected operation, backup run ID and redacted logs.
3. Perform only read-only identity, ledger and schema diagnostics.
4. Do not manually edit `_prisma_migrations`, use `db push`, run `migrate resolve`, or drop the table.
5. Require database-owner and independent-reviewer approval before any recovery action.

## 7. Verification and authorization boundary

Repository-level tests must verify:

- Exact migration checksum and 23-directory inventory.
- Apply-only operation and 22-to-23 ledger transition.
- Exact schema absence/presence contracts.
- Backup plan stage and exclusion of `SmsAbuseCounter`.
- Inclusion of the already-existing Auction/AuctionInvite schema in the pre-SMS backup stage.
- Offline restore manifest/history binding and disposable PostgreSQL 17 constraints.

Live Preview identity/history inspection and real B2 ciphertext read-back/offline restore are separate evidence gates. They are not inferred from CI. This feature-branch change is not merged to canonical Integration, and the existing protected workflows cannot be dispatched from this feature branch.

**No migration, database write, deployment, secret change, or SMS send is performed by this review.** A future execution requires a separate explicit owner authorization after the evidence packet is complete.
