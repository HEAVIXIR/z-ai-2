# Prisma Migration Governance — HEAVIX

**Status:** operational guidance; not evidence of production readiness.  
**Legacy provenance:** adapted from `prisma/migrations/README.md` in `HEAVIXIR/z` at source commit `217f98ecc800aa64ae4739d27ed2aeb95dd260ed`. The legacy SQLite baseline is preserved as reference only; it is not an active migration.

## 1. Active migration histories

HEAVIX maintains two PostgreSQL schemas and two separately configured databases:

- Main application: `prisma/schema.prisma`, connection via `DATABASE_URL`.
- Store/Outbox: `prisma/store/schema.prisma`, connection via `STORE_DATABASE_URL`.

The canonical Integration source currently contains **23 append-only PostgreSQL App migrations**: two baseline migrations already present in the Main ancestry, plus twenty-one follow-on migrations. The list below is the complete source inventory at the 2027-01-01 checkpoint; it is not a statement that every target database has applied every migration.

- `20261025081255_init_postgresql_baseline/migration.sql`
- `20261025193000_add_auditlog_idempotency_key/migration.sql`
- `20261112160000_add_selectable_hero_templates/migration.sql`
- `20261114150000_product_model_attributes/migration.sql`
- `20261116120000_industrial_marketplace_identity_core/migration.sql`
- `20261116130000_company_invitations/migration.sql`
- `20261118152000_link_listing_service_rfq/migration.sql`
- `20261119160000_wanted_structural_storage/migration.sql`
- `20261119190000_first_party_geospatial_foundation/migration.sql`
- `20261120113000_location_source_codes/migration.sql`
- `20261120130000_category_attribute_active_policy/migration.sql`
- `20261120150000_buy_request_images/migration.sql`
- `20261122203000_listing_model_name/migration.sql`
- `20261123120000_buy_request_model_name/migration.sql`
- `20261207130000_sell7_dynamic_attributes_listing_link/migration.sql`
- `20261208190000_monthly_listing_quotas_and_featured_expiry/migration.sql`
- `20261210120000_add_listing_quota_runtime_schema/migration.sql`
- `20261210193000_sell7_b2_upload_grants/migration.sql`
- `20261212120000_add_homepage_layout_settings/migration.sql`
- `20261212130000_add_private_auction_invitations/migration.sql`
- `20261215120000_marketplace_manual_and_configurable_zarinpal/migration.sql`
- `20261215150000_listing_campaign_and_terms_consent/migration.sql`
- `20270101190000_sms_abuse_controls/migration.sql`

At the 2026-12-22 read-only checkpoint recorded in `HEAVIX-OPS-001 §16.59`, App Preview had 16 successful migration records and six source migrations absent from its successful ledger. Three of those six had relevant structures/data postconditions already present without ledger evidence; three were genuinely pending. Do not run, resolve, or infer migration state from this README. Use the exact target ledger and the OPS-001 per-object reconciliation before any separately authorized operation.

**New feature migration boundary (2027-01-01):** `20270101190000_sms_abuse_controls` is the seventh individually scoped App Preview pending migration after the six earlier reconciliation/apply targets. PR #786's feature branch now adds its exact SHA-256, apply-only operation pairing, schema absence/presence contracts, 23-directory inventory, and a pre-SMS logical-export/restore plan. The backup plan deliberately excludes `SmsAbuseCounter` because it is ephemeral HMAC-derived abuse-control state; it includes the already-applied Auction/AuctionInvite schema stage. These changes remain on the unmerged feature branch and have not been exercised against live App Preview. No Preview or Production database was changed. Do not infer that this source-level allowlist authorizes execution: explicit owner authorization and successful exact-SHA backup/read-back/offline-restore evidence are still mandatory.

The active Store/Outbox migration history currently includes three append-only PostgreSQL migrations:

- `prisma/store/migrations/0001_init_store_baseline/migration.sql`
- `prisma/store/migrations/0002_add_audit_outbox/migration.sql`
- `prisma/store/migrations/0003_purchase_order_submitter/migration.sql`

The current Preview inventory may intentionally lag the repository. Compare the exact successful migration-name sets for each database before applying anything; never infer a target's state from the number of files in the repository.

Before changing migrations, inspect both schema files and the existing migration history. Do not recreate, rewrite, reorder, or squash migrations that have already been shared or applied.

## 2. Development workflow

Create and validate a main-schema migration against a disposable, non-production PostgreSQL database:

```sh
bunx prisma validate --schema=prisma/schema.prisma
bunx prisma migrate dev --schema=prisma/schema.prisma --name <descriptive_name>
```

For Store/Outbox, use its own schema and isolated non-production database:

```sh
bunx prisma validate --schema=prisma/store/schema.prisma
bunx prisma migrate dev --schema=prisma/store/schema.prisma --name <descriptive_name>
```

Review the generated SQL before committing it. Verify constraints, indexes, nullability, defaults, foreign keys, lock behavior, and compatibility with existing rows. Test rollback/recovery procedures where applicable. Never point development migration commands at production.

## 3. Deployment and safety rules

1. **Migration files are the reviewed source of truth.** Do not use `prisma db push` as a production deployment mechanism.
2. **Never use `--accept-data-loss` against production.** A migration requiring destructive changes needs a separately reviewed plan, backup/restore evidence, and explicit release authorization.
3. Migration history is append-only once shared/applied. Correct mistakes with a new forward migration; do not silently edit an applied migration.
4. Main and Store are separate database domains. Generate, validate, apply, and verify their migration histories independently; never assume success for one proves the other.
5. Prefer additive/expand-and-contract changes for live systems. Preserve business history through explicit archival/soft-delete semantics where required by the domain; do not replace them with unreviewed destructive deletes.
6. Do not import legacy SQLite databases, backups, `.env` files, or archived migration bundles into Git or production.
7. A green CI rehearsal is not production authorization. Follow the current release checklist and Issue #81 operational Store/Outbox gate before any production database change.

## 4. Applying reviewed migrations

For a controlled deployment, first verify the target database identity, backup and restore evidence, migration drift, maintenance/lock impact, and the approved release window. Then use the project's reviewed deployment procedure to apply committed migrations (normally `prisma migrate deploy` with the correct schema and connection). Capture the applied migration list and post-deploy health checks for both databases.

Do not run deployment commands solely because this README exists. Production remains **NO-GO** until the current release gates are independently satisfied.

## 5. Historical reference

The legacy SQLite migration at `prisma/migrations/0_init/migration.sql` is not part of the active PostgreSQL migration chain. Its historical context is retained in `docs/legacy-parity/reference/prisma/legacy-sqlite-initial-migration.md`. Consult it for provenance only; do not apply it to the current databases.
