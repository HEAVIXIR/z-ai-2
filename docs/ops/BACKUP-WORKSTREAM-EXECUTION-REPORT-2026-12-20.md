# HEAVIX Backup Workstream — Execution Report

**Date:** 2026-12-20  
**Repository:** `HEAVIXIR/z-ai-2`  
**Scope:** App Preview encrypted backup, B2 verification, offline restore evidence, and Preview Migration Gate v2.  
**Status:** Implementation and CI validation in progress. Backup producer is not enabled; no live Preview backup or migration was dispatched.

## Executive status

The App schema inventory and typed export manifest are complete, and the full manifest has passed a synthetic export/restore proof against disposable PostgreSQL 17. The first App-only export endpoint and dedicated Age PQ/B2 workflow have been implemented on PR #755. The fail-closed one-migration Preview gate has been carried forward onto the current Integration head on PR #756.

The successful paired backup run is not equivalent to the target App-only design: its logs prove it installed Age 1.2.1 and used an Actions-held legacy Age identity. It is not PQ-encryption or offline-key-custody evidence.

**No Production or Store database write, migration, seed, secret mutation, Worker deployment, or public endpoint enablement was performed.**

## Timeline and verified evidence

### 1. Schema inventory and manifest
- **PR #752:** App schema inventory (132 models), Store schema inventory (34 models), field classification and contract coverage.
- **PR #753:** typed App Preview allowlist: 123 included models, 9 whole-model exclusions, 5 sensitive-field exclusions, deterministic import order, self-reference and `@updatedAt` metadata.
- **CI #50639474823:** passed. Synthetic export/restore traversed all 123 included models and restored 8 synthetic rows across 6 populated models into disposable PostgreSQL 17. This was not a live Preview export and did not upload to B2.

### 2. Paired Preview backup
- **Run #50629818034:** completed successfully.
- Steps confirmed: branch/SHA/Preview confirmation; protected-value validation; Preview identity/TLS/session checks; paired App and Store dumps; encryption; B2 upload and ciphertext read-back; decryption and restore of both dumps into disposable databases; evidence upload.
- Optional RBAC seed, App migration, and global brand seed steps were skipped.
- The run's immutable commit installed `age 1.2.1-1build1` from apt and passed `AGE_IDENTITY` into Actions. Age 1.2.1 predates native PQ support (introduced in 1.3.0). The identity successfully parsed and decrypted in that run, so it was a legacy/non-PQ identity. The locally generated PQ identity is not proven to be configured in GitHub.
- Conclusion: this run proves paired legacy encryption/read-back/restore only. It is not App-only, PQ-compliant, or proof of offline key custody.

### 3. Migration Gate v2 contract failure
- **Runs #50634364614 and #50634368062:** both failed one contract test in `tests/contract/app-preview-migration-gate-v2-workflow.test.ts`. The test expected the obsolete job label `Verify fresh encrypted App-only B2 backup and independent restore`; the workflow actually uses `Verify fresh encrypted App-only B2 backup and offline restore attestation`. Docker build and the other listed jobs passed.
- **PR #744:** superseded and closed after creating **PR #756** from the current Integration head. PR #756 carries the fail-closed workflow, corrected contract expectation, and documentation updates. The original failure and replacement are commented on both PRs.

### 4. First App-only endpoint CI failure and correction
- **CI #50643275871:** `verify` and `docker-build-proof` failed because the new route imported `Prisma` from `@/lib/db`, but that module exports only `db`.
- Correction: removed the invalid import and retained Prisma's tagged `$queryRaw` API. Moved the database identity probe to after successful OIDC token verification so unauthenticated requests cannot trigger the DB probe.
- Additional hardening: the export transaction now executes `SET TRANSACTION READ ONLY` before model reads; a findMany-only facade and RepeatableRead/keyset pagination remain in place. OIDC verification rejects workflow rerun attempts after attempt 1; the unit test uses a deterministic invalid-signature mutation.

### 5. App-only producer implementation
**PR #755** contains:
- GitHub Actions OIDC JWT signature verification via GitHub JWKS, with exact repository ID, owner ID, Integration ref, workflow ref/name, environment, audience, SHA, and run identity checks.
- A bounded NDJSON export stream over the 123-model manifest; 50,000-row/50 MiB defaults; RepeatableRead; PostgreSQL transaction-level read-only mode; findMany-only delegate facade; stable string-ID keyset pagination.
- Internal route `/api/internal/backup/app-preview-export`, disabled unless both Worker flags are explicitly true and live database name/OID/system-identifier match protected pins.
- Dedicated `.github/workflows/app-preview-backup.yml`: Age v1.4.0 checksum pin, PQ recipient validation, disposable PQ encrypt/decrypt self-test, OIDC request, encrypted App-only export, B2 upload with write-only key, and separate read-only B2 read-back job with manifest/ciphertext SHA-256 verification.
- Unit and contract tests for OIDC, export transaction, workflow environment/secret separation, PQ encryption and B2 read-back.

