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

---

## Addendum — Media Bank reference architecture adopted for HEAVIX (2026-12-21)

**Purpose and authority.** This addendum captures the reusable engineering practices supplied by the Media Bank development team. Media Bank is an external reference implementation, not HEAVIX source code. Its development branch and PR are not production evidence for HEAVIX. The reported model IDs, provider behavior, source files and translation details below are reference observations from the supplied expert report; verify current provider availability, account eligibility, licensing, model support and HEAVIX runtime compatibility before implementation. This addendum records implementation requirements, not a claim that these capabilities are already deployed.

### 1. Reference repository provenance — do not confuse with HEAVIX

- Reference repository: https://github.com/salbeheshti-lang/banke-rasane
- Reference development branch: `fix/decor-tavily-two-routes-metadata-2026-12-19`
- Reported reference commit: `19afbcb0591fd58e0fcd072c962a136d1642c0e4`
- Reported PR: #285; destination branch: `fix/bing-search-redirect-resolution-2026-12-19`
- The reference team explicitly states this branch is not equivalent to its final Main/Production version. Any future direct code review must pin the exact commit and inspect the branch, not infer production availability.
- The paths listed in the supplied report are reference paths only. Do not copy code or secrets from that repository without access, license/provenance review, compatibility review and tests.

### 2. HEAVIX AI provider architecture

Use Cloudflare Workers AI as the preferred low-friction model runtime where the exact model is available on the HEAVIX account and within the free quota. Route by task; do not invoke every model for every request.

