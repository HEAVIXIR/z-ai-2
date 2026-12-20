# HEAVIX — Backblaze B2 Archive Foundation

**Current status (2026-11-06):** Two separate private B2 buckets exist. B2 single-object upload/download/SHA-256/delete smoke testing was previously completed from the operator's local PowerShell/AWS CLI profile. Paired PostgreSQL 17 backup/restore is separately proven in disposable CI. The combined encrypted database-to-B2 archive and cloud restore have not run. The hardened, fail-closed Integration implementation is preserved through PR #728; its dispatch gate still blocks all database/archive access.  
**Database archive bucket:** `heavix-db-backups` (created; private; bucket-scoped application key configured).  
**Development/media bucket:** `heavix-dev-assets` (older; private; reserved for development assets/media, not database dumps).  
**S3 endpoint:** `https://s3.us-east-005.backblazeb2.com`  
**Region:** `us-east-005`

## Purpose and safety model

Backblaze B2 is the off-site archive destination, not the only copy and not a substitute for source control or database restore rehearsals. This foundation archives independently recoverable copies of:

1. App Preview PostgreSQL database (`HEAVIX_APP_PREVIEW_DATABASE_URL`).
2. Store Preview PostgreSQL database (`HEAVIX_STORE_PREVIEW_DATABASE_URL`).
3. Complete Git history bundle and source snapshot for `HEAVIXIR/z-ai-2`.
4. Complete Git history bundle and source snapshot for legacy `HEAVIXIR/z`.
5. SHA-256 manifest and archive metadata.

The workflow is deliberately manual (`workflow_dispatch`) for its first operational phase. Do not schedule repeated full dumps until actual database sizes, B2 free allowance, expected growth, and retention/cost have been measured. The bucket currently uses Keep all versions; no automated deletion or lifecycle expiration is configured by this change. A pull-request-only static-validation job also parses the workflow YAML and runs `bash -n` against embedded Bash blocks; the archive job is explicitly skipped for pull-request events and runs only after a manual dispatch.

## Required GitHub Actions secrets

Create these repository Actions secrets. Values must be entered in GitHub's secret UI and must never be committed or pasted into issues/logs:

| Secret | Purpose |
|---|---|
| `HEAVIX_APP_PREVIEW_DATABASE_URL` | Direct PostgreSQL URL for App Preview only; dedicated read-only backup role |
| `HEAVIX_STORE_PREVIEW_DATABASE_URL` | Direct PostgreSQL URL for Store Preview only; dedicated read-only backup role |
| `HEAVIX_DB_BACKUPS_B2_KEY_ID` | Backblaze application key ID scoped only to `heavix-db-backups` |
| `HEAVIX_DB_BACKUPS_B2_KEY` | Backblaze application key secret scoped only to `heavix-db-backups` |

The B2 key must be restricted to the dedicated `heavix-db-backups` bucket and only the operations needed to list/write/read archive objects. Do not reuse the account master key. Credentials are scoped to only the workflow steps that need them; transformed PostgreSQL DSNs are masked before being passed to the dump step. The existing `heavix-dev-assets` bucket must never receive database dumps.

The workflow also requires repository variables `HEAVIX_APP_PREVIEW_BACKUP_ROLE`, `HEAVIX_STORE_PREVIEW_BACKUP_ROLE`, and the public age recipient `HEAVIX_B2_AGE_RECIPIENT`. The public recipient is not a secret; the corresponding private age identity must remain offline and must never be added to GitHub. Before any database contact, it performs a disposable encryption probe with the configured post-quantum recipient and a read-only `head-bucket` check against `heavix-db-backups`; failure of either stops the run before the DB preflight/dumps.

## Pre-archive secret scanning

Before any Git bundle is created or uploaded, the workflow downloads the pinned Gitleaks CLI release `8.30.1`, verifies its archive against the release-published SHA-256 checksum file, and scans the complete history of both repositories with redaction enabled. The CLI is used directly rather than the Gitleaks GitHub Action, avoiding that Action's separate organization-license requirement.

Any detected finding fails the workflow before database dump/upload steps proceed. Do not add broad allowlists or silently suppress findings. Each result must be reviewed; confirmed exposed credentials must be rotated/revoked through their owning provider before the archive proceeds. A clean Gitleaks result reduces risk but is not proof that no secret exists.

## Database identity and credential hard gate — authoritative current state

