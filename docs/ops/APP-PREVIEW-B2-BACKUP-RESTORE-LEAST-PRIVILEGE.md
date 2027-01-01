# HEAVIX App Preview — Least-Privilege Encrypted B2 Backup and Restore

**Status: PR #755 contains a migration-stage-aware App-only export endpoint, atomic OIDC replay protection, Age PQ/B2 producer workflow, and an offline restore runner that reconstructs only the exact schema stage. Exact-head CI, protected identity-pin verification, a real B2 read-back, and an independently signed offline restore are still required before enablement.**  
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

- Accept a signed, short-lived, single-use request bound to the exact Integration SHA, repository/ref/workflow/environment, run ID/attempt, migration name, operation, App Preview database identity, and expiry.
- Accept no SQL, table name, column name, or arbitrary query from the caller.
- Use a checked-in, reviewed allowlist of every App model/table and every exported scalar field. The initial two-model CI proof is not sufficient.
- Expose only fixed `findMany`-style reads through an immutable facade. Block create/update/delete, raw SQL, unsafe SQL, and arbitrary Prisma delegates.
- Read a consistent snapshot with repeatable-read semantics and stable primary-key pagination.
- Enforce per-table row limits, total byte limits, request timeouts, and a maximum export duration.
- Stream a versioned JSONL archive with exact model/field plan, model counts, schema version, snapshot timestamp, database name/OID, protected out-of-band system-identifier provenance, and SHA-256 manifest.
- Select one of four reviewed schema-stage plans (`pre-sell7-b2-grants-v1`, `post-sell7-b2-grants-v1`, `post-homepage-layout-v1`, `pre-sms-abuse-controls-v1`) from the requested migration/operation. Never query a table or column introduced by a migration that has not yet been applied.
- Audit the export operation without logging row contents, tokens, credentials, or personal data.
- Return no database connection string or credential to the caller.

The registry must cover the complete App Preview schema and restore dependency order. A partial catalog-only export must never be labelled a database backup.

## 2. Encryption and B2 upload

The GitHub backup job receives only:

- A short-lived export capability for the Preview endpoint.
- An age **public recipient** (never the private identity).
- A bucket-scoped B2 write-only application key, limited to the dedicated backup bucket and required object prefix.

The job is dispatched with the exact `operation`, `migration_name`, `source_sha`, and confirmation string. A credential-free validation job checks the canonical Integration ref, source SHA, migration/operation pairing, full migration inventory, and reviewed SQL checksum before the protected upload job starts.

The job must:

1. Download the migration-stage-specific logical export over authenticated HTTPS with the signed request body.
2. Validate the export manifest, row counts, size bounds, source SHA, and App Preview identity.
3. Encrypt the stream with age before any B2 upload.
4. Upload to a unique run-scoped object key under `heavix-migration-backups/app-preview/`; do not assume storage-level Object Lock or retention immutability.
5. Record ciphertext byte length and SHA-256 in a manifest.
6. Never delete or overwrite prior backup objects.

## 3. Read-back verification

A separate verification job uses a **different bucket-scoped read-only B2 key**. It must:

- Read object metadata and confirm exact byte length.
- Download the ciphertext again from B2.
- Recompute SHA-256 and compare with the manifest; verify both manifest and ciphertext against the GitHub Sigstore provenance bundle.
- Reject an object outside the App Preview prefix.
- Reject a backup older than six hours for migration authorization.

The read-back job must not receive a database URL, age private key, or B2 write/delete permission.

## 4. Offline restore and attestation

The age private key and minisign signing key remain outside GitHub Actions.

An offline restore operator must:

1. Download the exact B2 ciphertext, manifest and `backup-provenance.sigstore.json` using the separate read-only credential; verify the ciphertext and provenance-bundle SHA-256 read-back.
2. Obtain a fresh `trusted_root.jsonl` using `gh attestation trusted-root` on a trusted online machine, then transfer that public trust-root snapshot into the offline environment.
3. Before decryption, verify both ciphertext and manifest with `gh attestation verify`, the downloaded bundle and `--custom-trusted-root`; enforce repository `HEAVIXIR/z-ai-2`, repository ID `1384356443`, and signer workflow `HEAVIXIR/z-ai-2/.github/workflows/app-preview-backup.yml`.
4. Before disconnecting the recovery host, prepare the exact source-SHA checkout and install locked dependencies with `bun install --frozen-lockfile`; verify both `node_modules/.bin/prisma` and `node_modules/.bin/tsx` exist. The restore script invokes these local binaries directly and does not use `bunx` or fetch packages while offline.
5. Decrypt it only in a mode-700 temporary directory outside GitHub Actions.
5. Create a fresh disposable PostgreSQL 17 target whose host is loopback and whose database name begins `heavix_restore_`.
6. Re-run the exact Integration migration inventory/checksum validator against the manifest source SHA and selected migration/operation.
7. Verify the manifest's export plan and source/restore migration histories. Recreate only the directories listed in `restore.schema_migration_history`; do not run a blanket deploy of every repository migration.
8. Import every model in the stage-specific allowlist in dependency order, restore self-references and exact `@updatedAt` values, reset sequences, and verify model counts/digests, primary/unique constraints, foreign keys, indexes and exact migration ledger.
9. Confirm the restore target is disposable and is not Preview, Store, or Production.
10. Sign the restore attestation with the offline minisign private key.

The signed attestation binds the exact manifest SHA-256, source SHA, provider/database identity, protected out-of-band system-identifier pin and provenance, backup object key, migration name, operation, source pre-migration history, exact restored migration history, restore target, and PASS result. Only the public verification key is stored in GitHub variables.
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

## Remaining gates (verified against PR #755)