| Role | Reference model / identifier | HEAVIX adoption rule |
|---|---|---|
| Primary general assistant and structured extraction | Qwen 3.8 27B — `@cf/qwen/qwen3.8-27b` (identifier exactly as supplied; verify current catalog before use) | Preferred primary candidate for product, machine, brand, model and attribute extraction, evidence assessment and structured proposals. |
| Complementary reasoning / independent validation | DeepSeek API | Add as Qwen's optional complementary provider for complex text reasoning, contradiction analysis and second-pass review. It is not a guaranteed-free API and must remain disabled unless usable no-cost granted credit/free entitlement is explicitly verified. |
| Text fallback candidate | Llama 3.3 70B — `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | Optional fallback for supported text tasks; invoke only for eligible failure classes and within quota. |
| Image understanding | Moondream 3.1 — `@cf/moondream/moondream3.1-9B-A2B` | Candidate visual evidence extraction with a task-specific question. Verify account availability and image input contract. |
| Secondary image/text candidate | Mistral Small 3.1 — `@cf/mistralai/mistral-small-3.1-24b-instruct` | Optional configured alternative, not a parallel default. |
| Translation candidate, not currently wired as fallback in the reference report | Cloudflare M2M100 — `@cf/meta/m2m100-1.2b` | Treat as a separately tested translation provider. Do not claim fallback is active until connected and covered by tests. |

**DeepSeek key and no-cost policy.**
1. Official platform/account: https://platform.deepseek.com/
2. Official API documentation: https://api-docs.deepseek.com/
3. Official first-call guide: https://api-docs.deepseek.com/
4. Official current model/pricing page: https://api-docs.deepseek.com/quick_start/pricing/
5. Official API authentication uses a Bearer API key; the key must be created in the provider platform's API-key area, copied once into a secure secret manager, and never committed, pasted into chat, emitted in logs, or exposed to the browser.
6. Creating an API key is not the same as receiving free API usage. The official pricing documentation bills token usage and describes deductions from topped-up or granted balance; therefore do not promise a free key, free quota, or unlimited free calls. Confirm an actual promotional/granted balance or a provider-confirmed no-cost entitlement before enabling. If none exists, keep DeepSeek configured-but-disabled and continue with eligible free Workers AI models. Never top up, purchase credits, or trigger paid use.
7. At implementation time, pin the model name and API contract from the then-current official docs; do not hardcode a model identifier from this document as permanently current. Add budget guardrails, per-task caps, timeout, 429/402/401 classification and a kill switch.

**Routing and failure policy.**
- Define task routes independently: general assistant; URL/product research; brand/model recognition; technical attribute extraction; image understanding; text-image consistency; translation; contradiction resolution; listing copy proposal.
- Distinguish invalid/ungrounded structured output, provider/network timeout, HTTP 429/rate limit, exhausted/insufficient balance (including provider-specific 402), missing binding/key, authentication failure, and shared account quota exhaustion.
- Retry only transient errors with bounded attempts/backoff. Do not cascade to another model on quota exhaustion or insufficient balance; fail closed and preserve source data.
- Use fallback models only for explicitly eligible failures, with per-route configuration and measured quality. Record the selected model and reason.
- Validate structured output against a strict schema; reject malformed output rather than silently accepting prose or invented fields.
- Never let AI grant roles, approve transactions, mutate financial state, or perform destructive actions autonomously.

### 3. Research/search orchestration and industrial source registry

Implement a dedicated HEAVIX research orchestrator, separate from the AI model router and from image search. Preserve distinct request types:
- General web research about a product, machine, company or technical subject.
- Specialized industrial text search for manufacturer specifications, manuals, parts, compatibility and service data.
- Image discovery for visual matching and candidate identification.
- Structured-source lookups (where permitted) such as manufacturer catalogues, standards bodies, public registries and reputable reference databases.
- Selected-page fetching and extraction to turn web pages into traceable evidence.

**Provider handling.**
- Tavily may be used for general research and advanced specialist text search only when an approved key/plan and remaining no-cost allowance are verified. Reference key names reported by Media Bank: `TAVILY_API_KEY`, `TAVILY_SEARCH_API_KEY`, `TAVILY_DECOR_API_KEY`; these are not HEAVIX secrets and must not be copied blindly.
- Bing/web search and specialist sources may support discovery and image search. Keep text search and image search as separate capabilities. An image result is not proof of a technical specification.
- Deduplicate canonicalized URLs, cache safe results with bounded TTL, fetch only selected pages, cap source count and extracted text size, enforce timeouts/rate limits, and classify provider errors and quota exhaustion.
- Preserve the original URL, canonical URL, publisher, page title, retrieval timestamp, publication/effective date if known, content hash, extraction method and source type.
- Search suggestions must remain linked to the source evidence used by the model. Never present an AI summary as a primary source.

**Industrial Source Registry (ISR).** Build a maintainable registry alongside the general web-search provider, not a fixed hard-coded list that claims to cover the entire internet. It must support discovery and direct routing to:
1. Official manufacturer websites and product catalogues.
2. Manufacturer technical specification pages, brochures, data sheets and manuals.
3. Official spare-parts catalogues, part-number references and compatibility documents.
4. Authorized dealers, distributors and service networks.
5. Standards/certification and public technical registries where relevant.
6. Specialist industrial and heavy-equipment marketplaces/directories.
7. Used-equipment listings and price/availability sources, explicitly classified as market evidence rather than manufacturer-confirmed specifications.
8. Industry publications, repair/service references and specialist knowledge sources.

Seed examples for source discovery and registry validation (not an exhaustive or automatically trusted allowlist):
- Caterpillar: https://www.cat.com/ and https://parts.cat.com/
- Komatsu: https://www.komatsu.com/
- Volvo Construction Equipment: https://www.volvoce.com/
- Liebherr: https://www.liebherr.com/
- Machinery Trader: https://www.machinerytrader.com/
- Machineryline: https://machineryline.com/
- Mascus: https://www.mascus.com/
- MachineLinker: https://www.machinelinker.com/

Extend discovery across brands and categories such as JCB, Hitachi, Develon, Hyundai, Bobcat, John Deere, CASE, Kubota, Manitou, XCMG and SANY, subject to source verification. A brand's official domain, official parts portal, dealer locator and model catalogue should be recorded separately when they are distinct.

Each registry record should include: stable source ID; source name/domain; source type; official/authorized/market/community classification; associated brand(s), machine categories and model ranges; supported countries/languages; allowed retrieval method and terms/robots constraints; trust tier; freshness policy; rate/concurrency limits; URL patterns; last verification timestamp; enabled/disabled state; and notes on coverage. Never bypass authentication, paywalls, robots restrictions, access controls or provider terms.

**Brand/model-directed search.** Resolve user query to canonical brand and model aliases before search. Then prioritize matching official manufacturer sources and relevant official parts/manual portals, followed by authorized dealers and specialist references, and finally market listings. Do not assume every brand has the same source layout. Query expansion should include canonical brand, aliases, model designation, variant, serial/product family when supplied, part number, machine category, country/market and relevant technical attribute names. Search results must preserve which query and source produced each fact.

### 4. Evidence, product dossier and conflict handling

Build an evidence-first product/machine dossier. Required capabilities:
- Extract product/machine information from a supplied URL and from multiple independent URLs.
- Resolve brand, model, series, variant and part number using canonical entities and alias tables.
- Extract technical attributes with value, unit, normalized value, source URL, exact evidence snippet/locator, retrieval time and confidence.
- Detect duplicate pages/listings and near-duplicate products without merging distinct variants or serial-number ranges.
- Compare image-derived observations against text-derived claims. Keep visual observations separate from manufacturer specifications.
- Detect contradictory values across sources and retain each claim with provenance; do not silently choose or average conflicting values.
- Distinguish manufacturer-confirmed, authorized-dealer, independent-reference, marketplace-claimed, AI-inferred and unverified facts.
- Mark unsupported attributes as unknown/unverified; the model must never fill a technical specification from plausibility or model memory.
- Allow authorized marketplace administrators to review, correct, approve or reject proposed facts. Keep reviewer identity, timestamp, prior value, new value and reason in the audit trail.
- Preserve original text and source alongside translated text. Translation must not alter brand names, model identifiers, part numbers, serial numbers, URLs, standards, dimensions or units.

Suggested evidence states: `VERIFIED_PRIMARY`, `VERIFIED_CROSS_SOURCE`, `DEALER_REPORTED`, `MARKETPLACE_REPORTED`, `AI_PROPOSED`, `CONFLICTED`, `UNVERIFIED`, `REJECTED`. Confidence is not a substitute for provenance or human approval.

### 5. Persian translation pipeline

The Media Bank report describes Google Translate GTX as its active Persian translation path in the inspected reference branch:
- Primary endpoint: `https://translate.googleapis.com/translate_a/single`
- Alternate endpoint: `https://translate.google.com/translate_a/single`
- Parameters reported: `client=gtx`, target language `tl=fa`.
- The described path does not use a Google Cloud Translation API key, Tavily key or DeepSeek key.
- Text is segmented at paragraph/sentence boundaries; the reference report describes chunks of approximately 850 characters for its Google path.
- Validate that output actually contains Persian when Persian is requested. If invalid or provider fails, preserve the original text and mark translation unavailable; do not replace it with empty or fabricated text.
- Apply Persian typography normalization, half-space (ZWNJ) and domain glossary corrections.
- Preserve names, brands, models, URLs, IDs, part numbers, serials, standards, units and other identity-bearing tokens from translation.
- Enforce rate limits, bounded concurrency, request timeouts, caching where permitted and provider error classification.