**Do not dispatch the archive job.** The current Prisma Postgres access model does not provide custom database roles or database-enforced read-only credentials. A second connection string is not a read-only role; generated credentials have the same database-user privileges.

The current workflow deliberately contains the hard-coded setting `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false`. Its dispatch gate exits before the archive job can connect to either database. This is a source-level safety control, not a configurable readiness variable. Do not change it to `true`, add a repository-variable override, or otherwise bypass it.

The older sections of this runbook that describe `HEAVIX_APP_PREVIEW_BACKUP_ROLE`, `HEAVIX_STORE_PREVIEW_BACKUP_ROLE`, SELECT-only role checks, or a "dedicated read-only backup role" are historical design assumptions and are **not currently achievable with the inspected Prisma Postgres access model**. They are superseded by this hard gate and the decision in [PRISMA-POSTGRES-EXPORT-DECISION.md](./PRISMA-POSTGRES-EXPORT-DECISION.md).

### Current mandatory controls

1. Do not create or populate `HEAVIX_APP_PREVIEW_DATABASE_URL` or `HEAVIX_STORE_PREVIEW_DATABASE_URL` for this workflow.
2. Do not create ordinary Prisma connection strings and label them "backup-readonly"; that does not reduce their privileges.
3. Do not dispatch `Backblaze B2 Archive`, run `pg_dump`, or upload a database archive.
4. Do not set `HEAVIX_B2_DB_IDENTITY_GATE` or `HEAVIX_B2_ARCHIVE_READINESS_GATE` to bypass the architecture blocker.
5. The old server-address and postmaster-start fingerprints are only point-in-time network fingerprints; they do not prove durable database identity or environment binding. They must not be used as a substitute for provider-verified App Preview / Store Preview identity.
6. The current workflow may be statically validated in CI. Its archive job remains unavailable until a separately reviewed architecture supplies genuine least-privilege read access, durable database identity proof, bounded retention, key custody and a tested restore path.
7. Keep Production excluded. No Production database URL, credential, dump, restore or archive is in scope.

The approved next engineering task is a disposable-fixture proof of an application-mediated logical export against the repository's actual Prisma 6.11.1 client. It must prove strict model/field allowlists, read-only behavior, fail-closed write/raw/unsafe paths, bounded pagination, consistent-snapshot behavior, encrypted output and a tested importer. This is not a full PostgreSQL backup and is not approved for Preview or Production access yet.

## Run

GitHub → `HEAVIXIR/z-ai-2` → Actions → **Backblaze B2 Archive** → Run workflow. This manual dispatch is blocked until the database identity hard gate above is independently satisfied.

The job fails closed if a required secret or repository variable is missing, either DB URL is not PostgreSQL or does not use the direct Prisma endpoint, a Preview server fingerprint or read-only role check fails, the Gitleaks history scan fails, a dump is empty, `pg_restore --list` cannot parse it, a Git bundle fails verification, age encryption fails, any plaintext payload remains in the upload allowlist, local checksums fail, B2 cannot be reached, a remote object size differs from its local file, or a downloaded post-upload object fails SHA-256 comparison against the local manifest.

After each upload, the workflow now downloads that exact object from B2 to the ephemeral runner and compares its SHA-256 digest with the locally generated `SHA256SUMS` entry. This is a read-after-write byte-integrity check; it is stronger than `ContentLength` alone, but it is not encryption, retention validation, or a restore rehearsal. `SHA256SUMS` covers every payload plus `manifest.json`; because a checksum file cannot contain its own digest, the workflow computes the local `SHA256SUMS` digest independently and compares it with the downloaded copy.

Object layout:

```
heavix-archive/YYYY/MM/DD/run-<run-id>-attempt-<n>/
  main.dump.age
  store.dump.age
  heavix-source.bundle.age
  heavix-source.tar.gz.age
  heavix-legacy.bundle.age
  heavix-legacy.tar.gz.age
  SHA256SUMS
  manifest.json
```

## Client-side encryption design

The implementation and custody design is recorded in [BACKUP-ENCRYPTION-DESIGN.md](./BACKUP-ENCRYPTION-DESIGN.md). The workflow encrypts each DB and source payload to the public recipient with age v1.3.2 before B2 upload; only ciphertext is included in the upload allowlist. The private identity is kept offline and is never sent to GitHub Actions. CI tests round-trip and authenticated tamper rejection. The owner must still generate the real keypair, store the public recipient in the repository variable, verify offline private-key custody, and prove decryption of a disposable fixture before archive readiness can be approved.