1. The legacy `b2-archive.yml` and `prisma-preview-backup-to-b2.yml` remain prohibited substitutes: they are not the App-only, PQ-encrypted, independently attested path. Keep them unchanged and fail-closed.
2. `src/app/api/internal/backup/app-preview-export/route.ts` now implements the App-only producer route, but both Worker enablement flags remain disabled and no live export has been run.
3. The export route and backup workflow are bound to one exact Migration Gate v2 operation and use a stage-specific model/field plan; missing future-migration tables/columns are excluded from that snapshot.
4. The runtime route uses live database name/OID plus a protected out-of-band system-identifier pin. It does not call `pg_control_system()` and must not receive `pg_monitor` or superuser privileges for this check.
5. Dedicated B2 write-only/read-only keys, Age public recipient, minisign public verification key, GitHub Actions export URL/audience and Worker audience binding, and matching protected system-identifier pins still require owner-side verification/provisioning.
6. No real B2 upload/read-back, offline decrypt/restore, signed restore attestation, or Migration Gate v2 dispatch has been performed. The route remains disabled until exact-head CI, identity-pin verification, independent restore evidence, security review, and explicit owner approval are complete.
## Evidence completed — 2026-12-20

The following repository work is complete and merged to Integration:
- PR #752: exact App (132 models) and Store (34 models) schema inventory, field-level classification, and contract test.
- PR #753: typed App Preview allowlist (123 included models, 9 whole-model exclusions, 5 sensitive field exclusions), deterministic import order, self-reference metadata, and `@updatedAt` metadata.
- CI run [#50639474823](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50639474823): full manifest proof passed. It traversed all 123 models, exported 8 synthetic rows across 6 populated models, used a findMany-only source facade, RepeatableRead/keyset pagination, in-memory AES-256-GCM authentication/tamper checks, and exact row-for-row restore into disposable PostgreSQL 17. Self-references and exact `@updatedAt` values were restored in a second pass.

This evidence validates the manifest and disposable importer only. It is not a live App Preview export, B2 upload, Age PQ backup, or independent offline restore. PR #755 now contains the producer route, migration-stage export plans, B2 workflow, and offline restore code; the route remains disabled and no live backup/restore is claimed.

## Prohibited shortcuts

- Do not use the unrestricted App Preview URL in the backup job.
- Do not use the Store or Production database.
- Do not place an age private identity or minisign private key in GitHub Actions.
- Do not call a partial logical export a full database backup.
- Do not bypass B2 read-back or offline restore.
- Do not use `db push`, seed, blanket `migrate deploy`, or any Preview/Production migration outside Migration Gate v2.


## 6. Environment secret placement and transfer policy

Secrets are write-only in GitHub: their values cannot be read back through the GitHub API or the repository connector. A workflow can pass a source secret directly to a destination secret only if it has a separately authorized GitHub token with Actions/environment-secret write permission. Transfer workflows must never print values, write them to artifacts, or persist them in logs. The existing `HEAVIX_ENV_SECRET_TRANSFER_TOKEN` must be treated as a high-privilege credential and must not be copied to another environment.

The four entries currently visible in `heavix-preview-deploy` are already present and must not be re-transferred:
- `HEAVIX_APP_PREVIEW_DATABASE_OID`
- `HEAVIX_STORE_PREVIEW_DATABASE_OID`
- `MAIN_PREVIEW_DATABASE_URL`
- `STORE_PREVIEW_DATABASE_URL`

Do not copy the full `preview-backup` secret inventory into `heavix-preview-deploy`. In particular, keep B2 credentials, age material, backup signing material, and transfer tokens out of the migration environment. The App migration job must receive only an App Preview URL and App Preview identity pins. The Store URL and Store OID are not needed by this App-only gate.

The migration gate now uses the existing `MAIN_PREVIEW_DATABASE_URL` secret already present in both protected environments. The legacy paired workflow identifies this as the App/Main Preview database URL, distinct from `STORE_PREVIEW_DATABASE_URL`. The gate still verifies the live PostgreSQL name, OID, system identifier, and provider database identity before any operation. `HEAVIX_OWNER_SOURCE_DATABASE_URL` is not an acceptable substitute for a read-only backup credential.

The following dedicated values are still prerequisites for the new backup flow and are not confirmed by the supplied environment inventory:
- `HEAVIX_APP_PREVIEW_EXPORT_URL` and `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE`, with short-lived OIDC-authenticated requests. The GitHub backup jobs receive no App Preview database URL or database credential.
- A B2 write-only key restricted to `heavix-db-backups/heavix-migration-backups/app-preview/*`.
- A separate B2 read-only key restricted to that same prefix.
- An age public recipient; the age private identity must remain offline.
- A minisign public verification key; the signing private key must remain offline.
- Verified App Preview PostgreSQL system identifier as an environment variable, not a chat message.

## 7. Recovery runbook for partial migration failure

If a protected migration run fails after the operation step begins, stop all further migration runs. Do not retry automatically and do not manually edit `_prisma_migrations`.

1. Preserve the complete GitHub run URL, exact source SHA, selected operation/migration, logs, step summary, and the backup run ID. Redact all secret-bearing values.
2. Run only read-only diagnostics against the App Preview identity: database name/OID/system identifier, migration ledger, target schema objects, constraints, indexes, and the migration-specific postconditions.
3. Classify the result:
   - No ledger row and no schema effect: after independent review, a fresh one-migration run may be considered.
   - Finished ledger row and all postconditions pass: record the successful operation; do not rerun it.
   - Finished/unfinished ledger row with missing or partial schema effect, checksum mismatch, or failed postcondition: declare a migration incident. No retry, `migrate resolve`, `db push`, or manual DDL is permitted.
4. The database owner and independent reviewer must approve recovery. Restore only from the exact App Preview encrypted backup whose signed attestation and B2 read-back were verified for the incident's source SHA. Restore into a newly provisioned disposable target first and verify it before any owner-approved Preview recovery action.
5. Record the incident, decision, backup manifest hash, restore evidence, and final verification in OPS-001 and the PR. Production and Main remain untouched.

A successful SQL command is not sufficient evidence of success; exact ledger, checksum, schema and data postconditions must all pass.

## 8. Offline signing-key custody and rotation

- Keep the minisign private key and age identity on an offline owner-controlled device. Never put either in GitHub Actions, GitHub Secrets, repository files, artifacts, or chat.
- Keep two encrypted offline recovery copies under separate owner-controlled custody. Record key identifiers and custody dates, never private key contents.
- Store only the minisign public key and age public recipient in GitHub Variables. Restrict changes to the protected environment administrators and require a second-person review.
- Rotate by generating a new keypair offline, verifying a test attestation with the new public key, updating the protected public variable, and recording the activation timestamp and key fingerprint. Retain the previous public key only for verification of historical attestations.
- If compromise is suspected, revoke the affected key operationally: disable all backup/migration approvals, replace the public key, create a fresh backup under the new key, and mark attestations signed by the compromised key untrusted. Do not delete historical evidence.
- Never rotate by copying a private key through a workflow or by transferring it between GitHub environments.

## 9. Review and authorization semantics

The typed `owner_authorization` and `confirmation` workflow inputs are request-shape checks, not authorization. The authoritative controls are the protected environment reviewers and their recorded approvals. A technical review by the PR author is not an independent review; the requested human review must be submitted by a different authorized account before any migration dispatch.


## 10. Database identity naming — verified 2026-12-20

Do not conflate the Prisma resource/project name with PostgreSQL's `current_database()` value. The Prisma workspace lists provider resource `heavix-app-preview` with database ID `db_ew8d6duermpt125paxaqorr9`, but a fresh SELECT-only identity query through the database connector returned PostgreSQL database name `postgres`, database OID `5`, and system identifier `7701427422680793119`. The connected role was `prisma_application`; the connector session reported both `transaction_read_only` and `default_transaction_read_only` as `off`. No write statement was issued.

Accordingly, the Migration Gate must bind both identities separately:
- Provider resource: `heavix-app-preview` and exact provider database ID `db_ew8d6duermpt125paxaqorr9`.
- PostgreSQL identity: `current_database() = postgres`, OID `5`, plus the independently verified system identifier pin.

The workflow manifest contract uses `database.provider_name = heavix-app-preview` and `database.name = postgres`. Never treat the provider display name as PostgreSQL's internal database name. Before any migration, independently compare the live OID and system identifier with protected environment values and verify the actual connection URL resolves to the same provider resource. The direct SQL connector is not assumed to be read-only merely because the query itself is SELECT-only.


## 11. Offline restore attestation transport contract

The restore must remain genuinely offline. Do not put the Age identity or minisign private signing key in GitHub Actions, GitHub Secrets, workflow artifacts, or logs. The encrypted backup workflow performs export, Age encryption with the public recipient, run-scoped B2 upload, Sigstore provenance generation, and ciphertext/provenance read-back only. A separate offline operator downloads the exact ciphertext, verifies its SHA-256, decrypts it on an offline-controlled host, restores into a fresh disposable PostgreSQL 17 instance, checks rows/constraints/indexes/sequences/ledger, and signs the attestation locally.

To make that offline signature consumable by Migration Gate v2 without moving the private key online, use this run-scoped B2 evidence layout (bucket `heavix-db-backups`):

- `heavix-migration-backups/app-preview/runs/<backup_run_id>/manifest.json`
- `heavix-migration-backups/app-preview/runs/<backup_run_id>/backup-provenance.sigstore.json`
- `heavix-migration-backups/app-preview/runs/<backup_run_id>/restore-attestation.json`
- `heavix-migration-backups/app-preview/runs/<backup_run_id>/restore-attestation.json.minisig`

The backup workflow uploads the manifest, encrypted object and GitHub Sigstore provenance bundle. After offline provenance verification and restore, the operator uploads the signed attestation pair using a separate prefix-scoped write-only B2 credential. Migration Gate v2 retrieves the manifest, provenance bundle and offline restore attestation pair using its existing B2 read-only credential; it verifies the GitHub signer workflow/repository provenance for both manifest and ciphertext, verifies the minisign signature and manifest SHA binding, and independently reads back the ciphertext. The attestation must bind the backup run ID, source SHA, App Preview provider/database identity, B2 object key/hash/length, migration name, operation, disposable target identity, and PASS result. The backup workflow's Actions run must be exact-SHA and successful and include a successful `Verify B2 ciphertext read-back` job; it must not claim an in-workflow restore job exists.

PR #744 now implements this offline-B2 transport contract: it retrieves the manifest and offline-signed restore attestation pair from the run-scoped B2 prefix using the protected read-only B2 key; verifies the minisign signature, manifest hash, exact source SHA, App Preview provider/database identity, migration/operation binding, backup object key/hash/length, six-hour freshness, and ciphertext read-back. It no longer downloads a GitHub Actions restore artifact or requires an in-Actions restore job. The paired legacy backup workflow is not an acceptable substitute. PR #755 now contains the dedicated App-only encrypted export/backup workflow and offline restore runner, but no real B2 backup or offline-signed restore attestation has yet been produced. Keep the migration gate closed until exact-head CI passes and an independently reviewed App-only backup plus signed offline restore attestation is available.


## Execution update — 2026-12-20

- The gate workflow is present as `.github/workflows/app-preview-migration-gate-v2.yml` on this implementation branch. It separates request validation, backup evidence verification, and the one-migration operation.
- CI runs #50634364614 and #50634368062 both failed only in the contract assertion that expected the old job label `Verify fresh encrypted App-only B2 backup and independent restore`; the workflow's actual job label is `Verify fresh encrypted App-only B2 backup and offline restore attestation`. The test expectation has been corrected to the actual, more precise label. Docker build and other CI jobs passed in both runs.
- These runs did not execute a migration: the workflow's Preview backup verification and migration jobs were not dispatched. No database credentials were used, no migration/seed/deploy ran, and no B2 object was created by these CI runs.
- Run #50629818034 is a separate successful paired App/Store backup. It is not evidence of the dedicated App-only/offline-attested backup required by this gate.
- The full App manifest disposable restore proof passed in CI run #50639474823; it is synthetic CI evidence only, not a live Preview backup or B2 upload.

**Remaining hard gates:** exact App-only backup workflow and endpoint, least-privilege protected credentials/bindings, offline restore and signed attestation, fresh B2 read-back, independent review, and explicit owner approval before any Preview migration. The gate remains fail-closed until these are proven.


## Addendum — App-only producer implementation status (2026-12-20)

PR #755 now contains:
- OIDC signature/JWKS and exact repository/ref/workflow/environment claim verification, run-attempt pinning, and an atomic one-time replay claim through the existing unique `AuditLog.idempotencyKey` constraint.
- A disabled-by-default internal route; both `HEAVIX_BACKUP_EXECUTION_ENABLED` and `HEAVIX_APP_PREVIEW_EXPORT_ENABLED` must remain false until separate review/approval.
- Bounded NDJSON export over a typed, migration-stage-specific App manifest, RepeatableRead/keyset pagination, a findMany-only Prisma facade, and PostgreSQL read-only transaction settings.
- Three exact export plans: pre-B2-grants, post-B2-grants, and post-homepage-layout. The plan excludes columns/tables that do not yet exist at the selected Migration Gate v2 stage.
- A dedicated `.github/workflows/app-preview-backup.yml` with exact migration/operation/source-SHA inputs, credential-free validation, Age v1.4.0 PQ encryption, separate B2 write-only upload and read-only read-back, and a manifest carrying export plan plus source/restore migration histories.
- An offline restore runner that first verifies GitHub Sigstore provenance for the ciphertext and manifest against a separately acquired trusted-root file, then validates the exact source SHA and SQL checksums, reconstructs only the migration directories declared by the manifest, verifies row/FK/index/sequence/ledger invariants, and signs a manifest-bound attestation offline.
- The export route and Migration Gate runner no longer call `pg_control_system()`. They use a protected out-of-band system-identifier pin plus live database name/OID checks; no `pg_monitor` or superuser grant is requested for these identity checks.

**Not enabled or executed:** no Worker flags/bindings were changed, no protected environment secret/variable was created or read, no workflow dispatch occurred, no live App Preview export or B2 upload occurred, and no deployment/migration/seed occurred.

**Outstanding fail-closed checks before enablement:**
1. CI must finish green on the exact latest PR #755 head; earlier failed runs are not final evidence.
2. The owner must independently verify that the Worker system-identifier pin and matching GitHub protected variable equal the authoritative App Preview provider metadata. The pin is explicitly out-of-band, not a live SQL read.
3. Provision and review the exact App-only protected variables/secrets and Cloudflare Worker bindings through approved account controls; values remain private and must not enter chat/logs.
4. Dispatch the backup workflow with exact migration/operation/source SHA, verify B2 read-back, and perform the offline restore using the matching stage-specific manifest and exact migration history.
5. Sign the manifest-bound restore attestation offline and upload it with the separate prefix-scoped credential.
6. Obtain independent security review and explicit owner approval before enabling the Worker flags or dispatching the separate Migration Gate v2 operation.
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
- The same App-prefix-scoped read-only key names must be present in `preview-backup` for Migration Gate v2 verification. Restrict to list/read only for `heavix-migration-backups/app-preview/*`; no write/delete permissions.

**Existing Migration Gate environments**
- `preview-backup`: App-prefix-scoped `HEAVIX_APP_PREVIEW_B2_READ_KEY_ID` and `HEAVIX_APP_PREVIEW_B2_READ_KEY`, plus `HEAVIX_BACKUP_ATTESTATION_PUBLIC_KEY` verification material (public key only). Do not use a generic database-backup read key with broader bucket access.
- `heavix-preview-deploy`: the App Preview migration URL and identity pins only. No Store or Production URL.

**Offline custody only**
- Age private identity and minisign private signing key remain offline; neither appears in GitHub secrets, Actions jobs, artifacts, logs, Worker bindings, or chat.
- After offline restore, upload `restore-attestation.json` and `.minisig` using a separate offline-held prefix-scoped B2 write credential. Do not reuse the workflow's upload key for attestation custody.

Do not enable the two Worker flags until exact-head CI is green, the out-of-band system-identifier pin is independently verified, protected variables/secrets are reviewed, and a real B2 read-back plus offline restore has passed. No `pg_monitor` or superuser grant is required or authorized for the runtime role.


## 4.1 Executable offline restore kit — PR #755

- Runner: `scripts/backup/restore-app-preview-offline.sh`
- Import/verification implementation: `scripts/backup/restore-app-preview-offline.ts`
- Required inputs, in order: ciphertext, manifest, `backup-provenance.sigstore.json`, fresh `trusted_root.jsonl`, offline Age PQ identity file, offline minisign private key file, output directory.
- The runner accepts only a loopback PostgreSQL 17 database whose name begins `heavix_restore_`; explicit opt-in flags are required. It checks out and verifies the exact source SHA from the manifest.
- It requires Age v1.4.0 and a PQ identity file; Age and minisign private key files must remain outside the repository. Plaintext is decrypted only into a mode-700 temporary directory and removed after use.
- Before decrypting, it runs `gh attestation verify` on both ciphertext and manifest with the supplied Sigstore bundle and trusted-root snapshot, enforcing repository `HEAVIXIR/z-ai-2`, repository ID `1384356443`, and the exact backup workflow signer. This is separate from the offline minisign signature created for the restore attestation.
- It validates the selected migration/operation and checksum against the exact Integration SHA, applies only the migration directories listed in `restore.schema_migration_history`, and uses the same stage-specific model/field plan as the export. It does not apply the full repository migration set.
- It writes `restore-attestation.json` bound to source SHA, manifest SHA, database identity, B2 object key, migration and operation, then signs it with minisign. Optional upload is disabled by default and requires the separate offline-held prefix-scoped B2 key.
- Replay prevention uses the existing unique `AuditLog.idempotencyKey` constraint, avoiding a new schema migration before the first backup.

**Evidence boundary:** CI contract/source implementation is not a real restore. A fresh ciphertext must still be read from B2, its Sigstore provenance verified offline, restored offline, attested and independently verified before the migration gate may proceed.

**Storage immutability boundary:** the current workflow uses a unique run-scoped object key and never intentionally overwrites/deletes earlier run objects. The workflow does not configure or prove B2 Object Lock, retention lock, or bucket versioning. Do not describe the objects as storage-immutable until those bucket-level controls are independently verified.


**Run/object binding:** offline restore extracts `backup_run_id` from the Sigstore-verified manifest and requires `backup.object_key` to equal exactly `heavix-migration-backups/app-preview/runs/$BACKUP_RUN_ID/app-preview.ndjson.age`. A generic prefix/regex match is insufficient; the object path must be bound to the same signed run manifest.


The signed outer manifest records both `backup_run_id` and `workflow_run_id`; the backup workflow requires both to equal the GitHub run ID, and the offline restore requires the two fields to match before accepting the exact B2 object path.
## تکمیل کنترل‌های provenance و مقصد Restore — 2026-12-20

- هر دو artifact یعنی manifest و ciphertext باید با Sigstore bundle و trusted root بررسی شوند. `gh attestation verify` باید به repository `HEAVIXIR/z-ai-2`، repository ID `1384356443`، signer workflow دقیق `.github/workflows/app-preview-backup.yml`، source ref برابر `refs/heads/integration/preview-readiness-workerd-2026-11-15` و source digest برابر SHA ثبت‌شده در manifest مقید باشد.
- در Migration Gate، `--source-ref` باید از `GITHUB_REF` canonical و `--source-digest` از `SOURCE_SHA` تأییدشده گرفته شود. بررسی repository ID از certificate نیز الزامی است.
- Restore آفلاین `backup_run_id` را با `workflow_run_id` مقایسه می‌کند و `object_key` را با مسیر دقیق `heavix-migration-backups/app-preview/runs/$BACKUP_RUN_ID/app-preview.ndjson.age` تطبیق می‌دهد.
- مقصد Restore باید loopback و نام دیتابیس با الگوی `heavix_restore_*` باشد. اسکریپت با `psql` مقدار `server_version_num` را بررسی می‌کند و فقط PostgreSQL 17 را می‌پذیرد.
- پیش از قطع شبکه، checkout دقیق `SOURCE_SHA` و `bun install --frozen-lockfile` انجام شود. Restore پس از آن فقط از `node_modules/.bin/prisma` و `node_modules/.bin/tsx` استفاده می‌کند و package download/network fetch ندارد. `psql`, `jq`, `gh`, Age v1.4.0 و minisign باید از قبل نصب و در دسترس باشند.
- B2 object naming run-scoped است؛ تا وقتی Object Lock، retention lock و bucket versioning از حساب B2 به‌صورت مستقل بررسی نشده‌اند، آن را immutable/WORM توصیف نکنید.


## 2026-12-21 validation snapshot — PR #755

- Current implementation is on PR #755, branch `feature/app-preview-export-endpoint-final-2026-12-20`, head `6ace18ee8eee90747c5175c22292bc33354e74ec`. It compares 83 commits ahead / 0 behind Integration (`5e86956a8629fc2794f5fdb65ad17282d40352db`); GitHub reports `mergeable=true`.
- Exact-head PR CI run `50676204216` completed successfully. `verify`, `docker-build-proof`, `phase-tests`, `audit-transaction`, `tls-proof`, `Workerd runtime smoke (no database)`, and `Cloudflare compatibility (report-only)` passed. `Preview read-only paired migration diagnostics` and `Legacy archive inventory` were skipped; they are not reported as passes.
- B2 Archive validation run `50676075253` passed only workflow YAML/embedded Bash parsing, pinned Age crypto/tamper checks, and synthetic manifest/checksum checks. Its Preview identity/archive readiness and real archive jobs were skipped. This is not a live B2 backup or read-back.
- PR review-thread inventory currently returns no inline threads and no submitted review records. `mergeable=true` is a GitHub mergeability result, not an independent security approval or owner authorization.
- No `workflow_dispatch`, live Preview export, B2 write/read-back, offline decrypt/restore, or signed restore attestation has been performed. The protected Worker identity pin, GitHub environments/secrets, and B2 retention/versioning controls remain owner-verification gates. No migration, seed, Store DB, Worker enablement/deployment, or Production operation is authorized by this snapshot.

**Completion rule:** do not mark Backup/Restore complete until the same real run-scoped ciphertext and manifest are fetched from B2 using the separate read credential, verified with a fresh Sigstore trusted root, restored offline into disposable PostgreSQL 17, fully reconciled, and signed with the offline minisign key. Record the exact workflow run, object key, SHA-256 values, restore target proof, and attestation verification.

## Cloudflare Worker binding audit — 2026-12-21 (read-only)

The deployed Worker script heavix-preview was inspected through the Cloudflare API without changing settings or reading secret values. The observed binding inventory is:

- HEAVIX_BACKUP_EXECUTION_ENABLED is present and explicitly false (keep disabled).
- HEAVIX_APP_PREVIEW_EXPORT_ENABLED is absent.
- HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER is absent.
- HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE is absent from the Worker bindings. HEAVIX_APP_PREVIEW_EXPORT_URL is a GitHub Actions Environment variable, not a Worker binding.
- Secret binding names include HEAVIX_APP_PREVIEW_DATABASE_OID. B2 write/read credentials are expected in protected GitHub Environments, not in Worker secret bindings.
- Generic legacy B2_KEY_ID and B2_APPLICATION_KEY bindings exist. They are not substitutes and must not be used by the App-only backup workflow.

This confirms the live Worker is fail-closed and not provisioned for App Preview export. Do not enable either flag, repurpose generic B2 credentials, or infer the system identifier. Owner-side provisioning must use the dedicated protected values and independently verify the system identifier against authoritative App Preview provider metadata. No secret values were read or exposed, and no Cloudflare mutation was made.

## Correction — Backblaze B2 is the only archive target (2026-12-21)

Cloudflare R2 is **not** part of the HEAVIX backup architecture and is not a prerequisite. Account payment/activation constraints make R2 unavailable; do not ask the owner to enable it and do not introduce an R2 dependency. All archive writes, independent read-back and restore evidence must use Backblaze B2.

A fresh read-only Cloudflare audit confirmed that Worker `heavix-preview` exposes the legacy media B2 names `B2_KEY_ID` and `B2_APPLICATION_KEY`, plus `B2_BUCKET_NAME`, `B2_REGION`, `B2_S3_ENDPOINT` and `B2_MEDIA_PREFIX`. The dedicated App Preview B2 write/read credentials are GitHub Actions Environment secrets, not Worker bindings; they must not be stored in or inferred from the Worker. Secret values were not read.

The same audit confirmed `HEAVIX_BACKUP_EXECUTION_ENABLED=false` and `HEAVIX_APP_PREVIEW_DATABASE_OID` exists. The Worker export-enabled flag, protected system-identifier pin and export audience are absent. The export URL is a GitHub Actions Environment variable, not a Worker binding. No write operation or secret mutation was performed. The current connector proves read access to Worker settings and secret names; it does not yet prove write access.

Exact-head PR CI for `333755a59cac2ad3ae9fbcddf44aa4548700fc0f` completed in run `50678383611`: all substantive jobs succeeded; Preview paired migration diagnostics and legacy archive inventory were SKIPPED. B2 Archive run `50678336035` passed static YAML/Bash, Age crypto/tamper and synthetic manifest/checksum checks only; its Preview identity/readiness and actual archive jobs were SKIPPED. No real backup, B2 read-back or independent restore has occurred.

Next steps remain: provision the exact protected App Preview bindings and GitHub environment values from their authoritative sources, independently verify the system-identifier pin, verify B2 versioning/retention, then—only with separate authorization—dispatch the migration-bound B2 backup and perform a fresh read-back plus offline PostgreSQL 17 restore. R2 is not involved.


## Addendum — اتصال مجدد Cloudflare و CI دقیق head — 2026-12-21

The owner reauthorized the Cloudflare app in ChatGPT and selected the highest available access level. A fresh API audit authenticated as `heavixir@gmail.com` (stable connection profile ID `user:0797ed23a130cacee48d2597bab8260`). Account, Worker list, `heavix-preview` settings, and secret-name inventory GET requests succeeded. This proves current authentication and read access. No write operation was attempted, no secret values were read, and no configuration was changed; write permission is therefore not independently proven by this audit. No extra API token was created because the current connection was sufficient for the read-only verification and an additional credential was not yet needed.

Exact-head PR CI run `50680379762` on `8309a6f68edfbf33d106fff81d67369dae88487d` completed:
- SUCCESS: `audit-transaction`, `phase-tests`, `verify`, `Workerd runtime smoke (no database)`, `Cloudflare compatibility (report-only)`, `tls-proof`, `docker-build-proof`.
- SKIPPED: `Preview read-only paired migration diagnostics`, `Legacy archive inventory (read-only)`. These are not passes.

B2 Archive run `50680386976` passed YAML/embedded Bash validation only. Its actual archive job and Preview identity/readiness job were skipped. This is not a real B2 backup or read-back.

The latest compare reports 94 commits ahead / 0 behind Integration, with merge base `5e86956a8629fc2794f5fdb65ad17282d40352db`. PR #755 remains open and unmerged; no independent review record or inline review thread exists.

The live Worker remains fail-closed with `HEAVIX_BACKUP_EXECUTION_ENABLED=false`. No secret/configuration mutation, Worker deployment, backup dispatch, B2 transfer/read-back, migration, seed, Store DB, or Production operation occurred. No live backup/restore is claimed. Backblaze B2 remains the only archive target; Cloudflare R2 is not required.


## Correction — credential and variable placement (2026-12-21)

A direct review of `src/app/api/internal/backup/app-preview-export/route.ts` and `.github/workflows/app-preview-backup.yml` corrected the earlier Worker inventory interpretation:

- Worker bindings required by the export route are `HEAVIX_BACKUP_EXECUTION_ENABLED`, `HEAVIX_APP_PREVIEW_EXPORT_ENABLED`, `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE`, `HEAVIX_APP_PREVIEW_DATABASE_OID`, and `HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER`. The current Worker has the backup flag set to false and the database OID secret; the export flag, audience and system-identifier pin were not present in the inspected settings.
- `HEAVIX_APP_PREVIEW_EXPORT_URL` is a GitHub Actions Environment variable, not a Worker binding.
- B2 credentials are **GitHub Environment secrets**, not Worker secrets: write key ID/key belong only in `app-preview-backup`; read key ID/key belong only in `app-preview-backup-readback`. Do not add these B2 credentials to the Worker.
- The workflow also expects `HEAVIX_APP_PREVIEW_DATABASE_OID` as a GitHub Environment secret, and `HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER`, `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE`, `HEAVIX_APP_PREVIEW_EXPORT_URL`, and `HEAVIX_APP_PREVIEW_AGE_RECIPIENT` as GitHub Environment variables.
- Workflow source proves the required names and scopes, but does not prove that the GitHub environments are provisioned. Verify environment variables and protected secret presence separately; do not dispatch until values are independently validated.
- Earlier statements that the B2 write/read bindings and export URL were missing from the Worker were incorrect and are superseded by this correction. Legacy Worker B2 bindings are not to be repurposed.



## Addendum — live App Preview migration inventory and latest CI — 2026-12-21

### Exact repository and CI state
- PR #755 is OPEN and unmerged. Exact head at audit: `cc83e77168c52e902311c8335402d35d0a0775dc`; canonical Integration base: `5e86956a8629fc2794f5fdb65ad17282d40352db`. Compare: 107 commits ahead / 0 behind; GitHub reports mergeable=true. This does not constitute review approval or merge authorization.
- Exact-head push CI run `50683329210` and PR CI run `50683331180` both completed SUCCESS. The seven substantive jobs passed: verify, docker-build-proof, Cloudflare compatibility, audit-transaction, phase-tests, Workerd runtime smoke, and tls-proof. `Preview read-only paired migration diagnostics` and `Legacy archive inventory` were SKIPPED on both runs and are not passes.
- B2 Archive run `50683331168` completed SUCCESS only for static YAML/Bash, Age crypto/tamper rejection and synthetic manifest/checksum checks. Preview identity/readiness and archive/upload jobs were SKIPPED.
- No run of dedicated `.github/workflows/app-preview-backup.yml` exists for this head. That workflow is manual-dispatch-only and has not been dispatched.

### Read-only live App Preview database verification
- Prisma inventory identifies `heavix-app-preview` as database `db_ew8d6duermpt125paxaqorr9`, project `proj_ixevv7dtzykr8qbj3xdxpcbq`, Europe (Frankfurt), status ready.
- Read-only SQL returned database name `postgres` and database OID `5`.
- Read-only `_prisma_migrations` inspection returned the 16 entries in `APP_BASE_HISTORY` as applied. None of the six workflow-scoped `PENDING_MIGRATIONS` appear in the ledger.
- The checked-in validator classifies the first three pending names as reconciliation-only (`RECONCILE_ALREADY_PRESENT`) because they are structurally present, and the final three as apply-only (`APPLY_ONE_PENDING`) because they are structurally absent. This is the repository's static migration-gate classification, not an attempted migration. No migration was executed.
- For a backup-only snapshot, a reconciliation-stage selection is the only non-migrating path. Exact operation/migration still requires the workflow's inventory and SQL checksum validation. No workflow was dispatched.

### Workflow and restore-path clarification
- `.github/workflows/b2-archive.yml` is not the correct live App Preview path. Its dispatch gate intentionally fails closed while `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false`; do not dispatch or bypass it.
- The correct path is `.github/workflows/app-preview-backup.yml`. It validates exact Integration SHA, operation/migration pairing, 22-directory migration inventory and SQL checksum before protected environments. It uses `app-preview-backup` for export URL/audience, Age PQ recipient, DB OID/system-identifier pin and dedicated B2 write credentials, then `app-preview-backup-readback` for dedicated read credentials and exact ciphertext/manifest/provenance SHA read-back.
- That workflow performs encrypted export/upload and remote B2 read-back. It does **not** execute offline restore. Restore is separate and offline via `scripts/backup/restore-app-preview-offline.sh`, using the exact downloaded ciphertext, manifest, Sigstore provenance, fresh trusted-root snapshot, offline Age private identity and minisign signing key, targeting only a fresh local disposable PostgreSQL 17 database.
- The live Worker read-only audit shows `HEAVIX_BACKUP_EXECUTION_ENABLED=false`, `HEAVIX_APP_PREVIEW_DATABASE_OID` present, and the export-enabled flag, export audience and system-identifier pin absent. No secret values were read. Live DB OID is 5, but the protected Worker/GitHub OID secret was not read or compared. Authoritative provider system identifier is not available from current evidence and must not be guessed or fetched through privileged SQL; it remains an out-of-band pin gate.
- GitHub Environment secret/variable metadata could not be inspected with the current GitHub connector. Signed-in browser inspection did not start because the browser-automation wallet balance was $0.00. No UI change or workflow dispatch occurred. Protected environment provisioning is unverified, not asserted missing.

### Safety and remaining gates
- No Worker binding/secret mutation, GitHub Environment secret/variable mutation, workflow dispatch, live Preview export, B2 upload/read-back, offline restore, migration, seed, Store DB or Production operation occurred. Execution flag remains false. Backblaze B2 is the only archive target; R2 remains out of scope.
- Remaining gates: verify protected Worker export bindings and OID/system-identifier pins from authoritative sources; verify GitHub Environment variable/secret presence and approval restrictions without exposing values; verify B2 versioning/retention/Object Lock; dispatch only the dedicated App Preview backup from canonical Integration after those gates; verify B2 read-back/provenance; restore the same ciphertext offline into disposable PostgreSQL 17 and verify signed minisign attestation.
- Estimate after protected configuration and identity gates are verified: 1–2 hours for export/upload/read-back and 2–4 hours for offline restore/reconciliation/attestation. No honest calendar finish is available before those prerequisites are met.


## Structural verification addendum — reconciliation-stage snapshot — 2026-12-21

A second read-only SQL inspection of the live App Preview database verified the schema effects of the first three workflow-scoped migrations:
- `20261207130000_sell7_dynamic_attributes_listing_link`: `SellIn7DaysApplication.attributeValues` (jsonb), `listingId` (nullable text), and `SellIn7DaysApplication_listingId_fkey` are present.
- `20261208190000_monthly_listing_quotas_and_featured_expiry`: `Listing.featuredUntil`, `Listing.featuredSource`, and `SubscriptionPlan.monthlyOrdinaryListings` are present.
- `20261210120000_add_listing_quota_runtime_schema`: `ListingQuotaUsage` exists with its primary key and both expected indexes (`ListingQuotaUsage_listingId_idx`, `ListingQuotaUsage_sellerId_periodStart_quotaType_idx`).

Combined with the live migration ledger (the six workflow-scoped pending migration names are absent) and the checked-in validator policy, this confirms the first three migrations are structurally present but not recorded in `_prisma_migrations`; they are reconciliation-only and historical SQL must not be re-executed. The final three remain apply-only and were not selected.

**Backup-only candidate identified (not dispatched):** `operation=RECONCILE_ALREADY_PRESENT`, `migration_name=20261207130000_sell7_dynamic_attributes_listing_link`, exact canonical Integration source SHA `5e86956a8629fc2794f5fdb65ad17282d40352db`. This is a snapshot-stage label only; no migration execution is part of the backup workflow. The dedicated workflow still performs its own exact source SHA, 22-directory inventory and migration SQL checksum validation.

No live database writes, DDL, migration, seed, backup dispatch, B2 transfer or restore occurred during this inspection. The live OID remains 5; protected OID and provider system-identifier pins still require a non-secret comparison against authoritative protected configuration. GitHub Environment secret/variable provisioning and B2 retention/versioning remain unverified.


## Integration deployment dependency — 2026-12-21

A direct file-existence check against canonical branch `integration/preview-readiness-workerd-2026-11-15` returned 404 for all three new PR artifacts:
- `.github/workflows/app-preview-backup.yml`
- `src/app/api/internal/backup/app-preview-export/route.ts`
- `scripts/backup/restore-app-preview-offline.sh`

They exist on PR #755's feature head only. The dedicated workflow's own job conditions require the canonical Integration ref. Therefore it cannot perform a real backup while it exists only in the feature branch; the workflow and export endpoint must first be admitted to Integration through the repository's protected PR process, then the Preview Worker must be deployed/configured. Manually dispatching the workflow from the feature branch would fail its canonical-ref conditions and is not an acceptable workaround.

This creates a strict dependency chain:
1. Complete exact-head CI on the final PR head.
2. Independent security review of the OIDC/export, replay guard, migration-stage export, B2 write/read and offline restore changes.
3. Owner-approved merge of PR #755 into Integration only (not main/Production).
4. Deploy the reviewed Integration version to the Preview Worker with the required endpoint bindings, while keeping `HEAVIX_BACKUP_EXECUTION_ENABLED=false` until the protected identity/configuration gates are verified.
5. Verify GitHub Environments and B2 retention/versioning; then dispatch the backup-only reconciliation snapshot, verify B2 read-back, and perform offline PostgreSQL 17 restore.

No merge, deployment, workflow dispatch or live backup was performed. The PR remains open/unmerged. The user has asked to continue, but the protected branch/review gate is not bypassed by tool access or by the presence of a mergeable flag.


## Apply-only migration absence check — 2026-12-21 (read-only)

A final read-only query against live App Preview confirmed that the effects of the three apply-only migrations are absent:
- `SellIn7DaysApplication.mediaAssetIds` is absent and table `SellIn7DaysUploadGrant` is absent.
- Table `HomepageLayoutSettings` is absent.
- Auction private-invitation columns (`visibility`, `sealedBids`, `sellerDecision`, `sellerDecisionAt`, `sellerDecisionById`) and table `AuctionInvite` are absent.

This independently confirms the migration-stage boundary: the first three pending migrations are structurally present and ledger-unrecorded (reconciliation-only); the final three are structurally absent (apply-only). For the requested backup-only operation, use only the reconciliation stage candidate; do not run any apply-only migration. This query was read-only; no DDL or data mutation occurred.

## Correction — Migration Gate v2 protected read-back environment — 2026-12-22

The `verify-backup` job in `.github/workflows/app-preview-migration-gate-v2.yml` must use the owner-provisioned **`app-preview-backup-readback`** GitHub Environment, not `preview-backup`. The latter is not part of the confirmed environment inventory and must not be assumed to inherit or substitute for the dedicated read-back environment.

The three protected scopes are explicit:
- `app-preview-backup`: export endpoint/audience, Age public recipient, App Preview identity pins, and dedicated B2 write-only credentials.
- `app-preview-backup-readback`: App Preview OID/system-identifier pins, dedicated B2 read-only credentials, and the public-only `HEAVIX_BACKUP_ATTESTATION_PUBLIC_KEY` variable required to verify the offline minisign attestation.
- `heavix-preview-deploy`: the App Preview database URL and the separately protected single-migration execution approval.

No secret value was read or changed. Presence and protection of the public attestation-key variable in `app-preview-backup-readback` remain owner-side prerequisites; never place the minisign private key in GitHub.
