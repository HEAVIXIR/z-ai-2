# HEAVIX Preview Operations Report — 2026-12-21

## Scope and safety boundary

This report records two completed Preview-only operations in `HEAVIXIR/z-ai-2` on the canonical Integration branch `integration/preview-readiness-workerd-2026-11-15`.

- No Production database, Production deployment, DNS, or `main` branch operation was performed.
- The paired-backup run explicitly skipped RBAC seed, global brand seed, and App Preview model-name migrations.
- Backblaze B2 remains the required object-storage provider. No R2 migration or payment-provider change was made.
- The browser E2E used disposable local PostgreSQL 17 and isolated test fixtures, not a Production database.

## Operation 1 — SALE listing browser acceptance

- Workflow run: [50690709843](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50690709843)
- Job: `sale-listing-browser-e2e` (job ID `156417108610`)
- Result: **SUCCESS**
- Runtime observed in job log: approximately 1m57s.
- Environment: disposable loopback-only PostgreSQL 17 database `heavix_sale_browser_test`; pinned Playwright Chromium.
- Verified journey: real Chromium SALE wizard steps 1–8, location cascade, price, image upload, review, and one-off promotion choice.
- Persistence assertions: SALE listing saved as PENDING with seller/category/price; ListingImage references B2 asset; B2 sidecar is ATTACHED to Listing; pending listing excluded from anonymous public feed; idempotent replay returns same listing ID without duplicate; moderation approval persists PUBLISHED and `publishedAt`.
- Test listing ID: `cmxwglaq100023q2c5345500b`; slug: `heavix-isolated-sale-browser-acceptance-3224066c`.
- No workflow artifact was published for this run.

## Operation 2 — paired encrypted Preview database backup and restore proof

- Workflow run: [50782909682](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50782909682)
- Job: `paired-backup` (job ID `156713587443`)
- Result: **SUCCESS**
- Runtime: 1m46s.
- Commit: `2cdcc026729ed1d0f9…` (short reference; see run metadata for full SHA).
- Age v1.4.0 installed and Post-Quantum encryption/decryption self-test passed.
- Protected values passed presence/format checks; recipient and identity were Post-Quantum; derived recipient matched the configured recipient.
- Both Preview DB identities, TLS, and read-only session-mode checks passed.
- Main and Store dumps and encrypted manifest were produced; plaintext dump files were removed before upload.
- Encrypted objects uploaded to Backblaze B2; remote read-back and encrypted-object checksum verification passed.
- Both dumps were decrypted; plaintext checksums passed; both PostgreSQL 17 restore rehearsals completed.
- Restore smoke counts: Main = 130 tables; Store = 36 tables.
- Backup evidence artifact: `heavix-preview-paired-backup-evidence`, 481 bytes, artifact ID `17428384578`, expires `2026-12-24T10:44:34Z`. [Artifact download](https://api.github.com/repos/HEAVIXIR/z-ai-2/actions/artifacts/17428384578/zip)
- Workflow steps for RBAC seed, global brand seed, and App Preview model-name migrations were all **SKIPPED**.

## Explicit limitations and follow-up risks

1. The Prisma database credentials remain full-access by provider design. The workflow validated read-only session defaults and fixed `pg_dump` usage, but this is **not** database-role least privilege. Keep the backup path under security review; design a provider-supported least-privilege export identity or a separately approved controlled export architecture before treating this as the final hardened operating model.
2. GitHub emitted a non-blocking Node.js 20 deprecation warning for pinned third-party actions. Upgrade action versions only in a separately reviewed Integration change and rerun exact-head CI.
3. The evidence artifact expires on 2026-12-24. Download and preserve it in the approved evidence archive before expiry; do not store private keys or credentials with it.
4. Earlier read-only schema comparison run [50690709602](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50690709602) reported App Preview schema drift (including missing `AuctionInvite` structures, `HomepageLayoutSettings`, and `SellIn7DaysApplication.mediaAssetIds`); Store comparison was clean. This remains a separate schema-readiness gate. Do not apply migrations/seeds merely to clear the report.
5. The Integration roll-up PR [#340](https://github.com/HEAVIXIR/z-ai-2/pull/340) remains Draft and must not be merged until all release gates, exact-head CI, schema readiness, Preview runtime proof, and independent review are complete.

## Recommended next sequence

1. Preserve the backup evidence artifact before its expiry and verify the archived copy's SHA-256.
2. Create/maintain a dedicated security follow-up for least-privilege backup credentials and the Node.js action-runtime warning.
3. Re-run the read-only App/Store schema comparison on the current Integration head; reconcile every missing App Preview schema marker without applying changes.
4. Review the current Preview Worker deployment and runtime health separately from the CI browser acceptance; the E2E run does not prove a live Worker deployment.
5. Complete exact-head CI and independent review for the current Integration head; keep PR #340 Draft.
6. Only after owner approval and documented preconditions, plan any Preview-only migration/seed operation as a separate gated change with a fresh paired backup. No Production or Main action is implied.

## Audit conclusion

Both requested execution gates passed: the SALE browser acceptance and the paired encrypted Preview backup/restore rehearsal. The backup evidence is independently retrievable from GitHub Actions. This report does not certify Production readiness, database least-privilege, or completion of the outstanding Preview schema/release gates.
