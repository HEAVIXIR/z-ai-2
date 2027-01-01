import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { describe, expect, it } from "vitest";

const workflowPath = path.join(process.cwd(), ".github/workflows/app-preview-migration-gate-v2.yml");
const runnerPath = path.join(process.cwd(), "scripts/ops/run-app-preview-migration-gate.sh");
const workflow = readFileSync(workflowPath, "utf8");
const runner = readFileSync(runnerPath, "utf8");

describe("App Preview Migration Gate v2 security contract", () => {
  it("parses as a GitHub Actions workflow and has two separate protected approvals", () => {
    const result = spawnSync("ruby", ["-e", "require 'yaml'; YAML.load_file(ARGV.fetch(0)); puts 'ok'", workflowPath], { encoding: "utf8" });
    expect(result.status, result.stderr).toBe(0);
    expect(workflow).toContain("environment: app-preview-backup-readback");
    expect(workflow).toContain("environment: heavix-preview-deploy");
    expect(workflow).toContain("AUTHORIZE APP PREVIEW ONLY");
  });

  it("requires a fresh exact-SHA B2 object, signed restore attestation and remote read-back", () => {
    expect(workflow).toContain("HEAVIX App Preview encrypted backup");
    expect(workflow).toContain("B2_EVIDENCE_PREFIX: heavix-migration-backups/app-preview/runs/");
    expect(workflow).toContain('name: HEAVIX App Preview single-migration gate v2');
    expect(workflow).toContain('name: Verify fresh encrypted App-only B2 backup and offline restore attestation');
    expect(workflow).toContain('name: Execute exactly one approved App Preview migration operation');
    expect(workflow).toContain('name: Verify B2 ciphertext read-back');
    // The restore label belongs to the separate backup workflow job; this gate verifies it through the Actions API predicate below.
    expect(workflow).toContain("minisign -Vm");
    expect(workflow).toContain("backup-provenance.sigstore.json");
    expect(workflow).toContain("gh attestation trusted-root");
    expect(workflow).toContain("gh attestation verify");
    expect(workflow).toContain("--custom-trusted-root");
    expect(workflow).toContain("--signer-workflow");
    expect(workflow).toContain("--source-ref \"$GITHUB_REF\"");
    expect(workflow).toContain("--source-digest \"$SOURCE_SHA\"");
    expect(workflow).toContain("--format json");
    expect(workflow).toContain("sourceRepositoryIdentifier");
    expect(workflow).toContain('.backup.age_version == "v1.4.0"');
    expect(workflow).toContain(".backup.post_quantum == true");
    expect(workflow).toContain('.name == "Verify B2 ciphertext read-back"');
    expect(workflow).toContain('"Validate exact migration-bound backup request (no credentials)"');
    expect(workflow).toContain("s3api head-object");
    expect(workflow).toContain("s3api get-object");
    expect(workflow).toContain("restore-attestation.json.minisig");
    expect(workflow).toContain('.backup_run_id == $backup_run_id');
    expect(workflow).not.toContain("gh run download");
    expect(workflow).not.toContain("Restore encrypted App Preview archive into disposable PostgreSQL 17");
    expect(workflow).toContain("s3api get-object");
    expect(workflow).toContain("manifest_created_at");
    expect(workflow).toContain("6 * 60 * 60");
    expect(workflow).toContain("HEAVIX_APP_PREVIEW_B2_READ_KEY_ID");
    expect(workflow).not.toContain("HEAVIX_DB_BACKUPS_B2_KEY_ID");
    expect(workflow).toContain("database_id ==");
    expect(workflow).toContain(".database.name == $database_name");
    expect(workflow).toContain('EXPECTED_DATABASE_NAME: postgres');
    expect(workflow).toContain('.database.provider_name == "heavix-app-preview"');
    expect(workflow).toContain(".restore.target_is_disposable == true");
    // The export plan is derived from the selected migration by the validator;
    // the workflow must pass that exact output through to backup verification.
    expect(workflow).toContain("EXPECTED_EXPORT_PLAN_ID: ${{ needs.validate-request.outputs.export_plan_id }}");
    expect(workflow).toContain(".export.plan_id == $plan");
    expect(workflow).toContain(".restore.schema_migration_history");
    expect(workflow).toContain(".restore.applied_migration_names");
  });

  it("keeps backup verification separate from database credentials and limits migration access to App Preview", () => {
    const backupJob = workflow.split("  verify-backup:")[1].split("  migrate-one:")[0];
    const migrationJob = workflow.split("  migrate-one:")[1];
    expect(backupJob).not.toContain("MAIN_PREVIEW_DATABASE_URL");
    expect(backupJob).not.toContain("STORE_DATABASE_URL");
    expect(migrationJob).toContain("MAIN_PREVIEW_DATABASE_URL");
    expect(migrationJob).toContain("PGSSLMODE: verify-full");
    expect(workflow).toContain("HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER");
    expect(workflow).not.toContain("7701427422680793119");
    expect(workflow).toContain("EXPECTED_DATABASE_NAME: postgres");
    expect(runner).toContain('[[ "$EXPECTED_DATABASE_NAME" == "postgres" ]]');
    expect(runner).toContain("Migration name is not in the exact reviewed allowlist.");
    expect(runner).toContain("This migration is reconciliation-only.");
    expect(runner).toContain("This migration is apply-only.");
    expect(runner).toContain("20270101190000_sms_abuse_controls");
    expect(runner).toContain("SmsAbuseCounter_resetAt_idx");
    expect(runner).toContain("SmsAbuseCounter_pkey");
    expect(runner).toContain("current_database()");
    expect(runner).toContain('sslmode") !== "verify-full"');
    expect(migrationJob).not.toContain("HEAVIX_STORE_PREVIEW_DATABASE_URL");
    expect(migrationJob).not.toContain("PRODUCTION_DATABASE_URL");
  });

  it("runs one migration only, pins exact ledger and SQL checksum, and quarantines all other pending folders", () => {
    expect(runner).toContain("EXPECTED_PRE_HISTORY");
    expect(runner).toContain("EXPECTED_POST_HISTORY");
    expect(runner).toContain("EXPECTED_MIGRATION_SHA256");
    expect(runner).toContain("default_transaction_read_only=on");
    expect(runner).toContain("prisma migrate resolve --applied");
    expect(runner).toContain("prisma migrate deploy");
    expect(runner).toContain("heavix-app-preview-migration-quarantine");
    expect(runner).toContain("EXPECTED_VISIBLE_DIRECTORIES");
    expect(runner).toContain("Recorded Prisma migration checksum does not match the reviewed SQL checksum.");
    expect(runner).not.toMatch(/prisma\s+db\s+push|migrate\s+reset|prisma\s+db\s+seed|wrangler\s+deploy/i);
  });

  it("provides a narrowly scoped App Preview-only SMS read-only preflight", () => {
    const preflightPath = path.join(process.cwd(), ".github/workflows/app-preview-sms-migration-readonly.yml");
    const preflight = readFileSync(preflightPath, "utf8");
    const result = spawnSync("ruby", ["-e", "require 'yaml'; YAML.load_file(ARGV.fetch(0)); puts 'ok'", preflightPath], { encoding: "utf8" });
    expect(result.status, result.stderr).toBe(0);
    expect(preflight).toContain("environment: preview-backup");
    expect(preflight).toContain("default_transaction_read_only=on");
    expect(preflight).toContain("sslmode");
    expect(preflight).toContain("SmsAbuseCounter");
    expect(preflight).toContain("exact 22-entry SMS precondition");
    expect(preflight).not.toContain("STORE_DATABASE_URL");
    expect(preflight).not.toContain("PRODUCTION_DATABASE_URL");
    expect(preflight).not.toContain("pg_control_system");
    expect(preflight).not.toMatch(/migrate\s+(deploy|resolve)|CREATE TABLE|DROP TABLE|wrangler\s+deploy/i);
  });

  it("has valid Bash syntax and does not contain Store or Production database credentials", () => {
    const result = spawnSync("bash", ["-n", runnerPath], { encoding: "utf8" });
    expect(result.status, result.stderr).toBe(0);
    expect(runner).not.toContain("STORE_DATABASE_URL");
    expect(runner).not.toContain("PRODUCTION_DATABASE_URL");
  });
});
