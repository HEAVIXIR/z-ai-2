# Prisma Postgres export and recovery decision

**Status:** Proposed architecture decision; no database access authorized  
**Date:** 2026-11-06  
**Scope:** App Preview and Store Preview only; Production is excluded  
**Related:** PR #188 (B2 archive foundation), PR #200 (OpenNext runtime proof)

## Decision summary

Keep the database archive dispatch hard-blocked. Do not put Prisma Postgres connection strings in GitHub Actions and do not run the current `pg_dump` workflow against Prisma credentials.

The current provider access model does not offer a database-enforced, custom read-only role. The repository's existing backup endpoint is a Node.js/container implementation that invokes Bash and `pg_dump`, writes plaintext SQL files to a writable local filesystem, and consumes the application's database URLs. It is not a Cloudflare Workers backup implementation. PR #200 now returns 404 from this endpoint unless `HEAVIX_BACKUP_EXECUTION_ENABLED=true`; that opt-in must remain unset for Workers and serverless deployments.

No replacement export mechanism is approved by this document. It records the options and the evidence required before one can be selected.

## Verified repository and provider facts

1. `package.json` on `main` pins `prisma` and `@prisma/client` to `6.19.3`. Prisma documentation currently describes application-layer read filtering middleware for Prisma ORM 8; that documentation is not proof that the same control exists or behaves identically in this repository's Prisma 6 runtime.
2. The existing `src/app/api/admin/backup/route.ts` imports `node:child_process`, `node:fs/promises`, and `node:path`, invokes `bash scripts/backup.sh`, and expects files under `./backups`.
3. `scripts/backup.sh` runs paired `pg_dump` processes and writes plaintext `main.sql` and `store.sql` before producing checksums. Checksums detect accidental corruption; they do not provide confidentiality or prove a restore works.
4. PR #200 adds a default-off `HEAVIX_BACKUP_EXECUTION_ENABLED` guard and documents that this implementation requires a real Node process, Bash, `pg_dump`, and writable filesystem. Do not enable it in Cloudflare Workers.
5. Prisma's official Postgres FAQ states that custom PostgreSQL roles are not supported and recommends enforcing read-only behavior in the application when needed. The Prisma connection model gives credentials for a database the same database user/access; creating another connection string is not a least-privilege workaround.
6. Prisma's official Free-plan documentation states that automated backups are not included on Free. Paid snapshots are excluded by the project's zero-budget constraint. Do not infer the current workspace billing plan from incomplete metadata.
7. The current B2 archive workflow is manual-only, and its code-level `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false` hard gate must remain false until a different architecture is approved and independently tested.

Official references:
- https://www.prisma.io/docs/postgres/database/connecting-to-your-database
- https://www.prisma.io/docs/postgres/faq
- https://www.prisma.io/docs/postgres/database/backups
- https://www.prisma.io/pricing

## Options considered

### A. GitHub Actions + Prisma direct connection + pg_dump

**Rejected.** The credential would be full-access under the current provider model, and would be stored in GitHub Actions. This violates the current least-privilege gate and increases the blast radius of workflow compromise. Do not add Preview database URL secrets or use repository variables to bypass the code-level hard gate.

### B. Reuse the existing admin backup endpoint on Workers

**Rejected.** The implementation requires child-process execution, Bash, `pg_dump`, and a writable local filesystem. Cloudflare Workers do not provide this execution model. A successful route smoke test with no database credentials does not prove backup capability. Keep `HEAVIX_BACKUP_EXECUTION_ENABLED` unset in Worker environments.

### C. Application-mediated logical export

**Possible only as a separate, explicitly limited recovery product. Not a full PostgreSQL backup.**

A dedicated export component could use a strict allowlist of models/fields and application-layer read-only enforcement, with bounded pagination, consistent-snapshot semantics, versioned manifests, deterministic ordering, encryption before off-host storage, and a separately tested importer. It must not expose arbitrary SQL, Prisma raw/unsafe methods, unrestricted model delegates, or caller-controlled model/field names.