The reference report also names `@cf/meta/m2m100-1.2b` as a translation function present in its code but explicitly says it is not connected as fallback in the inspected central Persian API. HEAVIX must treat it as an unconnected candidate until an actual provider adapter, route integration, tests and runtime evidence exist. Any Google GTX use must be reviewed against current service terms, availability, reliability and rate behavior; the reference behavior is not a service-level guarantee.

### 6. Usage accounting, privacy and budgets

Track usage separately for:
1. AI inference (provider, model, input/output token or image usage where available).
2. Search and page-fetch credits/requests by provider.
3. Translation requests, characters/chunks and provider.
4. Image discovery/vision usage where billed or quota-limited.

For each operation record only necessary non-secret metadata: request/correlation ID, user/tenant ID subject to privacy policy, task type, provider, model, start/end time, status/error class, usage units, estimated/confirmed cost, cache hit, source IDs and result quality signals. Never log API keys, bearer tokens, raw secrets, private prompts containing unnecessary personal data or full sensitive payloads. Internal usage totals must not be represented as the provider's complete account-level usage.

Apply per-user/tenant and global budgets, concurrency limits, circuit breakers, quota-aware fallback suppression, retention controls and admin-visible usage reporting. No paid provider is enabled by default under HEAVIX's no-paid-services constraint.

### 7. Implementation map and test expectations

The following are reference Media Bank file paths, not HEAVIX paths:
- `src/app/api/central/v1/smart-assistant/route.ts`
- `src/app/api/central/v1/program-analysis/route.ts`
- `src/lib/research-provider-orchestrator.ts`
- `src/lib/translation-pipeline.ts`
- `src/lib/translation-fallback.ts`
- `src/app/api/central/v1/translate/route.ts`
- `src/lib/ai-provider-secrets.ts`
- `scripts/test-translation-provider.mjs`
- `scripts/test-translation-pipeline.mjs`
- `scripts/test-google-translate-live.mjs`

HEAVIX implementation must first locate and reuse its existing AI Gateway, model registry, search, taxonomy, brand/model, media, Knowledge Base and audit contracts. Do not create duplicate parallel subsystems. Add tests for:
- Provider routing by task and configured model; no unintended parallel fan-out.
- Valid/invalid structured output and schema enforcement.
- Timeout, network error, 401, 402/insufficient balance, 429, missing binding and shared quota exhaustion.
- Fallback only for approved failure classes; no fallback on exhausted quota or paid use.
- URL canonicalization, duplicate removal, cache TTL, fetch count/text bounds, timeouts and source provenance.
- Industrial source registry matching by brand/model/category/country and official-vs-market evidence ranking.
- Image evidence never being promoted to verified technical specifications without independent support.
- Contradiction retention, confidence labels, admin review and audit.
- Persian output validation, chunk boundaries, half-space/glossary correction, protected token preservation, rate limits and original-text fallback.
- Secret redaction and budget accounting.

