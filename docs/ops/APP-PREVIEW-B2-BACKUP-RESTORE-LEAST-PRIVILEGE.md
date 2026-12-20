# HEAVIX App Preview — Least-Privilege Encrypted B2 Backup and Restore

**Status: design and gate contract prepared; full App Preview export/backup workflow is not yet implemented.**  
This document is a prerequisite map, not evidence that a Preview backup or restore has occurred.

## Security objective

Create a fresh, encrypted, independently restorable backup of **only** `heavix-app-preview` before any Preview migration. GitHub Actions must never receive the App Preview database URL or an unrestricted PostgreSQL credential in the backup job. Store and Production databases are out of scope.

## Required flow

```text
GitHub Actions (no DB URL)
       |
       | short-lived signed export request
       v
HEAVIX Preview internal export endpoint
       |
       | allowlisted SELECT-only Prisma facade
       | repeatable-read snapshot, bounded pages
       v
Encrypted export stream to runner
       |
       | age encryption using public recipient only
       v
Backblaze B2 (bucket-scoped write-only key)
       |
       | separate bucket-scoped read-only key
       v
Ciphertext read-back + SHA-256 verification
       |
       v
Offline restore operator
       |
       | private age key stays offline
       | disposable PostgreSQL 17 restore
       | row/FK/index/sequence verification
       | minisign restore attestation
       v
Protected Migration Gate v2
```

## 1. App-mediated export endpoint

Implement an internal-only route on the HEAVIX Preview Worker. The route must:

- Accept a signed, short-lived, single-use request bound to the exact Integration SHA, App Preview database identity, backup operation ID, and expiry.
- Accept no SQL, table name, column name, or arbitrary query from the caller.
- Use a checked-in, reviewed allowlist of every App model/table and every exported scalar field. The initial two-model CI proof is not sufficient.
- Expose only fixed `findMany`-style reads through an immutable facade. Block create/update/delete, raw SQL, unsafe SQL, and arbitrary Prisma delegates.
- Read a consistent snapshot with repeatable-read semantics and stable primary-key pagination.
- Enforce per-table row limits, total byte limits, request timeouts, and a maximum export duration.
- Stream a versioned JSONL or equivalent logical archive with exact table/model counts, schema version, snapshot timestamp, database name/OID/system identifier, and SHA-256 manifest.
- Audit the export operation without logging row contents, tokens, credentials, or personal data.
- Return no database connection string or credential to the caller.

The registry must cover the complete App Preview schema and restore dependency order. A partial catalog-only export must never be labelled a database backup.

## 2. Encryption and B2 upload

The GitHub backup job receives only:

- A short-lived export capability for the Preview endpoint.
- An age **public recipient** (never the private identity).
- A bucket-scoped B2 write-only application key, limited to the dedicated backup bucket and required object prefix.

The job must:

1. Download the logical export over authenticated HTTPS.
2. Validate the export manifest, row counts, size bounds, source SHA, and App Preview identity.
3. Encrypt the stream with age before any B2 upload.
4. Upload to a unique immutable object key under `heavix-migration-backups/app-preview/`.
5. Record ciphertext byte length and SHA-256 in a manifest.
6. Never delete or overwrite prior backup objects.

## 3. Read-back verification

A separate verification job uses a **different bucket-scoped read-only B2 key**. It must:

- Read object metadata and confirm exact byte length.
- Download the ciphertext again from B2.
- Recompute SHA-256 and compare with the signed manifest.
- Reject an object outside the App Preview prefix.
- Reject a backup older than six hours for migration authorization.

The read-back job must not receive a database URL, age private key, or B2 write/delete permission.

## 4. Offline restore and attestation

The age private key and minisign signing key remain outside GitHub Actions.

An offline restore operator must:

1. Download the exact B2 ciphertext and verify its SHA-256.
2. Decrypt it outside GitHub Actions.
3. Create a fresh disposable PostgreSQL 17 target.
4. Recreate schema from the exact pinned Integration migration history.
5. Import every allowlisted App table in dependency order.
6. Verify table row counts, deterministic table digests, primary/unique constraints, foreign keys, sequences, and migration ledger.
7. Confirm the restore target is disposable and is not Preview, Store, or Production.
8. Sign a restore attestation with the offline minisign private key.

The signed attestation binds the exact manifest SHA-256, source SHA, database identity, backup object key, migration name, operation, restore target, and PASS result. Only the public verification key is stored in GitHub variables.

## 5. Migration Gate v2 integration

The gate requires all of the following before a write operation:

- Exact current Integration SHA and reviewed migration SQL checksum.
- Exact `heavix-app-preview` database name, OID, and PostgreSQL system identifier.
- Explicit `sslmode=verify-full`.
- Exact pre-migration ledger and no unfinished/rolled-back records.
- Fresh (maximum six-hour) App-only encrypted B2 object.
- Successful B2 ciphertext read-back with matching SHA-256.
- Valid offline-signed restore attestation for the exact source SHA and named migration.
- Separate protected `preview-backup` and `heavix-preview-deploy` environment approvals.
- One named migration and one operation per run.

No Store or Production credentials are provided to either job.

## Current blockers (verified in repository)

1. The existing `b2-archive.yml` intentionally refuses the full-access Prisma credential; this is correct and must remain fail-closed.
2. The legacy `prisma-preview-backup-to-b2.yml` is not acceptable as the new path: it is paired App/Store, places the age identity in Actions, and does not provide the required independent offline restore attestation.
3. `src/app/api/admin/backup/route.ts` uses local process execution/backup scripts and is disabled by default; that execution model is not a Cloudflare Workers backup service.
4. `scripts/backup/prisma-logical-export-proof.ts` is a disposable CI proof for only App Brand and Store CarModel rows. It is not a complete App Preview backup or restore.
5. The internal App Preview export endpoint and complete model/field registry do not yet exist.
6. Dedicated B2 write-only and read-only keys, the age public recipient, offline signing public key, and verified App Preview OID/system-identifier pins must be configured in protected environments. Secret values must never be pasted into chat or committed.

## Prohibited shortcuts

- Do not use the unrestricted App Preview URL in the backup job.
- Do not use the Store or Production database.
- Do not place an age private identity or minisign private key in GitHub Actions.
- Do not call a partial logical export a full database backup.
- Do not bypass B2 read-back or offline restore.
- Do not use `db push`, seed, blanket `migrate deploy`, or any Preview/Production migration outside Migration Gate v2.
