import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (file: string) => readFileSync(path.join(process.cwd(), file), "utf8");

describe("Worker-compatible password hash migration", () => {
  it("uses WebCrypto PBKDF2-HMAC-SHA256 for new hashes", () => {
    const password = read("src/lib/password.ts");
    expect(password).toContain("PBKDF2_ITERATIONS = 600_000");
    expect(password).toContain('name: "PBKDF2"');
    expect(password).toContain('hash: "SHA-256"');
    expect(password).toContain("crypto.subtle.deriveBits");
    expect(password).toContain("return `pbkdf2$sha256$");
  });

  it("keeps legacy bcrypt verification opt-in and disabled by the Cloudflare Preview config", () => {
    const password = read("src/lib/password.ts");
    const wrangler = read("wrangler.jsonc");
    expect(password).toContain('process.env.HEAVIX_AUTH_ALLOW_LEGACY_BCRYPT !== "false"');
    expect(wrangler).toContain('"HEAVIX_AUTH_ALLOW_LEGACY_BCRYPT": "false"');
    expect(wrangler.match(/"HEAVIX_AUTH_ALLOW_LEGACY_BCRYPT":/g)).toHaveLength(1);
    expect(wrangler).not.toContain('"limits"');
  });

  it("migrates a legacy bcrypt hash after successful Node/Vercel login", () => {
    const apiLogin = read("src/app/api/auth/login/route.ts");
    const serverAction = read("src/app/login/actions.ts");
    for (const source of [apiLogin, serverAction]) {
      expect(source).toContain("isLegacyBcryptHash(user.passwordHash)");
      expect(source).toContain("await hashPassword");
      expect(source).toContain("passwordHash: migratedPasswordHash");
    }
    expect(apiLogin).toContain("process.env.HEAVIX_AUTH_ALLOW_LEGACY_BCRYPT !== \"false\"");
  });

  it("binds read-only Preview inventory to the exact DB URL host, name, OID and cluster before reading users", () => {
    const inventory = read("prisma/preview-password-hash-inventory.ts");
    expect(inventory).toContain("HEAVIX_APP_PREVIEW_DATABASE_HOST");
    expect(inventory).toContain("actual.databaseName !== expectedDatabaseName");
    expect(inventory).toContain("actual.databaseOid !== expectedDatabaseOid");
    expect(inventory).toContain("actual.systemIdentifier !== expectedSystemIdentifier");
    expect(inventory).toContain("if (bcryptCount > 0 || unsupportedBcryptCount > 0 || malformedPbkdf2Count > 0)");
    expect(inventory.indexOf("await prisma.$queryRaw")).toBeLessThan(
      inventory.indexOf("await prisma.user.findMany"),
    );
    expect(inventory).not.toContain('actual.databaseName !== "postgres"');
  });

  it("does not run the old bcrypt-based one-time migration against PBKDF2 hashes", () => {
    const migration = read("prisma/migrate-passwords.ts");
    expect(migration).toContain("isLegacyBcryptHash(value) || isPbkdf2Hash(value)");
    expect(migration).toContain("await hashPassword(recovered.plaintext)");
    expect(migration).not.toContain("bcrypt.hash(");
  });

  it("defaults credential migration to dry-run and requires target, backup reference, and CAS for writes", () => {
    const migration = read("prisma/migrate-passwords.ts");
    expect(migration).toContain('process.argv.includes("--apply")');
    expect(migration).toContain("HEAVIX_PASSWORD_MIGRATION_EXPECTED_DB_HOST");
    expect(migration).toContain("HEAVIX_PASSWORD_MIGRATION_EXPECTED_DB_NAME");
    expect(migration).toContain("HEAVIX_PASSWORD_MIGRATION_EXPECTED_DB_OID");
    expect(migration).toContain("HEAVIX_PASSWORD_MIGRATION_EXPECTED_SYSTEM_IDENTIFIER");
    expect(migration).toContain("HEAVIX_PASSWORD_MIGRATION_BACKUP_REF");
    expect(migration).toContain("HEAVIX_PASSWORD_MIGRATION_APPROVED");
    expect(migration).toContain("Exact Preview database identity mismatch");
    expect(migration).toContain("where: { id: user.id, passwordHash: user.passwordHash }");
    expect(migration).toContain("write.count !== 1");
    expect(migration).toContain("dry run only; no credentials were changed");

    // An APPLY invocation must validate the explicit target before even
    // reading credential rows from the configured database.
    expect(migration.indexOf("if (applyRequested)")).toBeLessThan(
      migration.indexOf("await db.user.findMany"),
    );
  });
});
