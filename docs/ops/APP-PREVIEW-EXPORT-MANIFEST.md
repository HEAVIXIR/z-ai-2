# App Preview logical-export manifest policy

**Status:** Proposed static allowlist — not connected to a live export endpoint.  
**Date:** 2026-12-20  
**Schema:** App only; Store remains a separate future manifest.  
**Format:** `heavix-app-preview-logical/v1`

## Scope

`src/lib/backup/app-preview-export-manifest.ts` defines a static allowlist generated from the App Prisma schema:

- **123 included models**
- **9 whole-model exclusions**
- **5 field exclusions**
- Every included model uses the `id` primary key.
- The manifest contains scalar/enum fields only. Relations are represented through their foreign-key scalar fields; relation objects are never accepted from callers.

The companion contract test compares the manifest against `prisma/schema.prisma` and fails on missing/extra models, fields, primary keys, duplicate fields, invalid exclusions, field-type metadata drift, import-order dependency violations, or self-reference drift. Each field records its Prisma scalar/enum type, list/required flags, and `@updatedAt` status; the manifest also fixes a deterministic FK-safe import order and the optional self-reference fields.

## Whole-model exclusions

| Model | Reason |
|---|---|
| `Session` | Ephemeral user sessions must not be resurrected. |
| `AdminSession` | Legacy/admin session state must not be restored. |
| `VerificationCode` | One-time verification codes are ephemeral authentication material. |
| `Setting` | Arbitrary key/value content is unclassified and may contain secrets; requires a separate key-by-key allowlist. |
| `AIGatewayLog` | Prompt/output/error telemetry can contain user data or secrets and is not required for application recovery. |
| `SellIn7DaysUploadGrant` | Temporary bearer upload grants are regenerated after restore. |
| `CompanyInvitation` | Pending invitation/token state is ephemeral; invitations can be reissued. |
| `ComparisonSession` | Temporary shared-comparison state may contain bearer share tokens. |
| `ComparisonItem` | Depends on the excluded temporary comparison-session state. |

## Field exclusions

| Model | Field | Reason |
|---|---|---|
| `SiteSettings` | `manualPaymentCardNumber` | Payment card data is not part of the application recovery export. |
| `SiteSettings` | `manualPaymentCardholder` | Payment cardholder data is not part of the application recovery export. |
| `SiteSettings` | `zarinpalMerchantIdEncrypted` | Payment-gateway credential is restored through controlled configuration, not a database export. |
| `Payment` | `manualCardNumberSnapshot` | Historical card-number snapshot is excluded. |
| `Payment` | `manualCardholderSnapshot` | Historical cardholder snapshot is excluded. |

Store-specific payment fields such as `payerCard` and `gatewayUrl` are not part of this App-only manifest. They must be separately classified before any Store export is proposed.

## Restricted fields intentionally included

- `User.passwordHash` is retained to preserve account continuity during recovery. It is credential-derived data and must be treated as highly restricted.
- PII (email, phone, address, location, national identifiers) and free-text/content fields are included where they are part of recoverable application state. They must never be logged or emitted as test output.
- Payment transaction references and non-secret payment metadata remain included where present; card numbers, cardholder data, and gateway credential material are excluded.

The future export transport must authenticate the exact canonical Integration workflow, use a short-lived GitHub OIDC identity rather than a reusable bearer secret, stream the response directly into Age PQ encryption, and never write plaintext export files or row data to GitHub logs. The offline private identity must remain outside GitHub and Cloudflare.

## Mandatory implementation gates

1. The manifest is static and schema-drift-tested; callers may not supply model names, field names, filters, SQL, or identifiers.
2. The endpoint must expose only bounded read operations and fixed manifest selections. It must not expose raw/unsafe Prisma methods, transactions, model delegates, or write operations.
3. App Preview identity must be checked using the established immutable database identity guard before the first exported row.
4. Use a single App database RepeatableRead snapshot with deterministic ID keyset pagination. The stream must fail closed on size/time limits, schema mismatch, identity mismatch, truncation, or serialization errors.
5. The runner must pipe plaintext response bytes directly into pinned Age v1.4.0 PQ encryption; only ciphertext and non-sensitive manifest/checksums may be uploaded to B2.
6. Restore into an empty disposable PostgreSQL 17 target after applying the exact schema/migrations. Import in the static topological order; App `Brand.parentBrandId` and `Category.parentId` are restored in a second pass, together with the exact source values for all Prisma `@updatedAt` fields. Verify all foreign keys, unique constraints, indexes, critical row counts, and application smoke checks.
7. The manifest and endpoint require independent review and a complete exact-object offline decrypt/restore rehearsal before the B2 hard gate can be reconsidered.

## Disposable CI proof status

The CI-only proof script `scripts/backup/app-preview-export-manifest-proof.ts` completed successfully in [run #50639474823](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50639474823), head `a0d71c529180a818ab61144de7e3e3e615447c7a`. It traversed all 123 manifest models, exported through a findMany-only source facade under RepeatableRead/keyset pagination, encrypted/decrypted in memory with AES-256-GCM, restored into a local disposable PostgreSQL 17 target, and compared the serialized rows: 8 synthetic rows across 6 populated models, with all 123 models traversed. The fixtures exercised DateTime, BigInt, password-hash retention, payment-field exclusions, Brand/Category self-references, and exact `@updatedAt` restoration. Contract/unit, E2E, migration-proof, build, and browser-smoke steps also passed in that CI run.

This is a disposable CI proof only. It does not use Age PQ, upload to B2, access Preview/Production data, or prove an independent offline restore using the owner's private identity.

## Explicit non-claims

This is not a full PostgreSQL backup. It does not include DDL, extensions, roles, grants, triggers, all sequence state, or media object bytes. It is not yet a production importer or feature; the only importer exercised is the disposable CI proof script. It is not an authorization to run against Preview or Production. The existing B2 archive workflow remains hard-blocked.

Only disposable local CI fixture rows were created, cleaned, exported, encrypted in memory, and restored into a disposable PostgreSQL 17 target. No live Preview/Production rows or databases, B2 objects, secrets, migrations, seeds, Worker deployments, or Production resources were accessed or changed.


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