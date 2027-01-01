import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  APP_BASE_HISTORY,
  CANONICAL_REF,
  EXPECTED_MIGRATION_DIRECTORIES,
  MIGRATION_SHA256,
  PENDING_MIGRATIONS,
  validateRequest,
} from "../../scripts/ops/validate-app-preview-migration-gate.mjs";

const sourceRoot = path.join(process.cwd(), "prisma", "migrations");
const migrationRunner = readFileSync(path.join(process.cwd(), "scripts", "ops", "run-app-preview-migration-gate.sh"), "utf8");
const tempRoots = [];

function fixtureRoot(targetName, tamper = false, extraDirectory = false) {
  const root = mkdtempSync(path.join(os.tmpdir(), "heavix-migration-gate-"));
  tempRoots.push(root);
  for (const name of EXPECTED_MIGRATION_DIRECTORIES) {
    mkdirSync(path.join(root, name), { recursive: true });
  }
  const source = path.join(sourceRoot, targetName, "migration.sql");
  const destination = path.join(root, targetName, "migration.sql");
  copyFileSync(source, destination);
  if (tamper) writeFileSync(destination, readFileSync(destination, "utf8") + "\n-- tampered\n");
  if (extraDirectory) mkdirSync(path.join(root, "99999999999999_unreviewed_migration"));
  return root;
}

function request(migrationName, operation, overrides = {}) {
  const sha = "c1c32353f7c944ed2e291db54bcdc8134e1b5a28";
  return {
    operation,
    migrationName,
    sourceSha: sha,
    headSha: sha,
    ref: CANONICAL_REF,
    confirmation: "HEAVIX APP PREVIEW " + operation + " " + migrationName,
    // Exercise the reviewed 23-folder migration-gate inventory in isolation.
    migrationRoot: PENDING_MIGRATIONS.includes(migrationName)
      ? fixtureRoot(migrationName)
      : path.join(sourceRoot),
    ...overrides,
  };
}