No Worker flags or bindings were changed, no GitHub environment values were created/read, and this workflow was not dispatched. The endpoint remains disabled.

### 6. Documentation and branch comments
PR #756 updates:
- `docs/ops/OPS-001-INTEGRATION-READINESS.md`
- `docs/ops/BACKUP-ENCRYPTION-DESIGN.md`
- `docs/ops/BACKBLAZE-B2-ARCHIVE.md`
- `docs/ops/PRISMA-POSTGRES-EXPORT-DECISION.md`
- `docs/ops/APP-PREVIEW-EXPORT-MANIFEST.md`
- `docs/ops/APP-STORE-LOGICAL-EXPORT-INVENTORY.md`
- `docs/ops/APP-PREVIEW-B2-BACKUP-RESTORE-LEAST-PRIVILEGE.md`

The PR discussion records the CI failures, fixes, Age 1.2.1 finding, exact protected configuration names, and remaining hard gates. PR #744 is closed as superseded by #756.

## Current CI runs to verify before merge

- PR #755 latest implementation head: `85f6eb26e9dc872c3550e032e504c8623dcc4514`; latest push CI run #50650040953 was pending when this report was prepared. Earlier run #50649196449 passed phase tests, integration tests, contract/unit tests, E2E smoke, PostgreSQL migration proofs, TLS, Workerd smoke, Cloudflare compatibility, and audit; Docker image build passed but its final Caddy→app connectivity proof was still running when the next commit superseded the run.
- PR #756 latest documentation/gate head: `0baf339f35c24be138c1f120986cedd9e3af8bb5`; latest push CI run #50650135076 was pending when this report was updated. The immediately preceding run #50649715343 was in progress on the prior head. The verify job had passed Preview SQLite schema validation, Worker Prisma typecheck, schema push to disposable fixtures, Prisma logical-export proof, App full-manifest encrypted restore proof, security tests, and initial integration tests; remaining integration/build steps were still running.

Run statuses must be refreshed from GitHub before merge decisions; a superseded/cancelled attempt is not a green check.

## Exact protected configuration still required

The exact variable/secret names are documented in the App-only runbook. In summary:

- Cloudflare Preview Worker flags: `HEAVIX_BACKUP_EXECUTION_ENABLED`, `HEAVIX_APP_PREVIEW_EXPORT_ENABLED` (keep disabled until all gates pass).
- Worker identity/audience pins: `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE`, `HEAVIX_APP_PREVIEW_DATABASE_OID`, `HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER`.
- GitHub `app-preview-backup`: export URL/audience, PQ Age public recipient, DB identity pins, B2 write-only key.
- GitHub `app-preview-backup-readback`: separate B2 read-only key.
- GitHub `preview-backup`: only public minisign verification material and read-only B2 access for Migration Gate v2.
- Offline: Age private identity, minisign signing private key, and separate prefix-scoped attestation upload credential.

No secret value belongs in chat, source code, artifacts, or workflow logs.

## Remaining work — required order

1. Refresh CI for PR #755 and #756 at their latest heads; fix any failures and require green current-head checks.
2. Complete independent security review of JWT/JWKS validation, Worker runtime behavior, export bounds, and DB identity attestation.
3. Prove whether the App Preview DB role can execute `pg_control_system()`. If it cannot, design a least-privilege identity attestation method; do not casually grant broad monitoring/superuser privileges.
4. Add a durable single-use OIDC replay guard. Rejecting rerun attempts is implemented, but does not stop replay of the same valid token during its short validity window.
5. Provision and independently verify the protected Worker/GitHub variables and secrets listed above. Keep both Worker enablement flags disabled until review is complete.
6. Merge the reviewed PRs to Integration only after their current-head CI checks pass. No Production merge/deploy is implied.
7. Only after explicit owner authorization, dispatch the App-only backup workflow. Confirm successful Age v1.4.0 PQ encryption, B2 write, separate read-only remote read-back, exact manifest, and immutable run prefix.
8. An offline operator downloads the ciphertext, verifies SHA-256, decrypts with the offline Age identity, restores to disposable PostgreSQL 17, verifies row/FK/index/sequence/ledger invariants, signs the manifest-bound restore attestation with the offline minisign key, and uploads the attestation pair with a separate prefix-scoped key.
9. Only after the independent restore evidence is verified may the separately protected Migration Gate v2 be considered for one explicitly approved App Preview migration. No Store or Production scope.

