import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) =>
  readFileSync(path.join(process.cwd(), file), "utf8");

const migration = read(".github/workflows/app-preview-product-model-attributes-migration.yml");
const backup = read(".github/workflows/prisma-preview-backup-to-b2.yml");
const proof = read("scripts/run-prisma-workerd-proof.mjs");
const migrationReadme = read("prisma/migrations/README.md");
const appSchemaPreconditions = read("ops-verification/evidence/paired-preview-app-schema-preconditions.sql");
const appSchemaFixture = read("tests/fixtures/paired-preview-app-schema-preconditions.sql");
const appSchemaPostconditions = read("ops-verification/evidence/paired-preview-app-schema-postconditions.sql");
const appSchemaPostFixture = read("tests/fixtures/paired-preview-app-schema-postconditions.sql");
const appSchemaTest = read("scripts/test-paired-preview-schema-preconditions.sh");
const singleMigration = read(".github/workflows/app-preview-single-migration.yml");

describe("Paired Preview migration governance", () => {
  it("requires explicit paired Preview scope, exact Integration commit and successful backup run", () => {
    expect(migration).toContain("workflow_dispatch:");
    expect(migration).toContain("APP_AND_STORE_PREVIEW_ONLY");
    expect(migration).toContain("APPLY_REVIEWED_ADDITIVE_MIGRATIONS_TO_PREVIEW");
    expect(migration).toContain("backup_run_id:");
    expect(migration).toContain("environment: preview-backup");
    expect(migration).toContain('test "$GITHUB_REF" = "refs/heads/integration/preview-readiness-workerd-2026-11-15"');
    expect(migration).toContain('test "$(git rev-parse HEAD)" = "$GITHUB_SHA"');
    expect(migration).toContain("gh api");
    expect(migration).toContain("actions/download-artifact@v4");
    expect(migration).toContain(".conclusion");
    expect(migration).toContain(".head_sha");
  });

  it("requires exact database identities, migration histories and schema preconditions before applying", () => {
    expect(migration).toContain("7701427422680793119");
    expect(migration).toContain("7701425043360235551");
    expect(migration).toContain("HEAVIX_APP_PREVIEW_DATABASE_OID");
    expect(migration).toContain("HEAVIX_STORE_PREVIEW_DATABASE_OID");
    expect(migration).toContain("PGSSLMODE=verify-full");
    expect(migration).toContain("16|20261025081255_init_postgresql_baseline,20261025193000_add_auditlog_idempotency_key,20261112160000_add_selectable_hero_templates,20261114150000_product_model_attributes,20261116120000_industrial_marketplace_identity_core,20261116130000_company_invitations,20261118152000_link_listing_service_rfq,20261119160000_wanted_structural_storage,20261119190000_first_party_geospatial_foundation,20261120113000_location_source_codes,20261120130000_category_attribute_active_policy,20261120150000_buy_request_images,20261122203000_listing_model_name,20261123120000_buy_request_model_name,20261215120000_marketplace_manual_and_configurable_zarinpal,20261215150000_listing_campaign_and_terms_consent");
    expect(migration).toContain("3|0001_init_store_baseline,0002_add_audit_outbox,0003_purchase_order_submitter");
    expect(migration).toContain("EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='PurchaseOrder' AND column_name='submittedBy')");
    expect(migration).toContain("PASS: all 16 independently delimited App Preview schema postconditions.");
    expect(migration).toContain("PASS: both Store Preview schema postconditions.");
    expect(appSchemaPreconditions).toContain("ProductModelAttribute");
    expect(appSchemaPreconditions).toContain("CompanyInvitation");
    expect(appSchemaPreconditions).toContain("RFQ");
    expect(appSchemaFixture).toContain('CREATE TABLE "HeroConfig"');
    expect(appSchemaTest).toContain("PostgreSQL negative fixture");
    expect(migration).toContain("paired-preview-app-schema-postconditions.sql");
    expect(appSchemaPostconditions).toContain("UserCommercialPersona");
    expect(appSchemaPostconditions).toContain("CompanyMembership");
    expect(appSchemaPostconditions).toContain("CompanyInvitation");
    expect(appSchemaPostconditions).toContain("businessType");
    expect(appSchemaPostconditions).toContain("serviceTypeId");
    expect(appSchemaPostconditions).toContain("listingId");
    expect(appSchemaPostFixture).toContain('CREATE TABLE "CompanyInvitation"');
    expect(appSchemaPostFixture).toContain('"businessType" text');
    expect(appSchemaTest).toContain("post-state fixture returns exactly 16 independently delimited true predicates");
    expect(appSchemaTest).toContain("paired-preview-app-schema-preconditions.sql");
  });

  it("applies both schemas independently and verifies exact final migration sets", () => {
    expect(migration).toContain("prisma migrate deploy --schema=prisma/schema.prisma");
    expect(migration).toContain("prisma migrate deploy --schema=prisma/store/schema.prisma");
    expect(migration).toContain("16|20261025081255_init_postgresql_baseline,20261025193000_add_auditlog_idempotency_key,20261112160000_add_selectable_hero_templates,20261114150000_product_model_attributes,20261116120000_industrial_marketplace_identity_core,20261116130000_company_invitations,20261118152000_link_listing_service_rfq,20261119160000_wanted_structural_storage,20261119190000_first_party_geospatial_foundation,20261120113000_location_source_codes,20261120130000_category_attribute_active_policy,20261120150000_buy_request_images,20261122203000_listing_model_name,20261123120000_buy_request_model_name,20261215120000_marketplace_manual_and_configurable_zarinpal,20261215150000_listing_campaign_and_terms_consent");
    expect(migration).toContain("0003_purchase_order_submitter");
    expect(migration).toContain("prisma migrate status --schema=prisma/schema.prisma");
    expect(migration).toContain("prisma migrate status --schema=prisma/store/schema.prisma");
    expect(migration).not.toMatch(/prisma\s+db\s+push|--accept-data-loss|migrate\s+reset/i);
    expect(migration).not.toMatch(/wrangler\s+deploy/i);
  });

  it("fails closed before any backup, credential, or database access on the verified Run #5 Ledger", () => {
    const pairedGuard = migration.indexOf("Refuse current migration dispatch — Run #5 Ledger is beyond this gate's reviewed baseline");
    expect(pairedGuard).toBeGreaterThan(migration.indexOf("Checkout exact selected commit"));
    expect(pairedGuard).toBeLessThan(migration.indexOf("Enforce exact branch, commit and Preview-only dispatch confirmation"));
    expect(pairedGuard).toBeLessThan(migration.indexOf("Verify successful paired backup workflow from the exact commit"));
    expect(pairedGuard).toBeLessThan(migration.indexOf("Apply only the explicit reviewed App and Store migration allowlists"));
    expect(migration).toContain("No existing workflow is authorized to apply those six migrations.");

    const singleGuard = singleMigration.indexOf("Refuse stale quota migration scope — six App migrations remain unrecorded");
    expect(singleGuard).toBeGreaterThan(singleMigration.indexOf("Checkout exact Integration commit"));
    expect(singleGuard).toBeLessThan(singleMigration.indexOf("Validate dedicated App Preview backup credentials"));
    expect(singleGuard).toBeLessThan(singleMigration.indexOf("prisma migrate resolve --applied"));
    expect(singleGuard).toBeLessThan(singleMigration.indexOf("prisma migrate deploy"));
    expect(singleMigration).toContain("No current workflow is authorized to apply these six migrations.");

    const allowlist = migration.split("APP_MIGRATION_ALLOWLIST: |")[1].split("STORE_MIGRATION_ALLOWLIST:")[0];
    for (const name of [
      "20261207130000_sell7_dynamic_attributes_listing_link",
      "20261208190000_monthly_listing_quotas_and_featured_expiry",
      "20261210120000_add_listing_quota_runtime_schema",
      "20261210193000_sell7_b2_upload_grants",
      "20261212120000_add_homepage_layout_settings",
      "20261212130000_add_private_auction_invitations",
    ]) {
      expect(allowlist).not.toContain(name);
    }
  });

  it("requires a recent encrypted paired backup with verified B2 read-back and restore proof", () => {
    expect(backup).toContain('test "$GITHUB_REF" = "refs/heads/integration/preview-readiness-workerd-2026-11-15"');
    expect(backup).toContain("default_transaction_read_only=on");
    expect(backup).toContain("pg_dump --serializable-deferrable");
    expect(backup).toContain("age -r");
    expect(backup).toContain("sha256sum -c ENCRYPTED_SHA256SUMS");
    expect(backup).toContain("pg_restore --exit-on-error");
    expect(backup).toContain("actions/upload-artifact@v7");
    expect(backup).toContain("heavix-preview-paired-backup-evidence");
  });

  it("keeps Workerd fingerprints and migration documentation aligned to both complete chains", () => {
    for (const name of [
      "20261112160000_add_selectable_hero_templates",
      "20261114150000_product_model_attributes",
      "20261116120000_industrial_marketplace_identity_core",
      "20261116130000_company_invitations",
      "20261118152000_link_listing_service_rfq",
    ]) {
      expect(proof).toContain(name);
      expect(migrationReadme).toContain(name);
    }
    expect(proof).toContain("0003_purchase_order_submitter");
    expect(migrationReadme).toContain("0003_purchase_order_submitter");
  });
});