afterEach(() => {
  for (const root of tempRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("App Preview Migration Gate v2 request contract", () => {
  it("uses an out-of-band system-identifier pin without a privileged SQL probe", () => {
    expect(migrationRunner).not.toContain("FROM pg_control_system()");
    expect(migrationRunner).toContain("EXPECTED_SYSTEM_IDENTIFIER");
    expect(migrationRunner).toContain("SELECT current_database()");
    expect(migrationRunner).toContain("EXPECTED_DATABASE_NAME|$EXPECTED_DATABASE_OID");
  });

  it("pins the seven pending migrations and their reviewed SQL checksums", () => {
    expect(APP_BASE_HISTORY).toHaveLength(16);
    expect(PENDING_MIGRATIONS).toHaveLength(7);
    for (const migration of PENDING_MIGRATIONS) {
      expect(MIGRATION_SHA256[migration]).toMatch(/^[a-f0-9]{64}$/);
    }
  });

  it("accepts exactly one operation for each of the seven reviewed migration targets", () => {
    for (const migration of PENDING_MIGRATIONS) {
      const operation = PENDING_MIGRATIONS.indexOf(migration) < 3
        ? "RECONCILE_ALREADY_PRESENT"
        : "APPLY_ONE_PENDING";
      const result = validateRequest(request(migration, operation));
      expect(result.preHistory).toHaveLength(16 + PENDING_MIGRATIONS.indexOf(migration));
      expect(result.postHistory).toHaveLength(17 + PENDING_MIGRATIONS.indexOf(migration));
      expect(result.postHistory).toContain(migration);
      expect(result.visibleDirectories).toHaveLength(17);
      expect(result.visibleDirectories).toEqual([...APP_BASE_HISTORY, migration].sort());
      if (PENDING_MIGRATIONS.indexOf(migration) === 0) {
        expect(result.visibleDirectories).toEqual(result.postHistory);
      } else {
        expect(result.visibleDirectories).not.toEqual(result.postHistory);
      }
    }
  });

  it("pins SMS as the seventh apply-only migration after all 22 prior ledger entries", () => {
    const migration = "20270101190000_sms_abuse_controls";
    const result = validateRequest(request(migration, "APPLY_ONE_PENDING"));
    expect(result.preHistory).toHaveLength(22);
    expect(result.postHistory).toHaveLength(23);
    expect(result.preHistory).not.toContain(migration);
    expect(result.postHistory).toContain(migration);
    expect(result.exportPlanId).toBe("post-sms-abuse-controls-v1");
    expect(MIGRATION_SHA256[migration]).toBe("abe33c9e1921cb7ebbddec2c3dabd4264e94af1bc29c7c7f7f0c7db7954edfbe");
    expect(() => validateRequest(request(migration, "RECONCILE_ALREADY_PRESENT"))).toThrow(/may only be applied/);
  });

  it("rejects an unknown migration and any attempt to batch multiple targets", () => {
    expect(() => validateRequest(request("20261231999999_unknown", "APPLY_ONE_PENDING"))).toThrow(/Unknown migration/);
    expect(() => validateRequest(request(PENDING_MIGRATIONS.join(","), "APPLY_ONE_PENDING"))).toThrow(/Unknown migration/);
  });

  it("rejects the wrong operation for structurally-present and structurally-absent migrations", () => {
    expect(() => validateRequest(request(PENDING_MIGRATIONS[0], "APPLY_ONE_PENDING"))).toThrow(/may only be reconciled/);
    expect(() => validateRequest(request(PENDING_MIGRATIONS[3], "RECONCILE_ALREADY_PRESENT"))).toThrow(/may only be applied/);
  });

  it("rejects wrong branch, stale SHA and missing exact confirmation", () => {
    expect(() => validateRequest(request(PENDING_MIGRATIONS[0], "RECONCILE_ALREADY_PRESENT", { ref: "refs/heads/main" }))).toThrow(/canonical Integration/);
    expect(() => validateRequest(request(PENDING_MIGRATIONS[0], "RECONCILE_ALREADY_PRESENT", { sourceSha: "0".repeat(40) }))).toThrow(/checked-out Integration SHA/);
    expect(() => validateRequest(request(PENDING_MIGRATIONS[0], "RECONCILE_ALREADY_PRESENT", { confirmation: "yes" }))).toThrow(/exact operation-and-migration confirmation/);
  });

  it("rejects a changed migration SQL checksum", () => {
    const migration = PENDING_MIGRATIONS[3];
    const root = fixtureRoot(migration, true);
    expect(() => validateRequest(request(migration, "APPLY_ONE_PENDING", { migrationRoot: root }))).toThrow(/SQL checksum differs/);
  });

  it("rejects missing or extra migration folders instead of widening Prisma discovery", () => {
    expect(() => validateRequest(request(PENDING_MIGRATIONS[6], "APPLY_ONE_PENDING", {
      migrationRoot: sourceRoot,
    }))).not.toThrow();

    const migration = PENDING_MIGRATIONS[6];
    const extra = fixtureRoot(migration, false, true);
    expect(() => validateRequest(request(migration, "APPLY_ONE_PENDING", { migrationRoot: extra }))).toThrow(/exact 23-directory/);

    const missing = mkdtempSync(path.join(os.tmpdir(), "heavix-migration-gate-missing-"));
    tempRoots.push(missing);
    for (const name of EXPECTED_MIGRATION_DIRECTORIES.slice(1)) mkdirSync(path.join(missing, name), { recursive: true });
    copyFileSync(
      path.join(sourceRoot, migration, "migration.sql"),
      path.join(missing, migration, "migration.sql"),
    );
    expect(() => validateRequest(request(migration, "APPLY_ONE_PENDING", { migrationRoot: missing }))).toThrow(/exact 23-directory/);
  });
});