## Restore outline

1. Download the selected run's objects from B2 to a controlled restore host.
2. Run `sha256sum -c SHA256SUMS` before decryption.
3. Decrypt the corresponding `.age` files using the offline private identity.
4. Inspect decrypted dump metadata with PostgreSQL 17 `pg_restore --list`.
5. Restore Main and Store into two separate, newly provisioned, isolated PostgreSQL databases. Never overwrite a live target during a rehearsal.
6. Compare table counts, migration history, critical row counts, constraints, and application-level sentinels.
7. Record restore duration and evidence before declaring the archive recoverable.

Git recovery:

- First decrypt `heavix-source.bundle.age` with the offline age identity, then clone the resulting `heavix-source.bundle` to restore the captured target repository refs.
- First decrypt `heavix-legacy.bundle.age`, then clone the resulting `heavix-legacy.bundle` to restore the captured legacy repository refs.
- Decrypt the `.tar.gz.age` files before inspecting source snapshots. They are not substitutes for the Git bundles.

## Explicitly not covered yet

This workflow does **not** claim to archive all HEAVIX state. The following require separate integration or inventory:

- Media binary objects currently written by `src/lib/media-service.ts` to `public/uploads/YYYY/MM`, plus their `.meta.json` sidecars. These files live on the application host/volume and are not accessible to this GitHub Actions runner. The app still returns relative `/uploads/...` URLs.
- Other user-generated files, documents, video, exports, or attachments outside the two database dumps and Git repositories.
- Deployment configuration, DNS, Cloudflare settings, provider-side secrets, and environment variables. Secrets must be backed up through their owning secret manager, never exported as plaintext into B2.
- A live restore rehearsal against representative real backup data. `pg_restore --list` is a format check, not proof of successful restoration.
- Database roles/ownership/global objects and extensions not represented in ordinary per-database dumps. Inventory and restore them separately where required.

## Architecture work required before media cutover

The current canonical media service uses local filesystem writes, recursive sidecar JSON scans, and relative public URLs. Do not bolt B2 calls into API routes. Introduce a storage port behind the existing media service, retain the current validation/Sharp pipeline, and persist stable object keys rather than expiring presigned URLs. Because the bucket is private, public media delivery must be deliberately designed (authenticated/proxy route or short-lived signed reads) without leaking application keys. Existing API contracts and consumers must remain compatible or be migrated with tests.

Do not enable public bucket access as a shortcut. Do not delete local media after upload until remote object integrity, metadata parity, URL delivery, rollback, and restore have all passed.

## Current verified evidence

Read-only Prisma workspace metadata inventory (rechecked 2026-11-06):

| Resource | Prisma database ID | Expected system identifier | Status |
|---|---|---:|---|
| App Preview | `db_ew8d6duermpt125paxaqorr9` | `7701427422680793119` | Ready |
| Store Preview | `db_cmtgxfrfwxw5mi77020tcnc3` | `7701425043360235551` | Ready |
| Production | `db_rc9ln1df4rwgxducp2zsge2s` | Not an archive target | Ready; explicitly excluded |

- Prisma automated backup listings for App Preview and Store Preview are empty.
- No Prisma Object Store buckets exist in the workspace.
- These resource IDs/system identifiers are provider-side metadata evidence. The workflow additionally requires its point-in-time server-address/start-time preflight; neither evidence source should be silently substituted for the other.
- No database connection or SQL query was executed by this PR update.

- Existing bucket `heavix-dev-assets` exists and is private, but is reserved for development assets and must not receive database backups.
- Dedicated bucket `heavix-db-backups` has not been created; no database archive writes are permitted until it is provisioned and all readiness gates are satisfied.
- AWS CLI profile `heavix-b2` was configured locally by the operator.
- A prior single-object upload/download round-trip succeeded and SHA-256 matched:
  `A83A35F20962B88F225EAD001F15B85855343C6A6C37711D85398F780E9F7888`.
- That test object and its two local temporary files were subsequently deleted with operator approval.
- No current archive payload is known to exist in the bucket after cleanup.
- No B2 application key value is stored in this repository or this document.


## Operator inventory correction — 2026-11-06 (supersedes earlier proposed/not-created statements)

This section records the latest operator-confirmed infrastructure state and supersedes earlier historical statements in this document that the dedicated bucket, B2 key, or age recipient had not yet been configured. Historical entries above are retained as a chronological record; they are not current state.

