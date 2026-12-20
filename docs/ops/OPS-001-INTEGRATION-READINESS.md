# OPS-001 — Integration / Preview readiness execution record

**Recorded:** 2026-12-19  
**Repository:** HEAVIXIR/z-ai-2  
**Integration branch:** `integration/preview-readiness-workerd-2026-11-15`  
**PR under review:** #340  
**Inspected PR head:** `6b9b81a39abd737f686245448f63ece2028692f1`  
**Scope:** Preview only. Production, Main ref updates, database migrations, seeds, and secret changes are excluded.

## Purpose

This record turns the outstanding review findings into executable work items. It does not mark a gate complete merely because a workflow or test exists.

## Verified completed evidence at the inspected head

- PR #340 remains open and Draft; the most recent review is COMMENTED, not APPROVED. The earlier CHANGES_REQUESTED review remains in review history.
- Exact-head CI run `50488534952` and PR CI run `50488539809` succeeded for seven substantive jobs; Preview diagnostics and legacy archive inventory were skipped in those runs.
- Read-only paired Preview diagnostics run `50491107843` succeeded for App/Store identity, migration history, and schema fingerprints.
- Paired encrypted Preview B2 backup run `50491270501` succeeded, including upload/read-back, checksum verification, decryption, and disposable PostgreSQL restore. Its credentials remain full-access Prisma credentials; read-only session settings do not prove database-role least privilege.
- OpenNext runtime proof `50488539812` succeeded without DB bindings. It is not a canonical Preview deployment.
- The previous legacy archive inventory `50312663024` reported 13/13 archives and 2,751 entries. This is historical evidence, not a fresh scan of the external legacy repository at this execution timestamp.
- The paired App SQL precondition fixture and migration allowlist/quarantine corrections remain validated by the recorded exact-head CI.

## Work items — do not close without attached evidence

### P0 — Canonical Cloudflare Preview deployment and real user journey

The repository contains `.github/workflows/heavix-canonical-preview-deploy.yml`, a manually dispatched, Preview-only workflow. It:
1. Resolves an open PR targeting canonical Integration and binds the run to that PR's exact head SHA.
2. Requires the protected GitHub Environment `heavix-preview-deploy` and at least one required reviewer.
3. Requires exact-head PR CI and its required jobs.
4. Performs read-only App/Store diagnostics when the PR includes migrations.
5. Builds and deploys only Worker `heavix-preview`.
6. Checks root and both DB health endpoints, then runs `.github/scripts/listing-wizard-native-fallback.mjs` as the listing-wizard acceptance journey.

**Remaining action:** dispatch this workflow for PR #340 on the current reviewed head, obtain the protected environment approval, and retain the successful run plus acceptance artifact. This workflow has not been dispatched or approved in this execution. Do not substitute Workerd/OpenNext no-DB tests for this evidence.

### P0 — Archive architecture: preserve fail-closed behavior; implement safe export proof

The authoritative decision in `docs/ops/PRISMA-POSTGRES-EXPORT-DECISION.md` rejects direct GitHub Actions `pg_dump` with Prisma full-access credentials. The hard-coded `PRISMA_READ_ONLY_CREDENTIALS_IMPLEMENTATION=false` gate in `.github/workflows/b2-archive.yml` is intentional and must not be bypassed.

**Engineering action:** implement the next approved step from that decision: a disposable-fixture proof against the repository's actual Prisma 6.11.1 client for an application-mediated logical export. Prove strict App/Store model and field allowlists; reject writes, raw/unsafe queries, unrestricted delegates, and caller-controlled identifiers; bound pagination and output size; define deterministic serialization and consistency semantics; encrypt fixture output; and test import/recovery into disposable PostgreSQL 17. This is an application-data export, not a full PostgreSQL backup. No Preview/Production database URL may be used for this proof.

**Operational action after proof:** only after independent review and a restore rehearsal may a new export architecture be proposed to replace the current hard gate. Do not flip the gate, create another full-access Prisma connection string, or dispatch the current direct-`pg_dump` archive workflow.

### P1 — Fresh legacy archive inventory

Run the legacy inventory against the current external `HEAVIXIR/z` repository and exact reviewed commit. Preserve the scanner version, source commit, archive count, entry count, redacted findings, and run URL. The prior 13/13 result is not fresh evidence.

### P1 — Independent final review and OPS-001 synchronization

After P0 evidence is attached, update this record with exact run IDs and artifact links, request an independent review of the exact resulting SHA, and obtain an APPROVED review. A COMMENTED review does not satisfy this gate. Keep PR #340 Draft until then.

## Scope and safety decisions

- No Production deployment or Production database access.
- No Main branch ref update, merge, force-push, or branch-protection bypass.
- No Preview migration, seed, or secret mutation.
- No direct archive dispatch with full-access Prisma credentials.
- No claim of canonical Preview acceptance until the exact-SHA workflow and browser acceptance artifact pass.
- A workflow's existence, static validation, or a previous run on another SHA is not proof of completion.

## Execution log

| UTC date | Action | Result |
|---|---|---|
| 2026-12-19 | Re-read PR #340 metadata, review history, and exact-head workflow evidence | PR open/Draft; latest review COMMENTED; no APPROVED review |
| 2026-12-19 | Inspected canonical Preview deploy workflow | Safe manual Preview-only path exists; requires protected environment reviewer; not dispatched in this execution |
| 2026-12-19 | Inspected B2 archive workflow and Prisma export decision | Direct pg_dump path intentionally hard-blocked; next approved task is Prisma 6.11.1 disposable-fixture application-export proof |
| 2026-12-19 | Inspected legacy inventory evidence | Existing 13/13 result is historical; fresh current-source scan remains required |

**Status:** OPEN — P0/P1 actions above remain unverified. This record is a work order and evidence ledger, not a release approval.

## Engineering execution update — 2026-12-19

- Reconciled the archive proof's Prisma version against the live manifest: prisma and @prisma/client are pinned to 6.19.3, not 6.11.1.
- Added scripts/backup/prisma-logical-export-proof.ts as a disposable-only proof. It fixes the App/Store model and field allowlists, exposes only findMany through read facades, rejects write/raw/unsafe delegate access, bounds keyset pagination and output size, uses one RepeatableRead snapshot per database, canonicalizes the payload, encrypts it with ephemeral AES-256-GCM, verifies SHA-256/GCM integrity, and restores into separate empty local PostgreSQL 17 targets.
- Extended the verify CI job to create and schema-initialize two dedicated restore databases and run the proof. The source and restore database URLs are hard-checked to local hosts and exact disposable database names by the proof script.
- Corrected the canonical Preview dispatch workflow's target contract: PR #340 is base main and head canonical Integration. The workflow now requires the PR base to equal current Main, PR head to equal current Integration and dispatch SHA, and Integration to be strictly ahead of Main with no Main-only commits. It still deploys only the heavix-preview Worker and remains gated by heavix-preview-deploy.
- The commit does not dispatch Preview, approve the protected environment, connect to Preview databases, alter secrets, run migrations/seeds, deploy a Worker, or modify Main.
- Status at documentation time: implementation committed; exact-head CI and runtime/type verification pending. No export or Preview gate is marked complete.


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