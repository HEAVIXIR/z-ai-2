import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
const root = process.cwd();
const shell = readFileSync(path.join(root, "scripts/backup/restore-app-preview-offline.sh"), "utf8");
const restore = readFileSync(path.join(root, "scripts/backup/restore-app-preview-offline.ts"), "utf8");
const route = readFileSync(path.join(root, "src/app/api/internal/backup/app-preview-export/route.ts"), "utf8");
describe("App Preview offline restore safety contract", () => {
  it("fails closed to a local disposable PostgreSQL 17 database", () => {
    expect(shell).toContain('test "${HEAVIX_RESTORE_TARGET:-}" = "disposable-postgresql-17"');
    expect(shell).not.toContain("\\${");
    expect(shell).toContain('test "${HEAVIX_ALLOW_DISPOSABLE_RESTORE:-}" = "1"');
    expect(shell).toContain("Refusing non-local restore target.");
    expect(shell).toContain("heavix_restore_[a-z0-9_]+");
    expect(restore).toContain("Restore target must be PostgreSQL 17.");
  });
  it("keeps Age and minisign private keys outside the repository and pins PQ Age", () => {
    expect(shell).toContain('test "$(age --version)" = "v1.4.0"');
    expect(shell).toContain("AGE-SECRET-KEY-PQ-1");
    expect(shell).toContain("Private key files must remain outside the repository.");
    expect(shell).toContain("minisign -S -s");
    expect(shell).toContain("gh attestation verify");
    expect(shell).toContain("--custom-trusted-root");
    expect(shell).toContain("--source-ref");
    expect(shell).toContain("--source-digest");
    expect(shell).toContain("BACKUP_RUN_ID");
    expect(shell).toContain("sourceRepositoryIdentifier");
    expect(shell).toContain("PROVENANCE_BUNDLE");
    expect(shell).toContain("HEAVIX_UPLOAD_RESTORE_ATTESTATION");
  });
  it("uses only the protected out-of-band cluster identity pin", () => {
    expect(route).not.toContain("pg_control_system");
    expect(route).toContain("system_identifier: systemIdentifier");
    expect(route).toContain("getAppPreviewExportPlan");
    expect(route).toContain("Requested source SHA does not match");
    expect(route).toContain("migration_name,operation,source_sha");
    expect(route).toContain("protected out-of-band Worker pin");
    expect(restore).toContain('system_identifier_source, "protected-out-of-band-pin"');
  });
  it("binds the restore attestation to exact source, manifest, migration and operation", () => {
    expect(shell).toContain('test "$SOURCE_SHA" = "$(git rev-parse HEAD)"');
    expect(restore).toContain("manifestSha256");
    expect(restore).toContain('manifest.workflow_run_attempt, "1"');
    expect(restore).toContain('manifest.backup_run_id + "/app-preview.ndjson.age"');
    expect(restore).toContain("manifest.export.format, APP_PREVIEW_EXPORT_FORMAT");
    expect(restore).toContain("getAppPreviewExportPlan");
    expect(restore).toContain("manifest.export.plan_id, plan.planId");
    expect(restore).toContain("applied_migration_names: parsed.restoreHistory");
    expect(shell).toContain("node scripts/ops/validate-app-preview-migration-gate.mjs --json");
    expect(shell).toContain('cp -a "prisma/migrations/$migration_name"');
    expect(shell).toContain('--schema="$WORK_DIR/prisma/schema.prisma"');
    expect(restore).toContain("migration_name: migrationName");
    expect(restore).toContain("operation,");
    expect(restore).toContain('target: "disposable-postgresql-17"');
    expect(restore).toContain("model_sha256");
    expect(restore).toContain("fkCount");
    expect(restore).toContain("migrations");
  });
});