### B2 destination and credentials

- The dedicated private bucket `heavix-db-backups` has been created in Backblaze B2. It is separate from `heavix-dev-assets`.
- The bucket's server-side encryption is enabled and its lifecycle is Keep all versions. This is not a bounded-retention policy; object-version growth remains an unresolved storage/cost risk.
- The operator confirmed that the current B2 application key is restricted to `heavix-db-backups` and has exactly `listBuckets`, `readFiles`, and `writeFiles` capabilities. The previous broader key was revoked and the corresponding GitHub Actions secrets were replaced.
- The B2 key is not a database credential and does not establish database backup readiness. No archive object has been written by this workflow.

### Age recipient and private-key custody

- The operator confirmed age CLI v1.3.2, an existing local private identity, successful public-recipient derivation, and registration of the public recipient in repository variable `HEAVIX_B2_AGE_RECIPIENT`.
- The private identity has not been shared with GitHub Actions or this repository.
- Independent evidence of two geographically/administratively separate recovery copies and a full decrypt-and-restore rehearsal has not been recorded. These remain release gates.

### Prisma Postgres credential limitation — hard architectural blocker

The current Prisma Postgres documentation states that every generated credential for a database uses the same database user, differs only by password, and receives the same full access. Prisma Postgres does not support custom roles or read-only credentials. See:
- https://www.prisma.io/docs/postgres/database/connecting-to-your-database
- https://www.prisma.io/docs/postgres/faq

Consequences for this workflow:
- Creating a connection string named `backup-readonly` would not make it read-only.
- The current workflow's `HEAVIX_APP_PREVIEW_BACKUP_ROLE` and `HEAVIX_STORE_PREVIEW_BACKUP_ROLE` expectations cannot be satisfied by creating ordinary Prisma connection strings.
- Do not create new full-access credentials, do not populate the two Preview database URL secrets, and do not set either dispatch-readiness latch as a workaround.
- The present direct-Postgres `pg_dump` design must be redesigned or explicitly replaced with a different provider/backup architecture before a real archive can be authorized.

### Identity preflight limitation

The workflow currently checks point-in-time server address and PostgreSQL postmaster-start timestamps, but does not query and compare `current_database()` or a provider-verifiable system identifier. Those network fingerprints are not a substitute for a durable database identity check. The workflow must remain blocked until identity verification is redesigned and tested.

### Current status

- App Preview and Store Preview are Ready according to Prisma workspace metadata.
- Prisma automated-backup listings for both Preview databases are empty.
- No database SQL was executed as part of this inventory update.
- No Production operation, database write, archive dispatch, B2 archive upload, Worker deployment, DNS change, or merge was performed.
- PR #188 remains Draft/Open/unmerged. Keep the archive dispatch blocked until the architecture and every remaining recovery, retention, and identity gate are resolved.


## Enforced Prisma credential safety block — 2026-11-06

A code-level fail-closed guard was added to the manual dispatch gate. The archive cannot proceed while `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false`. This is intentionally hard-coded in workflow configuration, not a repository variable, so setting operational attestation variables cannot bypass the provider limitation.

Official Prisma documentation confirms:
- All generated credentials for a Prisma Postgres database share the same database user and full database access; only the password differs.
- Prisma Postgres does not support custom PostgreSQL roles or read-only credentials.
- A credential cannot be restricted to selected tables, schemas, or PostgreSQL roles.
- The direct connection is the documented path for `pg_dump`, but it does not provide a least-privilege credential.

References:
- https://www.prisma.io/docs/postgres/database/connecting-to-your-database
- https://www.prisma.io/docs/postgres/faq
- https://www.prisma.io/docs/postgres/database/backups

The existing `pg_dump` job therefore must not be run with a Prisma-generated full-access credential. Do not create or populate GitHub Preview database URL secrets, and do not set readiness latches to work around this guard. A replacement export path must be designed and reviewed so that the archive runner never receives a full-access database credential.

### Snapshot availability and zero-cost constraint

- The Prisma connector currently returns no automated backup snapshots for either App Preview or Store Preview.
- Official Prisma docs state that daily automated snapshots are available on Starter, Pro, and Business plans, only on days with database activity; the Free plan has no automated backups. The workspace metadata endpoint does not expose the current billing plan, so this document does not assert which plan is active.
- The project constraint remains zero paid spend. Do not upgrade a plan to obtain snapshots.
- Until an external export path is implemented and restore-tested, neither Preview database has a verified recoverable backup in the inspected Prisma backup inventory.