## Explicit non-actions

- No Preview migration or Preview/Store/Production seed was dispatched. CI does run `Seed RBAC` and `Seed catalog data` steps, but `.github/workflows/ci.yml` pins `DATABASE_URL`/`STORE_DATABASE_URL` to the disposable PostgreSQL 17 service on `localhost` (`heavix_test` and `heavix_store_test`) and sets `NODE_ENV=test` plus `HEAVIX_ALLOW_TEST_FIXTURE_SEED=1`; those are CI fixtures, not the live Preview databases.
- No live App Preview export or B2 upload was performed by the new App-only workflow.
- No B2 object was deleted or overwritten by this work.
- No GitHub or Cloudflare secret/variable was changed.
- No Worker deployment or public endpoint enablement occurred.
- No Store or Production database operation occurred.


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

## Addendum — 2026-12-21 exact-head status

- PR #755 head `6ace18ee8eee90747c5175c22292bc33354e74ec` is 83 commits ahead / 0 behind Integration `5e86956a8629fc2794f5fdb65ad17282d40352db`; GitHub reports mergeable.
- Exact-head CI run `50676204216` completed successfully. Verify, Docker Build Proof, Phase Tests, Audit Transaction, TLS Proof, Workerd runtime smoke and Cloudflare compatibility passed. Preview paired migration diagnostics and legacy archive inventory remain skipped, not passed.
- B2 Archive run `50676075253` validates workflow syntax and synthetic Age encryption/tamper/manifest/checksum behavior only. Preview identity/archive readiness and actual archive jobs were skipped.
- No real App Preview backup, B2 read-back, offline restore or signed restore attestation has occurred. The owner must verify the protected system-identifier pin, protected environment/secrets and B2 retention/versioning, then authorize the migration-bound backup workflow. Do not infer migration/operation inputs from repository state.
- PR review inventory currently contains no inline review threads or submitted review records. No merge, Worker enablement, secret mutation, migration, seed, Store DB or Production action has been performed.

**Status:** implementation and exact-head CI successful; operational backup and independent restore remain unproven and are not marked complete.

### Cloudflare protected binding audit — 2026-12-21 (read-only)

Worker script heavix-preview currently has HEAVIX_BACKUP_EXECUTION_ENABLED=false and HEAVIX_APP_PREVIEW_DATABASE_OID. The Worker endpoint's HEAVIX_APP_PREVIEW_EXPORT_ENABLED, HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER and HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE bindings are absent. HEAVIX_APP_PREVIEW_EXPORT_URL and the dedicated B2 write/read credentials are GitHub Actions Environment variables/secrets, not Worker bindings. Legacy Worker B2 bindings are not substitutes. No secret values were read, and no Cloudflare settings were changed.

This is a concrete blocker for live backup: keep the endpoint fail-closed until the owner independently verifies the system identifier against authoritative provider metadata, provisions the required Worker endpoint bindings, and provisions the dedicated GitHub Actions Environment variables/secrets for App Preview export and B2 write/read. Do not dispatch using legacy credentials.

## Correction and exact-head evidence — 2026-12-21

**Storage architecture correction:** Backblaze B2 remains the sole archive target. Cloudflare R2 is not available under the account's payment constraints and is not required by HEAVIX. Do not request R2 activation or add an R2 dependency.

**Fresh Cloudflare read-only inventory:** Worker `heavix-preview` settings and secret binding names were readable. Existing names include `HEAVIX_BACKUP_EXECUTION_ENABLED=false`, `HEAVIX_APP_PREVIEW_DATABASE_OID`, and legacy B2 bindings `B2_KEY_ID`, `B2_APPLICATION_KEY`, `B2_BUCKET_NAME`, `B2_REGION`, `B2_S3_ENDPOINT`, `B2_MEDIA_PREFIX`. The Worker export flag, protected system-identifier pin and export audience are absent. The export URL and dedicated B2 write/read credentials are GitHub Actions Environment variables/secrets, not Worker bindings. No secret values were read and no mutation was attempted. This proves read access only, not write/admin access. Legacy B2 credentials must not be repurposed.

