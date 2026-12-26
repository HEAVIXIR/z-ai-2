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

- A separate owner-dispatched paired Preview workflow run #50629818034 did connect to App Preview and Store Preview, run pg_dump, upload/read-back paired B2 ciphertext, decrypt with the AGE_IDENTITY GitHub Actions secret, and restore into disposable PostgreSQL 17 containers. This is not the approved least-privilege/offline-key architecture and does not change this decision.
- Run #50629818034 uploaded paired objects under `preview/paired/...`; it did not create the App-only `heavix-migration-backups/app-preview/runs/...` objects or an offline restore attestation.
- No Worker deployment, DNS change, Production operation, or Production database access was performed by run #50629818034. The run did read Preview databases and write paired B2 objects.
- PR #188 remains Draft/Open/Unmerged; this document does not authorize archive dispatch.
- The B2 bucket's current `Keep all versions` lifecycle is unbounded. A bounded retention and storage cap remain required.
- The offline age private identity and its recovery copies have not yet completed an independently verified recovery rehearsal.

## Next engineering step

The disposable-fixture proof and schema inventory work is now complete on Integration: PR #752 added the App/Store model and field inventory contract; PR #753 added the typed 123-model App Preview manifest and full local PostgreSQL 17 export/restore proof. The full proof is CI-only and does not create database-enforced least privilege.

The next step is a dedicated App Preview-only, application-mediated export endpoint. It must use the static manifest, fixed model/field scope, a findMany-only facade, bounded RepeatableRead/keyset pagination, strict GitHub OIDC claims, and the existing Worker database identity guard. The GitHub Actions runner must not receive a database URL or the Age private identity. After that, build a separate App-only B2 workflow using only the public Age PQ recipient, and complete an independent offline restore plus signed attestation. Keep `.github/workflows/b2-archive.yml` hard-blocked and do not treat paired workflow run #50629818034 as satisfying the App-only recovery gate.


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

The narrow implementation described in this historical section was subsequently expanded by the full App manifest proof recorded below. This historical two-model proof does not remove the B2 hard gate or authorize archive dispatch.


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
- This specific disposable-fixture proof did not access Preview or Production databases and did not upload B2 objects. A separate paired workflow run #50629818034 did upload/read-back paired B2 objects and restore in GitHub Actions, but did not prove offline-key recovery or the App-only archive contract.
- It does not satisfy or remove the hard gate in `.github/workflows/b2-archive.yml`. Keep `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false` and the archive workflow fail-closed until a separately reviewed architecture establishes enforceable least privilege and completes the full recovery rehearsal.

Therefore the earlier proposed next step "build a disposable-fixture proof against Prisma 6.19.3" is complete for this deliberately narrow two-model proof. The separate next step is to expand/review the export inventory and architecture without representing this fixture as a full backup or enabling the B2 archive gate.

## Integration full App manifest proof and paired-run reconciliation — 2026-12-20