### Current dispatch status

- Client-side age encryption is implemented and its synthetic round-trip/tamper tests pass in PR CI.
- The dedicated private B2 bucket and least-privilege B2 application key are operator-confirmed; the public age recipient is operator-confirmed in the repository variable.
- B2 Keep all versions remains unbounded; retention/cost controls are unresolved.
- Private-key recovery custody and an isolated end-to-end restore rehearsal remain unverified.
- The new hard-coded Prisma access-model guard must remain false until a separately reviewed, least-privilege export architecture replaces the direct Prisma `pg_dump` credential path.
- No database URL secret was created or read, no database was contacted, no archive was dispatched, and no B2 archive object was written by this hardening change.


### Existing application backup endpoint is not an approved archive path

The current Main branch contains `src/app/api/admin/backup/route.ts` and `scripts/backup.sh`. The endpoint:
- Runs `bash scripts/backup.sh` through Node `child_process.execFile`.
- Uses the application's `DATABASE_URL` and `STORE_DATABASE_URL` credentials, not independently restricted backup identities.
- Writes plaintext `main.sql` and `store.sql` plus checksums into a local `./backups` directory.
- Depends on a Node child process, a local filesystem, and an installed `pg_dump` executable.

This is not a suitable Cloudflare Workers archive mechanism: Workers do not provide the required general-purpose child-process execution or durable local filesystem. It is also not an approved external backup pipeline because it uses the application's full-access Prisma credentials and leaves plaintext dump files on the app filesystem. Do not invoke or expose this endpoint as a workaround for the blocked B2 workflow. A future replacement must be designed for the actual deployment runtime, stream data safely, encrypt before persistence, avoid exposing general SQL access, and pass a complete isolated restore rehearsal.


## Consolidated operator history and evidence boundaries — 2026-11-06

This section is the current concise source of truth for the two B2 buckets and the backup tests. It supersedes stale historical statements earlier in this runbook that describe the dedicated bucket as proposed/not created. Historical notes are retained only for chronology.

### The two existing B2 buckets are distinct