**Workflow evidence on exact PR head `333755a59cac2ad3ae9fbcddf44aa4548700fc0f`:**
- PR CI run `50678383611`: verify, Docker build proof, phase tests, transaction audit, TLS proof, Workerd smoke and Cloudflare compatibility all SUCCESS. Preview paired migration diagnostics and Legacy archive inventory SKIPPED.
- Push CI run `50678331831`: substantive jobs SUCCESS; the same two diagnostic jobs SKIPPED.
- Backblaze B2 Archive run `50678336035`: YAML/Bash validation, Age encryption/decryption/tamper rejection and synthetic manifest/checksum checks SUCCESS. Preview identity/archive readiness and actual archive jobs SKIPPED.
- These results are not a live B2 backup, remote read-back, offline decrypt/restore or restore attestation.

No workflow dispatch, live Preview export, B2 object write/read-back, secret mutation, Worker deployment/enablement, database migration/seed, Store DB or Production operation occurred. The execution flag remains false. The remaining operational gates are protected App Preview configuration, authoritative identity-pin verification, B2 retention/versioning evidence, explicit authorization, real B2 read-back and independent offline PostgreSQL 17 restore.


## Addendum — refreshed Cloudflare authorization and final exact-head CI — 2026-12-21

The owner reauthorized the Cloudflare ChatGPT connection with the highest available access. The current connection authenticates as `heavixir@gmail.com` (stable profile ID `user:0797ed23a130cacee48d2597bab8260`). Fresh GET requests for account, Worker list, `heavix-preview` settings, and secret-name inventory succeeded. This confirms authentication/read access only; no write call was attempted, no secret values were read, and no settings were changed. No additional API token was created because no specific operation currently requires a separate credential.

PR #755 exact-head CI run `50680379762` on head `8309a6f68edfbf33d106fff81d67369dae88487d` completed with SUCCESS for `audit-transaction`, `phase-tests`, `verify`, `Workerd runtime smoke`, `Cloudflare compatibility`, `tls-proof`, and `docker-build-proof`. Preview paired migration diagnostics and legacy archive inventory remain SKIPPED.

B2 Archive run `50680386976` passed YAML/Bash validation; actual archive and Preview identity/readiness jobs were SKIPPED. It is not a live backup, B2 read-back, offline restore, or signed attestation.

The current Integration comparison is 103 ahead / 0 behind (merge base `5e86956a8629fc2794f5fdb65ad17282d40352db`). PR #755 remains open/unmerged and has no independent submitted review or inline review thread. The live Worker remains disabled (`HEAVIX_BACKUP_EXECUTION_ENABLED=false`). No backup dispatch, B2 transfer, secret mutation, Worker deploy, migration, seed, Store DB, or Production operation occurred. Backup/Restore is not complete.


## Correction — Backup credential placement — 2026-12-21

Review of the actual export route and backup workflow corrected a previous inventory error. The Worker does **not** need B2 write/read credentials: those are GitHub Environment secrets, with write credentials in `app-preview-backup` and read credentials in `app-preview-backup-readback`. `HEAVIX_APP_PREVIEW_EXPORT_URL` is also a GitHub Environment variable, not a Worker binding.

The Worker endpoint itself expects `HEAVIX_BACKUP_EXECUTION_ENABLED`, `HEAVIX_APP_PREVIEW_EXPORT_ENABLED`, `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE`, `HEAVIX_APP_PREVIEW_DATABASE_OID`, and `HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER`. The current read-only Worker audit observed the execution flag false and database OID binding present; the export flag, audience and system-identifier pin were absent. The workflow source also expects GitHub Environment secret `HEAVIX_APP_PREVIEW_DATABASE_OID` and variables `HEAVIX_APP_PREVIEW_DATABASE_SYSTEM_IDENTIFIER`, `HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE`, `HEAVIX_APP_PREVIEW_EXPORT_URL`, and `HEAVIX_APP_PREVIEW_AGE_RECIPIENT`.

Workflow source confirms required names, not that GitHub environment secrets/variables have actually been provisioned. Those must be verified before dispatch. No B2 credential should be added to the Worker; legacy Worker B2 bindings are not substitutes.


## Exact-head execution update — 2026-12-21 (PR #755 head ef58760c)

**Repository state verified from GitHub:** PR #755 is OPEN, not merged, GitHub reports mergeable=true; head `ef58760c5d59149100ac112f0d19cedfaa54e8be`, base `integration/preview-readiness-workerd-2026-11-15` at `5e86956a8629fc2794f5fdb65ad17282d40352db`. Compare: 105 commits ahead / 0 behind. This is not a merge approval; the PR remains unmerged.