Before implementation:
- Verify the exact Prisma 6.11.1 extension/middleware behavior; do not rely on Prisma ORM 8 documentation as proof.
- Prove that every export query is read-only and that write/raw/unsafe/transaction escape paths fail closed.
- Inventory both App and Store schemas and explicitly define the model/field allowlists.
- Define referential ordering, relation handling, null/enum/date/decimal/bytes serialization, pagination under concurrent writes, and idempotent import behavior.
- Record schema/migration fingerprints and export format version.
- Ensure secrets, password hashes, payment credentials, session tokens, and other sensitive fields are excluded or separately protected by an explicit data classification decision.
- Test export/import on disposable local PostgreSQL 17 fixtures with integrity checks and a complete application-level recovery rehearsal.

This option only restores the explicitly exported application data. It does not replace PostgreSQL DDL, extensions, roles, grants, triggers, arbitrary sequences, or other cluster/database state unless separately designed and tested.

### D. Operator-controlled local pg_dump

**Not approved yet; potential exception requiring a separate risk decision.**

A local, isolated runner could avoid placing full-access credentials in GitHub Actions and could encrypt output with age before any off-host transfer. However, it still uses a full-access Prisma credential and does not satisfy a strict database-enforced least-privilege requirement. It must not be treated as approved merely because it runs locally.

Any proposal must first establish both Preview destinations without exposing credential values, independently prove database identity, keep credentials out of source control and CI, avoid plaintext persistence, encrypt before upload, define bounded retention, and complete a real PostgreSQL 17 restore rehearsal. No Production endpoint or credential is in scope.

### E. Move to a provider with database-enforced read-only roles or managed recovery

**Deferred.** A provider migration changes data residency, connection semantics, operational limits, and deployment risk. It is not a zero-risk fix for this blocker and requires a separate cost/feature/restore comparison. No migration or paid service is authorized here.

## Mandatory gates before any Preview database contact

1. Independently verify that the two intended connection destinations are the dedicated App Preview and Store Preview databases. Never print, hash, compare, or expose secret values.
2. Establish durable identity evidence for each destination; a hostname/IP or postmaster start-time fingerprint alone is insufficient.
3. Confirm that the operation is read-only by design and enforceable in the selected architecture. A comment, environment variable, repository variable, or UI label is not proof.
4. Keep App Preview and Store Preview strictly separated. Production must be unreachable from the selected workflow and must remain excluded.
5. Define export scope, data classification, size/time limits, encryption, B2 retention/version caps, key custody, and recovery ownership.
6. Test decryption and restore into a disposable isolated PostgreSQL 17 target. Verify schema, row counts or equivalent integrity invariants, indexes/constraints, and application smoke tests.
7. Obtain a fresh independent review of the exact commit and its CI results before considering removal of any hard gate.

## Current state

- No database connection, SQL, introspection, migration, seed, write, dump, or restore was performed for this decision.
- No B2 object was uploaded.
- No Worker upload/deployment, DNS change, Production operation, or merge was performed.
- PR #188 remains Draft/Open/Unmerged; this document does not authorize archive dispatch.
- The B2 bucket's current `Keep all versions` lifecycle is unbounded. A bounded retention and storage cap remain required.
- The offline age private identity and its recovery copies have not yet completed an independently verified recovery rehearsal.

## Next engineering step

Build a disposable-fixture proof of the application-mediated logical export's safety boundaries against the repository's pinned Prisma Client 6.19.3, without any Preview or Production connection. In parallel, document the complete App and Store model inventories and classify exportable versus excluded data. Keep the archive workflow hard-blocked throughout.


## Integration carry-forward — 2026-12-18

This archive foundation is preserved as source material in canonical Integration. Its workflow is intentionally static-validation-only for pull requests and manual-dispatch-only for the archive path. The dispatch gate and archive job are restricted to the canonical Integration branch. The code-level Prisma full-access credential blocker remains hard-coded false; no archive job can proceed until a separately reviewed least-privilege export architecture replaces the current direct pg_dump path. The workflow does not authorize or perform Production backups, migrations, seeds, or deployments.

The B2 archive is not certified complete: the full remote-object read-back, offline decrypt, and isolated PostgreSQL 17 restore from those exact B2 objects remain unproven. Retention and storage caps, recovery-key custody verification, and Preview identity re-attestation remain required. Do not dispatch the archive workflow during this carry-forward.

## Integration engineering proof — 2026-12-19 (pending exact-head CI)

