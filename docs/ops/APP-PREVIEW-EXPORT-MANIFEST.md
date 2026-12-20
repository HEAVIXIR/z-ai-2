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

The companion contract test compares the manifest against `prisma/schema.prisma` and fails on missing/extra models, fields, primary keys, duplicate fields, or invalid exclusions.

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
6. Restore into an empty disposable PostgreSQL 17 target after applying the exact schema/migrations. Import in topological order; App `Brand.parentBrandId` and `Category.parentId` require a second pass for self-references. Verify all foreign keys, unique constraints, indexes, critical row counts, and application smoke checks.
7. The manifest and endpoint require independent review and a complete exact-object offline decrypt/restore rehearsal before the B2 hard gate can be reconsidered.

## Explicit non-claims

This is not a full PostgreSQL backup. It does not include DDL, extensions, roles, grants, triggers, all sequence state, or media object bytes. It is not yet a tested importer, a production feature, or an authorization to run against Preview or Production. The existing B2 archive workflow remains hard-blocked.

No database rows, Preview/Production database, B2 object, secret, deployment, migration, seed, or Production resource was accessed or changed while creating this manifest.