**Operation 1 — PR synchronization / code validation:** exact-head push CI `50681935309` and PR CI `50681981072` both completed SUCCESS. On each run, `verify`, `phase-tests`, `audit-transaction`, `tls-proof`, `docker-build-proof`, `Workerd runtime smoke (no database)`, and `Cloudflare compatibility (report-only)` passed. `Preview read-only paired migration diagnostics` and `Legacy archive inventory (read-only)` were SKIPPED on both runs; skipped is not pass. PR remains open/unmerged. The separate SALE listing browser acceptance workflow was also skipped and is outside the two scoped operations.

**Operation 2 — encrypted App Preview backup / independent restore:** B2 Archive validation run `50681939713` completed SUCCESS only for the static validation job: workflow YAML/embedded Bash syntax, pinned Age cryptography, tamper rejection, and synthetic manifest/checksum read-back checks. Its `Require Preview identity, archive readiness, and encryption implementation` and `Verify and archive databases and Git history` jobs were SKIPPED. Crucially, the dedicated workflow `.github/workflows/app-preview-backup.yml` is a separate `workflow_dispatch` workflow; no run for that workflow exists on this exact head. Therefore no real Preview export, Age-encrypted B2 upload, B2 read-back, offline PostgreSQL 17 restore, or signed restore attestation is evidenced.

**Verified blockers / gates:** the earlier read-only Worker audit found `HEAVIX_BACKUP_EXECUTION_ENABLED=false`, with export-enabled flag, export audience, and system-identifier pin absent. Protected GitHub Environment configuration for `app-preview-backup` and `app-preview-backup-readback` (including App-only B2 write/read secrets, export URL/audience, PQ Age recipient and identity pins) has not been independently proven provisioned. The authoritative App Preview system identifier and B2 retention/versioning controls also remain owner-verification gates. No secrets were read or changed. Backblaze B2 remains the only archive target; R2 is out of scope.

**Actions taken in this update:** refreshed this report and OPS-001 with exact-head evidence and posted a PR #755 status comment. No merge, workflow dispatch, Worker mutation/deployment, secret change, migration, seed, Store DB, or Production operation was performed.

**Completion / ETA:** Operation 1's automated code-validation portion is complete as of 2026-12-21; PR synchronization is not complete until the 105-commit scope is reviewed and the PR is approved/merged under repository policy. Operation 2 is not complete and has no honest calendar completion time until protected config/identity prerequisites are verified. Once those prerequisites are available and separately authorized, estimate 1–2 hours for a successful real backup + B2 read-back, then 2–4 hours for offline restore, reconciliation, and signed attestation, excluding any failures or remediation. These are execution estimates, not a promise or scheduled finish.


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



## Exact-head CI, Integration drift control, and zero-cost tooling — 2026-12-21

- Rechecked PR #755 against canonical Integration (the head of draft PR #340, branch `integration/preview-readiness-workerd-2026-11-15`). Exact comparison is **120 commits ahead / 0 behind**. The PR is not behind Integration at this checkpoint. Continue checking this comparison after every material update; do not allow a nonzero behind count to accumulate.
- PR #755 exact head: `ae3971bd2177da09057e979669510d956fd710d2`. Push CI `50684670572` and PR CI `50684672473` both completed SUCCESS. Seven substantive jobs passed in each. `Preview read-only paired migration diagnostics` and `Legacy archive inventory` were SKIPPED in each; skipped is not pass.
- B2 Archive run `50684672466` passed static YAML/Bash, Age crypto/tamper, and synthetic manifest/checksum checks. The actual archive/readiness jobs were SKIPPED. This is not a real B2 upload, read-back, or restore.
- PR #755 review API and inline review-comment inventory were empty at this checkpoint. Independent security review is still absent. Mergeable=true is not review approval and does not authorize bypassing branch protections.
- PR #340 is a DRAFT validation vehicle; its head is the canonical Integration branch. PR #755 remains open and unmerged.
- **Zero-cost project policy:** no paid capability, subscription, top-up, or paid automation may be introduced into HEAVIX. When a tool quota is exhausted, switch to an available free equivalent (including another already-connected plugin/connector). If no free equivalent is available, pause only that subtask and ask the owner to activate a free alternative. TinyFish is not to be topped up or treated as a project dependency. All other project tools are subject to the same rule.
- No merge, deployment, workflow dispatch, live Preview export, B2 transfer/read-back, offline restore, protected secret mutation, database write, migration, seed, Store DB, or Production operation occurred in this update. Keep `HEAVIX_BACKUP_EXECUTION_ENABLED=false`; R2 remains out of scope and Backblaze B2 remains the only archive target.