The Integration implementation is being added as a disposable CI-only proof, not as a production backup feature:

- Actual dependency pins are prisma=6.19.3 and @prisma/client=6.19.3; the Store client is generated from the same pinned Prisma toolchain. Any older 6.11.1 statement is superseded by this observed manifest.
- The proof uses fixed allowlists only: App Brand fields and Store CarModel fields. It does not accept model names, field names, filters, SQL, or identifiers from callers.
- The read facade exposes only findMany on the one fixed delegate per database. Delegate writes and raw/unsafe methods are rejected by the facade; no unrestricted Prisma client or transaction object is returned.
- Each database is read in its own PostgreSQL RepeatableRead transaction, with ID-ordered keyset pagination (100 rows/page), a 5,000-row per-model ceiling, and a 25 MiB plaintext ceiling. App and Store snapshots are explicitly not globally atomic.
- The fixture payload is canonicalized, encrypted in memory with AES-256-GCM, and checked with SHA-256 plus GCM authentication. The key is ephemeral and is not persisted or emitted.
- Restore is tested only into two empty, local PostgreSQL 17 CI databases with exact database-name/host guards. Import is fixed to Brand.createMany and CarModel.createMany; there is no generic importer. Cross-database restore is not atomic.
- This is a narrow application-data proof, not a complete App/Store backup. It does not include credentials, user accounts, payments, orders, audit logs, arbitrary schema objects, sequences, extensions, roles, or grants. It does not replace the blocked B2 pg_dump workflow.
- No Preview or Production database is referenced by the proof. The full-access Prisma credential limitation remains; application-layer restrictions do not create database-enforced least privilege.

The exact implementation and its PostgreSQL 17 CI proof are pending. Do not remove the B2 hard gate or claim archive readiness until the new exact-head CI run passes, the design is independently reviewed, and a separate recovery decision is approved.


## Integration fixture evidence update — 2026-12-19 (supersedes the earlier "Next engineering step" status)

The canonical Integration head `951be3480915d3ab1634f4463ad3f97d147801c4` now contains a disposable-fixture proof at `scripts/backup/prisma-logical-export-proof.ts`, executed by exact-head PR CI run [50493901714](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50493901714).

What this proof demonstrates:
- It runs only when explicitly opted in and rejects non-local database URLs. The four targets are disposable local PostgreSQL databases: App source `heavix_test`, Store source `heavix_store_test`, App restore target `heavix_export_restore_test`, and Store restore target `heavix_export_store_restore_test`.
- It is pinned to Prisma Client 6.19.3, matching the repository's `package.json`.
- The only exported model/field sets are App `Brand` and Store `CarModel`; it does not claim whole-schema coverage.
- It uses fixed field selections, ID-ordered keyset pagination (page size 100), a maximum of 5,000 rows per model and 25 MiB plaintext, and RepeatableRead independently within each database. App and Store snapshots are not globally atomic.
- It encrypts the serialized fixture with AES-256-GCM using an ephemeral in-memory key, validates SHA-256 and authenticated decryption, rejects a tampered ciphertext, restores into empty disposable targets, and compares restored rows with the exported rows.
- The CI run completed the step "Prisma logical export safety + encrypted restore proof (disposable PostgreSQL 17 only)" successfully.

What this proof does NOT demonstrate:
- It is not a full PostgreSQL backup and does not include arbitrary tables, DDL, extensions, roles, grants, triggers, all sequences, or complete App/Store referential graphs.
- The read-only facade is an application-code boundary for this fixed proof, not a database-enforced read-only role. The underlying Prisma credentials remain full-access.
- No Preview or Production database was accessed; no B2 object was uploaded; no full archive, remote read-back, offline-key recovery, or full restore was performed.
- It does not satisfy or remove the hard gate in `.github/workflows/b2-archive.yml`. Keep `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false` and the archive workflow fail-closed until a separately reviewed architecture establishes enforceable least privilege and completes the full recovery rehearsal.

Therefore the earlier proposed next step "build a disposable-fixture proof against Prisma 6.19.3" is complete for this deliberately narrow two-model proof. The separate next step is to expand/review the export inventory and architecture without representing this fixture as a full backup or enabling the B2 archive gate.
