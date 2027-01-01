import { createHash } from "node:crypto";
import { appendFileSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const CANONICAL_REF = "refs/heads/integration/preview-readiness-workerd-2026-11-15";

export const APP_BASE_HISTORY = Object.freeze([
  "20261025081255_init_postgresql_baseline",
  "20261025193000_add_auditlog_idempotency_key",
  "20261112160000_add_selectable_hero_templates",
  "20261114150000_product_model_attributes",
  "20261116120000_industrial_marketplace_identity_core",
  "20261116130000_company_invitations",
  "20261118152000_link_listing_service_rfq",
  "20261119160000_wanted_structural_storage",
  "20261119190000_first_party_geospatial_foundation",
  "20261120113000_location_source_codes",
  "20261120130000_category_attribute_active_policy",
  "20261120150000_buy_request_images",
  "20261122203000_listing_model_name",
  "20261123120000_buy_request_model_name",
  "20261215120000_marketplace_manual_and_configurable_zarinpal",
  "20261215150000_listing_campaign_and_terms_consent",
]);

export const PENDING_MIGRATIONS = Object.freeze([
  "20261207130000_sell7_dynamic_attributes_listing_link",
  "20261208190000_monthly_listing_quotas_and_featured_expiry",
  "20261210120000_add_listing_quota_runtime_schema",
  "20261210193000_sell7_b2_upload_grants",
  "20261212120000_add_homepage_layout_settings",
  "20261212130000_add_private_auction_invitations",
  "20270101190000_sms_abuse_controls",
]);

export const EXPECTED_MIGRATION_DIRECTORIES = Object.freeze(
  [...APP_BASE_HISTORY, ...PENDING_MIGRATIONS].sort(),
);

export const MIGRATION_SHA256 = Object.freeze({
  "20261207130000_sell7_dynamic_attributes_listing_link": "10f9ff52adf3c65093c4eb3a76a9e0fe7c87fc240a0512e5ac461ca1328ed82b",
  "20261208190000_monthly_listing_quotas_and_featured_expiry": "109725ac15587f0dc68c74ce5e7d11dff1105844a4930e461fa78cccf111855d",
  "20261210120000_add_listing_quota_runtime_schema": "8eedc9c33766986e2558786a895985975a0ebf3c76117f4446b2369516571620",
  "20261210193000_sell7_b2_upload_grants": "17e187c43fa66c7179709293df34eec8f0b57393cf2d7ab1043fdb69cd858b41",
  "20261212120000_add_homepage_layout_settings": "13723816cf8821a533019e92ff3ce952525cfbfbde137f901b4b73583f63e042",
  "20261212130000_add_private_auction_invitations": "d864aa902f232a8950973aaf393f8725142f8878fe9052caad80d9b6da6afae4",
  "20270101190000_sms_abuse_controls": "abe33c9e1921cb7ebbddec2c3dabd4264e94af1bc29c7c7f7f0c7db7954edfbe",
});

const RECONCILE_ONLY = new Set(PENDING_MIGRATIONS.slice(0, 3));
const APPLY_ONLY = new Set(PENDING_MIGRATIONS.slice(3));

function reject(message) {
  throw new Error(message);
}

export function validateMigrationInventory(migrationRoot) {
  const actual = readdirSync(migrationRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const expected = [...EXPECTED_MIGRATION_DIRECTORIES];
  if (actual.length !== expected.length || actual.some((name, index) => name !== expected[index])) {
    reject(
      "App migration inventory drift: expected the exact 23-directory reviewed inventory; refusing dispatch.",
    );
  }
  return actual;
}

export function validateRequest(input) {
  const operation = String(input.operation ?? "");
  const migrationName = String(input.migrationName ?? input.migration_name ?? "");
  const sourceSha = String(input.sourceSha ?? input.source_sha ?? "");
  const headSha = String(input.headSha ?? input.githubSha ?? input.GITHUB_SHA ?? "");
  const ref = String(input.ref ?? input.githubRef ?? input.GITHUB_REF ?? "");
  const confirmation = String(input.confirmation ?? "");

  if (ref !== CANONICAL_REF) reject("Only the canonical Integration branch may request this gate.");
  if (!/^[a-f0-9]{40}$/i.test(sourceSha) || sourceSha !== headSha) {
    reject("The supplied source SHA must exactly equal the checked-out Integration SHA.");
  }
  if (!PENDING_MIGRATIONS.includes(migrationName)) reject("Unknown migration; only the seven individually reviewed App Preview pending migrations are in scope.");
  if (!["RECONCILE_ALREADY_PRESENT", "APPLY_ONE_PENDING"].includes(operation)) {
    reject("Unknown operation; exactly one supported operation is required.");
  }
  if (RECONCILE_ONLY.has(migrationName) && operation !== "RECONCILE_ALREADY_PRESENT") {
    reject("This migration is already structurally present and may only be reconciled; historical SQL must not be re-executed.");
  }
  if (APPLY_ONLY.has(migrationName) && operation !== "APPLY_ONE_PENDING") {
    reject("This migration is structurally absent and may only be applied as one isolated migration.");
  }
  const expectedConfirmation = "HEAVIX APP PREVIEW " + operation + " " + migrationName;
  if (confirmation !== expectedConfirmation) reject("The exact operation-and-migration confirmation does not match.");

  const migrationRoot = path.resolve(
    input.migrationRoot ?? path.join(process.cwd(), "prisma", "migrations"),
  );
  validateMigrationInventory(migrationRoot);

  const migrationFile = path.join(migrationRoot, migrationName, "migration.sql");
  const actualSha256 = createHash("sha256").update(readFileSync(migrationFile)).digest("hex");
  const expectedSha256 = MIGRATION_SHA256[migrationName];
  if (actualSha256 !== expectedSha256) {
    reject("The selected migration SQL checksum differs from the reviewed Integration inventory.");
  }

  const index = PENDING_MIGRATIONS.indexOf(migrationName);
  const preHistory = [...APP_BASE_HISTORY, ...PENDING_MIGRATIONS.slice(0, index)].sort();
  const postHistory = [...preHistory, migrationName].sort();
  // Reconciliation-only migrations are already structurally present in Preview.
  // Reconstruct that schema stage offline; apply-only migrations remain absent.
  const restoreHistory = operation === "RECONCILE_ALREADY_PRESENT"
    ? [...APP_BASE_HISTORY, ...PENDING_MIGRATIONS.slice(0, 3)].sort()
    : preHistory;
  const exportPlanId = operation === "RECONCILE_ALREADY_PRESENT" || index === 3
    ? "pre-sell7-b2-grants-v1"
    : index === 4
      ? "post-sell7-b2-grants-v1"
      : index === 5
        ? "post-homepage-layout-v1"
        : "post-sms-abuse-controls-v1";
  return {
    operation,
    migrationName,
    sourceSha,
    migrationSha256: actualSha256,
    preHistory,
    postHistory,
    // The shell runner quarantines all five non-target pending directories before Prisma discovery.
    // Therefore Prisma must see the 16 base migrations plus exactly the selected target,
    // while the ledger post-history remains the full set of reconciled/applied migrations.
    visibleDirectories: [...APP_BASE_HISTORY, migrationName].sort(),
    restoreHistory,
    exportPlanId,
  };
}

function main() {
  const result = validateRequest({
    operation: process.env.OPERATION,
    migrationName: process.env.MIGRATION_NAME,
    sourceSha: process.env.SOURCE_SHA,
    headSha: process.env.GITHUB_SHA,
    ref: process.env.GITHUB_REF,
    confirmation: process.env.CONFIRMATION,
  });
  const output = [
    "migration_sha256=" + result.migrationSha256,
    "pre_count=" + result.preHistory.length,
    "pre_names=" + result.preHistory.join(","),
    "post_count=" + result.postHistory.length,
    "post_names=" + result.postHistory.join(","),
    "visible_directories=" + result.visibleDirectories.join(","),
    "restore_history=" + result.restoreHistory.join(","),
    "export_plan_id=" + result.exportPlanId,
  ].join("\n") + "\n";
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, output);
  if (process.argv.includes("--json")) {
    process.stdout.write(JSON.stringify(result) + "\n");
  } else {
    process.stdout.write("PASS: exact source SHA, one migration, operation pairing, 23-folder inventory and SQL checksum verified.\n");
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try {
    main();
  } catch (error) {
    process.stderr.write("FAIL CLOSED: " + error.message + "\n");
    process.exitCode = 1;
  }
}