| Bucket | Purpose | Confirmed state | Prohibited use |
|---|---|---|---|
| `heavix-dev-assets` | Existing development assets / future private media storage (tracked by Issue #189) | Private; bucket ID `356d017312aba16dac1c0411`; server-side encryption enabled; lifecycle Keep all versions; older bucket | Do not place database dumps here |
| `heavix-db-backups` | Dedicated database/source archive destination (tracked by PR #188) | Private; bucket ID `253da133c22ba1fdac1c0411`; server-side encryption enabled; lifecycle Keep all versions; created 2026-11-06 | Do not treat bucket creation as proof an archive exists |

Both use the B2 S3 endpoint `s3.us-east-005.backblazeb2.com`. Keep-all-versions is currently unbounded; a retention and storage cap still needs a deliberate policy. B2 server-side encryption is not a substitute for the workflow's client-side age encryption.

### Local PowerShell / B2 object-storage smoke test — operator-confirmed historical result

The operator previously configured the local AWS CLI profile `heavix-b2` in Windows PowerShell and completed a single-object round trip: upload, download, SHA-256 comparison, and deletion of the test object and temporary local files. The recorded digest was:

```
A83A35F20962B88F225EAD001F15B85855343C6A6C37711D85398F780E9F7888
```

This is accepted as evidence that the local B2 S3-compatible access path and object transfer worked at that time. The exact target bucket for that historical test is not identified in the retained evidence, so it must not be attributed to `heavix-db-backups` without checking the local command history. The test object was deleted; it was not a retained backup.

### Dedicated B2 key — operator-confirmed

The application key currently used for the database-backup bucket is confirmed by the operator as restricted to `heavix-db-backups`, with exactly `listBuckets`, `readFiles`, and `writeFiles`. The previous broader key was revoked, and the GitHub repository secrets were replaced. Never retrieve, print, paste, or commit the key values. This confirms the configured access scope as operator-reported; it does not prove a database archive has been uploaded.

### PostgreSQL backup/restore proof — independently recorded in GitHub CI

PR #122 (merged) repaired the Docker/Node backup runtime contract and added disposable Compose backup proof. PR #137 (merged) added a paired Main + Store PostgreSQL 17 rehearsal using four disposable databases, non-zero sentinel rows, the actual `scripts/backup.sh`, SHA-256 validation, restore into separate targets, and exact sentinel comparison. This is meaningful evidence that the paired local/container backup script can create and restore both database dumps in an isolated disposable test.

- PR #122: https://github.com/HEAVIXIR/z-ai-2/pull/122
- PR #137: https://github.com/HEAVIXIR/z-ai-2/pull/137
- Related tracking Issue #121 remains open: https://github.com/HEAVIXIR/z-ai-2/issues/121

This CI evidence is separate from the operator's B2 object-transfer smoke test. Neither alone proves the combined path `PostgreSQL dump → age encryption → B2 upload → remote read-back → offline decryption → PostgreSQL 17 restore`.

### Current PR #188 exact-head result

- PR #188 HEAD: `962878254ccb9dd3f83c19c43f5f226ac0f27450`.
- Backblaze B2 Archive run `42187016175`: **SUCCESS** for workflow YAML/Bash validation, pinned age v1.3.2 encrypt/decrypt round-trip, authenticated ciphertext tamper rejection, and synthetic manifest/read-back checksum tests.
- In that same run, both `Require Preview identity, archive readiness, and encryption implementation` and `Verify and archive databases and Git history` were **SKIPPED** because the event was a pull request. No DB dump, B2 archive upload, or cloud restore occurred.
- Main CI run `42187015916` was still in progress at the time of this record; do not report it as passed until its exact-head result is complete.
- The workflow has a code-level hard block because Prisma Postgres credentials are full-access and Prisma does not provide custom/read-only DB roles. Do not bypass it by creating another named Prisma connection string or by populating GitHub DB URL secrets.

### What is already working vs. what remains unproven

| Capability | Evidence | Status |
|---|---|---|
| B2 S3-compatible single-object upload/download/delete | Operator-confirmed local PowerShell smoke test with matching SHA-256 | Proven historically |
| Two distinct private B2 buckets | Operator-confirmed inventory and recorded bucket IDs | Provisioned |
| Bucket-scoped B2 application key | Operator-confirmed exact scope/capabilities; previous broader key revoked | Configured |
| Paired Main + Store PostgreSQL dump and restore | Merged PR #137; disposable PostgreSQL 17 CI with sentinels and SHA-256 | Proven in isolated CI |
| age encryption/decryption and tamper detection | PR #188 exact-head static CI | Proven with synthetic fixtures |
| Encrypted PostgreSQL archive uploaded to `heavix-db-backups` | Archive job skipped; hard gate remains false | Not yet performed |
| Remote encrypted-object read-back for real DB dumps | No archive object created by PR #188 | Not yet performed |
| Offline decrypt + PostgreSQL restore of a real B2 archive | No real archive exists in evidence | Not yet performed |
| Media asset migration to `heavix-dev-assets` | Issue #189 remains open | Not yet implemented |
| Bounded retention / lifecycle policy | Both buckets currently Keep all versions | Pending |

### Operational interpretation

It is inaccurate to say that “B2 is not set up” or that “no backup testing has been done.” The local B2 transfer smoke test, dedicated backup bucket/key setup, and disposable paired PostgreSQL backup/restore CI are real completed work and must be preserved in every project handoff.

It is also inaccurate to call the full off-site database backup chain complete: the integrated encrypted PostgreSQL-to-B2 archive, remote read-back of real dump objects, offline decryption, and restore from those exact remote objects have not been demonstrated. Keep PR #188 Draft/Open and its fail-closed dispatch gate intact until a safe export design compatible with Prisma's access model is reviewed and the complete chain is rehearsed.

No secret values, database URLs, or private age identity are stored in this document.


## Integration carry-forward — 2026-12-18

This archive foundation is preserved as source material in canonical Integration. Its workflow is intentionally static-validation-only for pull requests and manual-dispatch-only for the archive path. The dispatch gate and archive job are restricted to the canonical Integration branch. The code-level Prisma full-access credential blocker remains hard-coded false; no archive job can proceed until a separately reviewed least-privilege export architecture replaces the current direct pg_dump path. The workflow does not authorize or perform Production backups, migrations, seeds, or deployments.

The B2 archive is not certified complete: the full remote-object read-back, offline decrypt, and isolated PostgreSQL 17 restore from those exact B2 objects remain unproven. Retention and storage caps, recovery-key custody verification, and Preview identity re-attestation remain required. Do not dispatch the archive workflow during this carry-forward.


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