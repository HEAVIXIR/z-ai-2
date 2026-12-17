/* ============================================================
   prisma/migrate-passwords.ts — guarded one-time credential migration.

   SAFETY:
   - Default mode is DRY RUN. It reports counts only and never writes.
   - Preview-only: HEAVIX_ENV must be exactly preview.
   - Every run requires exact DATABASE_URL host/name, database OID and
     PostgreSQL system identifier before any User rows are read.
   - Mutation additionally requires --apply, a verified backup reference,
     and HEAVIX_PASSWORD_MIGRATION_APPROVED=YES.
   - The backup reference is an audit input, NOT proof that a backup is
     valid or restorable. Verify restoreability independently before apply.
   - Each write uses compare-and-swap against the exact original hash so a
     concurrent password reset is never overwritten.
   - Malformed PBKDF2 or unsupported bcrypt records stop the whole run.

   Apply example (only after independently verifying target + restore):
     HEAVIX_ENV=preview \
     HEAVIX_PASSWORD_MIGRATION_EXPECTED_DB_HOST=<exact-db-host> \
     HEAVIX_PASSWORD_MIGRATION_EXPECTED_DB_NAME=<exact-db-name> \
     HEAVIX_PASSWORD_MIGRATION_EXPECTED_DB_OID=<exact-db-oid> \
     HEAVIX_PASSWORD_MIGRATION_EXPECTED_SYSTEM_IDENTIFIER=<cluster-id> \
     HEAVIX_PASSWORD_MIGRATION_BACKUP_REF=<verified-backup-reference> \
     HEAVIX_PASSWORD_MIGRATION_APPROVED=YES \
     bun run prisma/migrate-passwords.ts --apply

   This script is never run by CI and must not be executed against Production
   without a separately approved and verified backup/recovery gate.
   ============================================================ */

import { PrismaClient } from "@prisma/client";
import { hashPassword, isLegacyBcryptHash, isPbkdf2Hash } from "../src/lib/password";

const db = new PrismaClient();

const HEAVIX_PREFIX = "heavix:";

function looksLikeSupportedHash(value: string): boolean {
  return isLegacyBcryptHash(value) || isPbkdf2Hash(value);
}

/**
 * Recover only the legacy formats this migration understands. Unknown
 * hash-like/encoded values fail closed; never hash an unknown hash as if it
 * were a user's plaintext password, which would silently lock out the user.
 */
function recoverPlaintext(stored: string): { plaintext: string; source: string } | null {
  // Detect the legacy base64 obfuscation: base64 of `heavix:<pw>`.
  if (stored.startsWith("aGVhdml4Og")) {
    try {
      const decoded = Buffer.from(stored, "base64").toString("utf-8");
      if (decoded.startsWith(HEAVIX_PREFIX) && decoded.length > HEAVIX_PREFIX.length) {
        return { plaintext: decoded.slice(HEAVIX_PREFIX.length), source: "legacy-base64" };
      }
    } catch {
      /* refuse malformed legacy encoding */
    }
    return null;
  }

  // Supported bcrypt/PBKDF2 are handled separately. Refuse other common
  // encoded/hash formats rather than converting their representation.
  if (
    stored.startsWith("$") ||
    stored.startsWith("pbkdf2$") ||
    /^(?:argon2|scrypt|sha(?:1|224|256|384|512)\$)/i.test(stored) ||
    /^[A-Za-z0-9+/]{40,}={0,2}$/.test(stored)
  ) {
    return null;
  }
  return stored ? { plaintext: stored, source: "plaintext" } : null;
}

