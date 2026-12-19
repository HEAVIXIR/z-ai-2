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
