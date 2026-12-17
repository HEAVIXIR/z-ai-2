import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const migration = readFileSync(
  path.join(process.cwd(), "prisma/migrate-passwords.ts"),
  "utf8",
);

describe("Preview password migration inventory safety", () => {
  it("reports PBKDF2 and bcrypt counts separately without exposing user identifiers", () => {
    expect(migration).toContain("PBKDF2 hashes:");
    expect(migration).toContain("supported bcrypt:");
    expect(migration).toContain("unsupported/legacy:");
    expect(migration).not.toContain("user.email");
    expect(migration).not.toContain("user.mobile");
  });

  it("does not imply this script can migrate one-way bcrypt hashes", () => {
    expect(migration).toContain("supported bcrypt hashes are not migrated by this script");
    expect(migration).toContain("accounts with bcrypt require a password reset");
    expect(migration).toContain("isLegacyBcryptHash(user.passwordHash)");
  });

  it("remains dry-run by default and only writes when --apply is explicitly passed", () => {
    expect(migration).toContain('process.argv.includes("--apply")');
    expect(migration).toContain('if (!applyRequested)');
    expect(migration).toContain("dry run only; no credentials were changed.");
    expect(migration).toContain("compare-and-swap");
  });
  it("requires exact Preview host, database name, OID and cluster identity before reading credentials", () => {
    expect(migration).toContain('process.env.HEAVIX_ENV !== "preview"');
    expect(migration).toContain("HEAVIX_PASSWORD_MIGRATION_EXPECTED_DB_HOST");
    expect(migration).toContain("HEAVIX_PASSWORD_MIGRATION_EXPECTED_DB_NAME");
    expect(migration).toContain("HEAVIX_PASSWORD_MIGRATION_EXPECTED_DB_OID");
    expect(migration).toContain("HEAVIX_PASSWORD_MIGRATION_EXPECTED_SYSTEM_IDENTIFIER");
    expect(migration).toContain("Exact Preview database identity mismatch; no user rows were read.");
    expect(migration.indexOf("await db.$queryRaw")).toBeLessThan(migration.indexOf("await db.user.findMany"));
  });

  it("refuses unknown hash-like credentials instead of rehashing their stored representation", () => {
    expect(migration).toContain("unknown hash-like/encoded credential(s) require manual review");
    expect(migration).toContain("unsupported legacy credential format; manual review required");
    expect(migration).not.toContain("best-effort fallback");
  });

  it("requires a verified backup and explicit approval for APPLY", () => {
    expect(migration).toContain("HEAVIX_PASSWORD_MIGRATION_BACKUP_REF");
    expect(migration).toContain('HEAVIX_PASSWORD_MIGRATION_APPROVED !== "YES"');
  });

});