async function main(): Promise<void> {
  const applyRequested = process.argv.includes("--apply");

  // This script is Preview-only. Production credentials require a separate,
  // owner-approved migration runbook and are never accepted here.
  if (process.env.HEAVIX_ENV !== "preview") {
    throw new Error("[migrate-passwords] HEAVIX_ENV must be exactly preview.");
  }

  const databaseUrl = process.env.DATABASE_URL;
  const expectedHost = process.env.HEAVIX_PASSWORD_MIGRATION_EXPECTED_DB_HOST?.trim();
  const expectedDatabaseName = process.env.HEAVIX_PASSWORD_MIGRATION_EXPECTED_DB_NAME?.trim();
  const expectedDatabaseOid = process.env.HEAVIX_PASSWORD_MIGRATION_EXPECTED_DB_OID?.trim();
  const expectedSystemIdentifier = process.env.HEAVIX_PASSWORD_MIGRATION_EXPECTED_SYSTEM_IDENTIFIER?.trim();
  const backupRef = process.env.HEAVIX_PASSWORD_MIGRATION_BACKUP_REF?.trim();
  let actualHost = "";
  let urlDatabaseName = "";
  try {
    const parsed = databaseUrl ? new URL(databaseUrl) : null;
    actualHost = parsed?.host ?? "";
    urlDatabaseName = parsed ? decodeURIComponent(parsed.pathname.replace(/^\/+/, "")) : "";
  } catch {
    actualHost = "";
    urlDatabaseName = "";
  }

  if (
    !actualHost || !expectedHost || actualHost !== expectedHost ||
    !urlDatabaseName || !expectedDatabaseName || urlDatabaseName !== expectedDatabaseName ||
    !expectedDatabaseOid || !/^[0-9]{1,20}$/.test(expectedDatabaseOid) ||
    !expectedSystemIdentifier || !/^[0-9]{1,20}$/.test(expectedSystemIdentifier)
  ) {
    throw new Error("[migrate-passwords] Refusing to read credentials: exact Preview DB host, name, OID and system identifier are required.");
  }

  if (applyRequested && (!backupRef || process.env.HEAVIX_PASSWORD_MIGRATION_APPROVED !== "YES")) {
    throw new Error("[migrate-passwords] APPLY refused: a verified backup reference and HEAVIX_PASSWORD_MIGRATION_APPROVED=YES are required.");
  }

  // Verify the exact cluster/database before reading any User row.
  const identity = await db.$queryRaw<
    Array<{ databaseName: string; databaseOid: string; systemIdentifier: string }>
  >`
    SELECT
      current_database() AS "databaseName",
      (SELECT oid::text FROM pg_database WHERE datname = current_database()) AS "databaseOid",
      (SELECT system_identifier::text FROM pg_control_system()) AS "systemIdentifier"
  `;
  const actual = identity[0];
  if (
    !actual ||
    actual.databaseName !== expectedDatabaseName ||
    actual.databaseOid !== expectedDatabaseOid ||
    actual.systemIdentifier !== expectedSystemIdentifier
  ) {
    throw new Error("[migrate-passwords] Exact Preview database identity mismatch; no user rows were read.");
  }

  if (applyRequested) {
    console.log(`[migrate-passwords] confirmed Preview DB: ${actualHost}/${actual.databaseName} (OID ${actual.databaseOid})`);
    console.log("[migrate-passwords] backup reference supplied; restoreability must have been verified independently.");
  }

  const users = await db.user.findMany({
    select: { id: true, passwordHash: true },
  });

  const malformedPbkdf2 = users.filter(
    (user) => user.passwordHash.startsWith("pbkdf2$") && !isPbkdf2Hash(user.passwordHash),
  );
  const unsupportedBcrypt = users.filter(
    (user) => /^\$2[aby]\$/.test(user.passwordHash) && !isLegacyBcryptHash(user.passwordHash),
  );
  if (malformedPbkdf2.length > 0 || unsupportedBcrypt.length > 0) {
    console.error(
      "[migrate-passwords] Refusing to continue: " +
      malformedPbkdf2.length + " malformed PBKDF2 and " +
      unsupportedBcrypt.length + " unsupported bcrypt record(s) require manual review.",
    );
    process.exitCode = 1;
    return;
  }

  const pbkdf2Count = users.filter((user) => isPbkdf2Hash(user.passwordHash)).length;
  const legacyBcryptCount = users.filter((user) => isLegacyBcryptHash(user.passwordHash)).length;
  const toMigrate = users.filter((user) => !looksLikeSupportedHash(user.passwordHash));
  const unsupportedLegacyCount = toMigrate.filter((user) => recoverPlaintext(user.passwordHash) === null).length;
  if (unsupportedLegacyCount > 0) {
    console.error(`[migrate-passwords] Refusing to continue: ${unsupportedLegacyCount} unknown hash-like/encoded credential(s) require manual review.`);
    process.exitCode = 1;
    return;
  }

  console.log(`[migrate-passwords] mode:               ${applyRequested ? "APPLY" : "DRY RUN"}`);
  console.log(`[migrate-passwords] total users:        ${users.length}`);
  console.log(`[migrate-passwords] PBKDF2 hashes:      ${pbkdf2Count}`);
  console.log(`[migrate-passwords] supported bcrypt:   ${legacyBcryptCount}`);
  console.log(`[migrate-passwords] unsupported/legacy: ${toMigrate.length}`);
  if (legacyBcryptCount > 0) {
    console.log("[migrate-passwords] IMPORTANT: supported bcrypt hashes are not migrated by this script; accounts with bcrypt require a password reset or an explicitly approved legacy-bcrypt path.");
  }

  if (!applyRequested) {
    console.log("[migrate-passwords] dry run only; no credentials were changed.");
    console.log("[migrate-passwords] pass --apply only after verifying the target and a restorable backup.");
    return;
  }

  if (toMigrate.length === 0) {
    console.log("[migrate-passwords] nothing to do. All passwords use a supported hash format.");
    return;
  }

  let migrated = 0;
  let recoveredFromLegacy = 0;
  let recoveredFromPlaintext = 0;
  const failures: { reason: string }[] = [];

  for (const user of toMigrate) {
    try {
      const recovered = recoverPlaintext(user.passwordHash);
      if (!recovered) throw new Error("unsupported legacy credential format; manual review required");
      const newHash = await hashPassword(recovered.plaintext);
      const write = await db.user.updateMany({
        where: { id: user.id, passwordHash: user.passwordHash },
        data: { passwordHash: newHash },
      });
      if (write.count !== 1) {
        failures.push({ reason: "credential changed concurrently; compare-and-swap skipped the write" });
        continue;
      }
      migrated += 1;
      if (recovered.source === "legacy-base64") recoveredFromLegacy += 1;
      else recoveredFromPlaintext += 1;
      console.log(`  ✓ migrated one legacy credential (${recovered.source} → PBKDF2)`);
    } catch (err: any) {
      const reason = err?.message ?? String(err);
      failures.push({ reason });
      console.error("  ✗ one credential migration failed: " + reason);
    }
  }

  console.log("");
  console.log("[migrate-passwords] done.");
  console.log(`  migrated (from plaintext):       ${recoveredFromPlaintext}`);
  console.log(`  migrated (from legacy base64):   ${recoveredFromLegacy}`);
  console.log(`  total migrated:                  ${migrated}`);
  console.log(`  failures:                        ${failures.length}`);
  if (failures.length > 0) {
    console.log("[migrate-passwords] FAILURES:");
    for (const [index, failure] of failures.entries()) {
      console.log(`  - record ${index + 1}: ${failure.reason}`);
    }
    process.exitCode = 1;
  }
}

main()
  .catch((err) => {
    console.error("[migrate-passwords] FATAL:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