The full App Preview logical-export proof completed successfully in CI run [#50639474823](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50639474823). It traversed 123 allowed App models, exported 8 synthetic fixture rows across 6 populated models, used a findMany-only source facade with RepeatableRead and ID keyset pagination, performed in-memory AES-256-GCM authentication/tamper checks, restored into a local disposable PostgreSQL 17 target, and compared the restored rows. The proof includes self-reference and exact `@updatedAt` second-pass restoration. All executed jobs passed; the read-only paired Preview diagnostics and legacy archive inventory remained Skipped. This does not use Age PQ, B2, Preview rows, Production rows, or an offline private identity.

The App/Store schema inventory and its contract test were merged through PR #752; the App typed manifest, contract test, and full disposable proof were merged through PR #753. Their exact-head CI runs passed all executed jobs. The App manifest remains an application-layer allowlist, not a database-enforced read-only role.

Separate paired workflow run [#50629818034](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50629818034) (run 49) did complete a real paired App Preview + Store Preview B2 upload/read-back and an in-run disposable restore. It used the `AGE_IDENTITY` secret inside GitHub Actions and full-access Prisma credentials with session-level read-only mode; the log explicitly says the credentials remain full-access. The immutable run commit used unpinned `apt-get install age` and did not attest the binary version. This is not offline-key custody, not database-enforced least privilege, and not an App-only archive. It does not satisfy the design's recovery acceptance criteria.

The workflow contracts are distinct:
- `.github/workflows/b2-archive.yml`: canonical archive foundation, still fail-closed by `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false`; private identity remains offline.
- `.github/workflows/prisma-preview-backup-to-b2.yml`: separate paired workflow that produced run #49; it uses a private identity secret in Actions and a different `preview/paired/...` object layout.
- PR #744's App-only gate expects a dedicated workflow named `HEAVIX App Preview encrypted backup` and B2 objects under `heavix-migration-backups/app-preview/runs/<backup_run_id>/`, including `manifest.json`, `restore-attestation.json`, and a minisign signature. That dedicated workflow does not yet exist on Integration.

Do not dispatch the paired workflow as a substitute for the App-only offline recovery path. The next implementation step is the authenticated App Preview-only export endpoint and dedicated public-recipient-only Age PQ/B2 workflow; the private identity must remain outside GitHub Actions.


## Backup workstream execution ledger — 2026-12-20

### Completed and verified
- PR #752: App (132 models) and Store (34 models) schema inventory, field classification, and contract coverage.
- PR #753: typed App Preview export manifest: 123 included models, 9 whole-model exclusions, 5 sensitive-field exclusions, deterministic import order, self-reference and `@updatedAt` metadata.
- CI #50639474823: full manifest synthetic export/restore proof passed against disposable PostgreSQL 17 (8 synthetic rows across 6 populated models); no live Preview rows or B2 objects were involved.
- Paired Preview B2 run #50629818034: completed successfully for its paired App/Store scope with ciphertext read-back and in-run disposable restore. This is not the required dedicated App-only/offline-attested backup. Its historical workflow commit used an unpinned apt Age package and exposed the Age identity to Actions; do not treat it as satisfying the new security design.
- PR #754: documentation reconciled with the actual paired run and merged to Integration (merge time 2026-12-20 15:23 UTC).
- PR #744 CI runs #50634364614 and #50634368062: both had one contract-test failure caused by stale expected job-label text; all other listed jobs, including Docker build, passed. PR #756 carries the corrected expectation and records this finding.
- App-only export endpoint work is in PR #755. First CI #50643275871 failed in verify and Docker build because the route imported a nonexistent `Prisma` export from `@/lib/db`. The import was removed, and the OIDC verification was moved before the database identity query to prevent unauthenticated DB probes. New CI #50648340387 is running against the corrected head.

### Exact security boundaries
- `.github/workflows/b2-archive.yml` remains fail-closed; do not relax its guard for full-access Prisma credentials.
- `prisma-preview-backup-to-b2.yml` is the legacy paired App/Store workflow, not the new App-only design.
- Migration Gate v2 verifies backup evidence but is not a backup producer. It must not be dispatched until the dedicated App-only backup, offline restore attestation, fresh B2 read-back, protected credentials, and independent approval all exist.
- No migration, seed, Production/Store DB operation, secret mutation, Worker deployment, or public endpoint enablement was performed by this workstream.

### Remaining gates
1. Green CI for PR #755 and PR #756, with exact head SHAs recorded.
2. Independent security review of JWT/JWKS handling, Worker runtime compatibility, DB identity pin permissions, and bounded export behavior.
3. Implement and review the dedicated App-only GitHub Actions workflow, Age v1.4.0 PQ encryption, write-only B2 upload, independent read-only B2 verification, and signed offline restore evidence.
4. Provision and verify protected environment variables/secrets without exposing their values; ensure backup job never receives DB URL or private key.
5. Perform a separately authorized Preview-only backup and independent offline restore. Only after all evidence is green may a separately approved one-migration gate be considered.


## Addendum — App-only producer implementation status (2026-12-20)

PR #755 now carries the first implementation of the dedicated App-only producer path:
- OIDC signature/JWKS and exact repository/ref/workflow/environment claim verification.
- Bounded NDJSON export over the typed 123-model App manifest, RepeatableRead/keyset pagination, a findMany-only Prisma facade, and PostgreSQL `SET TRANSACTION READ ONLY`.
- A disabled-by-default internal route; both `HEAVIX_BACKUP_EXECUTION_ENABLED` and `HEAVIX_APP_PREVIEW_EXPORT_ENABLED` must be explicitly enabled, and live database OID/system-identifier pins must match.
- A dedicated `.github/workflows/app-preview-backup.yml`: Age v1.4.0 checksum-pinned PQ encryption; separate B2 write-only upload and read-only read-back jobs; exact manifest and ciphertext SHA-256 verification. It requires protected environment variables/secrets and only runs on the exact Integration ref.

**Not enabled or executed:** no Worker flags/bindings were changed, no protected environment secret/variable was created or read, no workflow dispatch occurred, no live App Preview export or B2 upload occurred, and no deployment/migration/seed occurred.

**Outstanding fail-closed checks before enablement:**
1. CI for current PR #755 head `a89a5ff575219ee4c9c9237a5cf0a6966b2d12ae` (run #50648811057) and PR #756 current head (run #50648678202) must finish green.
2. Independently validate whether the App Preview runtime DB role may execute `pg_control_system()`; if not, do not grant broad privileges casually—design a least-privilege identity attestation path and prove it.
3. Add a durable single-use/replay guard for OIDC run identities, or formally review and bound the residual replay/load risk before enabling the endpoint.
4. Provision the documented App-only protected vars/secrets and Cloudflare Worker bindings through approved account controls; values remain private and must not enter chat/logs.
5. Perform an independent offline restore using the private Age identity offline, verify row/FK/index/sequence/ledger invariants, sign the exact manifest-bound minisign attestation offline, and upload the attestation pair using a separate prefix-scoped credential.
6. Obtain independent security review and explicit owner approval before any Preview backup dispatch; migration gate dispatch remains a separate approval.


## Correction from paired backup run #50629818034 logs — 2026-12-20

The successful paired App/Store run did **not** use the new Post-Quantum Age format. Its immutable workflow commit installed Ubuntu package `age 1.2.1-1build1` (`sudo apt-get install age awscli`), and the logs show that the workflow passed `AGE_IDENTITY` into Actions, derived its recipient with `age-keygen -y`, encrypted, downloaded, and decrypted both dumps. Age 1.2.1 predates native PQ support (introduced in Age 1.3.0), so the identity used by that run was a legacy/non-PQ Age identity. The locally generated PQ identity is not evidence that the GitHub environment secret was updated; the run proves the opposite for the identity it consumed.

Therefore run #50629818034 is a successful paired backup/read-back/restore proof for its legacy encryption mode only. It must not be represented as PQ-encrypted, App-only, or as proof of offline key custody. This finding supersedes any earlier note that only said the Age package was unpinned without recording its observed version.


## Exact protected configuration contract — not yet provisioned

The new workflow requires these exact names. This is a setup checklist, not evidence that any value exists or was changed.

**Cloudflare Preview Worker bindings**
- Flags: `HEAVIX_BACKUP_EXECUTION_ENABLED`, `HEAVIX_APP_PREVIEW_EXPORT_ENABLED` (both must remain unset/false until review).
- Audience: `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE` = `heavix-app-preview-export`.
- Identity pins: `HEAVIX_APP_PREVIEW_DATABASE_OID` (secret) and `HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER` (protected variable/secret).

**GitHub environment `app-preview-backup`**
- Variables: `HEAVIX_APP_PREVIEW_EXPORT_URL`, `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE`, `HEAVIX_APP_PREVIEW_AGE_RECIPIENT`, `HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER`.
- Secrets: `HEAVIX_APP_PREVIEW_DATABASE_OID`, `HEAVIX_APP_PREVIEW_B2_WRITE_KEY_ID`, `HEAVIX_APP_PREVIEW_B2_WRITE_KEY`.
- B2 write key must be restricted to object creation in `heavix-db-backups/heavix-migration-backups/app-preview/*`; no list/read/delete permissions.

**GitHub environment `app-preview-backup-readback`**
- Secrets: `HEAVIX_APP_PREVIEW_B2_READ_KEY_ID`, `HEAVIX_APP_PREVIEW_B2_READ_KEY`.
- B2 read key must be restricted to list/read only for the same App Preview prefix; no write/delete permissions.

**Existing Migration Gate environments**
- `preview-backup`: existing read-only B2 access and `HEAVIX_BACKUP_ATTESTATION_PUBLIC_KEY` verification material; the public key only.
- `heavix-preview-deploy`: the App Preview migration URL and identity pins only. No Store or Production URL.

**Offline custody only**
- Age private identity and minisign private signing key remain offline; neither appears in GitHub secrets, Actions jobs, artifacts, logs, Worker bindings, or chat.
- After offline restore, upload `restore-attestation.json` and `.minisig` using a separate offline-held prefix-scoped B2 write credential. Do not reuse the workflow's upload key for attestation custody.

Do not enable the two Worker flags until the database role's `pg_control_system()` access and the OIDC replay guard are resolved, CI is green, protected variables/secrets are independently checked, and the offline restore path has passed.


## Current security addendum — PR #755, 2026-12-20

This addendum supersedes any older forward-looking blocker text in this document where the same issue has since been implemented in PR #755. Historical run evidence above remains unchanged.

- Current PR #755 head at this addendum: `15e0aba65dbf6aed37213848911efe4cd1f87fae`; canonical Integration comparison: 60 commits ahead, 0 behind. The PR remains open; no merge is claimed.
- The export route and Migration Gate runner no longer call `pg_control_system()`. They check the live database name/OID using ordinary catalog access and compare a protected out-of-band system-identifier pin. This pin still requires owner verification against authoritative App Preview provider metadata; it is not a live SQL read.
- OIDC replay prevention is implemented with an atomic insert against the existing unique `AuditLog.idempotencyKey` constraint, scoped to one workflow run attempt. A second token/jti for the same attempt cannot claim a second export; no raw JWT or jti is stored.
- Export streaming has a 45-second deadline, request cancellation propagation, PostgreSQL statement/idle transaction timeouts, and tests.
- The App-only backup workflow pins Age v1.4.0 and uses a public PQ recipient; private Age and minisign identities remain outside Actions. GitHub Sigstore provenance is generated for both ciphertext and manifest, stored as `backup-provenance.sigstore.json`, and included in B2 read-back checks.
- Offline restore now requires a fresh Sigstore trusted-root snapshot and verifies provenance for both ciphertext and manifest before decrypting. It then restores only the migration history declared by the exact stage manifest into disposable PostgreSQL 17, checks row/model digests, constraints, indexes, sequences and migration ledger, and signs the restore attestation offline with minisign. Migration Gate v2 verifies the provenance bundle and offline minisign attestation.
- B2 object keys are unique per run, but B2 Object Lock, retention lock and bucket versioning have not been independently proven. Do not describe the objects as storage-immutable or WORM; bucket-level retention remains an open security gate.

Exact-head CI run `50674738885` is the current validation run for head `15e0aba65dbf6aed37213848911efe4cd1f87fae`; its final result must be checked before claiming CI PASS. `Preview read-only paired migration diagnostics` and `Legacy archive inventory` remain SKIPPED, not PASS.

No backup workflow dispatch, live Preview export, B2 upload, secret/variable mutation, Worker enablement/deployment, database migration/seed, Store DB, or Production operation has been performed. Real B2 read-back and independent offline restore using the exact same real ciphertext, plus owner verification of protected identity/configuration, remain required before this workstream can be marked complete.