### 8. Delivery sequence and governance

These capabilities are **deferred implementation work**, not a reason to interrupt the two currently prioritized operations:
1. Finish the dedicated App Preview encrypted backup to Backblaze B2, including exact-run ciphertext/manifest/provenance read-back.
2. Independently restore that exact real backup offline into disposable PostgreSQL 17, verify schema/data/constraints/indexes/sequences/migration ledger, and produce the signed restore attestation.
3. Only after both operations are complete, plan and implement the AI/research/translation workstreams in small reviewed changes, reusing current HEAVIX contracts.

No R2 activation, paid API subscription, paid credit top-up, Worker deployment, secret mutation, database migration/seed, production operation or backup dispatch is authorized by this architecture addendum. Keep `HEAVIX_BACKUP_EXECUTION_ENABLED=false` and all export flags disabled until the separate backup gates, configuration review and explicit operation approval pass.

**Status of this addendum:** requirements captured for future implementation; no AI provider was connected, no DeepSeek key was created, no search source was crawled, no translation service was called, and no live application behavior is claimed as changed.


## 2026-12-21 — PR #755 and Preview workflow reconciliation evidence

- Independently re-fetched PR #755 and confirmed it is merged into the canonical Integration branch only. Merge commit: `23080e32dd6b4959984896e0f97563f00491d2c7`; the commit records the owner-scoped Integration-only authorization and the preceding independent review. No Main/Production merge, Worker deployment, secret mutation, database write, or backup dispatch is implied.
- Confirmed the Integration roll-up PR #340 remains open/draft against `main`, and its current head `debbaea5a71884158d2f249be840d17423c9083c` descends from the #755 merge commit. Main remains at `c5d66b5ddfde493c556224448f63ece2028692f1`. Keep #340 as the Integration-to-Main review vehicle; do not merge it as part of this operation.
- Workflow run [50690709843](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50690709843) completed successfully. Its Chromium SALE listing lifecycle acceptance passed, including disposable loopback PostgreSQL, isolated B2 test credentials and the fixed `heavix-dev-assets/heavix-media/` scope. It is not a production deployment or a database backup.
- Workflow run [50690709602](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50690709602) completed with failure at the read-only App/Store Prisma schema comparison. Both Preview identities/TLS and the migration-ledger inspection ran; Store Prisma diff reported no difference. App Prisma diff reported missing `AuctionInvite` table/index/FK structures. Physical reconciliation also recorded absent `HomepageLayoutSettings` and absent `SellIn7DaysApplication.mediaAssetIds`. No database writes or migrations occurred.
- Backup/restore compatibility review: `.github/workflows/app-preview-backup.yml` exports App Preview logical data to age-encrypted B2 objects and verifies ciphertext/manifest/provenance read-back, but does not create the `restore-attestation.json` and `.minisig` artifacts required by `.github/workflows/app-preview-migration-gate-v2.yml`. Do not treat those workflows as an end-to-end backup-plus-restore pair until this contract is repaired and tested.
- The existing `.github/workflows/prisma-preview-backup-to-b2.yml` is the only inspected current candidate that pairs App + Store Preview backups with B2 read-back and restore smoke into disposable PostgreSQL 17. Its optional RBAC seed, brand seed and model-name migration inputs default to `SKIP`. It documents that the Preview connection credentials are full-access even though the dump sessions set read-only transaction defaults; this is session-level read-only, not database-role least privilege. Use only after the protected `preview-backup` environment and exact Preview/B2 configuration are reviewed; never point it at Production.
- The older `.github/workflows/b2-archive.yml` deliberately fails closed while only full-access Prisma Postgres credentials are available and requires dedicated least-privilege backup roles/readiness gates. Preserve that fail-closed boundary; do not weaken it to force a green result.
- Execution status: PR #755 synchronization is complete and verified. Paired Preview backup/restore has **not** been dispatched or completed. No B2 object creation, database mutation, migration, seed, Worker deployment, or Production operation occurred in this continuation. The available GitHub connector exposes read/write repository and PR operations but no workflow-dispatch action; do not simulate a dispatch by editing trigger files or by rerunning unrelated workflows.
