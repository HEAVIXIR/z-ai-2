# HEAVIX — Preview DB Reconciliation Execution Checkpoint

- Date: 2026-12-20
- Governing charter: `docs/engineering/HEAVIX-OPS-001-execution-charter.md` §29.25
- Repository: `HEAVIXIR/z-ai-2`
- Canonical branch: `integration/preview-readiness-workerd-2026-11-15`
- PR: [#340](https://github.com/HEAVIXIR/z-ai-2/pull/340)
- Source head at checkpoint start: `2ce6f7b7339794cda7435dbe783451bd20a1f47d`
- Base Main SHA observed on PR #340: `c5d66b5ddfde493c556224448f63ece2028692f1`

## 1. Executive decision

Continue the controlled Preview reconciliation path. Preserve the canonical Integration branch and PR #340 as the sole integration/release vehicle. Do not bypass OPS-001 gates to force the six unrecorded App migrations into the live Preview database.

This checkpoint records the work completed and fixes the next sequence. It does not authorize Production changes, Main updates, merges, deployment, secret changes, or live database writes.

## 2. Verified repository and CI state

At the time of this checkpoint, PR #340 was OPEN, DRAFT, and NOT MERGED; GitHub reported it mergeable. Its head was `2ce6f7b7339794cda7435dbe783451bd20a1f47d`, based on Main `c5d66b5ddfde493c556224448f63ece2028692f1`.

Exact-head PR workflow runs:
- CI run [50543431865](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50543431865): completed SUCCESS.
- OpenNext run [50543431795](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50543431795): completed SUCCESS.
- B2 Archive run [50543431875](https://github.com/HEAVIXIR/z-ai-2/actions/runs/50543431875): static workflow/YAML/Bash validation succeeded; protected operational jobs were skipped. This is not a real B2 backup, read-back, or restore proof.

These results apply only to the exact source SHA above. Any new documentation commit creates a new head and requires its own exact-head checks.

## 3. App and Store Preview database evidence

The connected Prisma workspace was used to inspect the existing `heavix-app-preview` source database. The source database was not changed.

App Preview migration ledger:
- 16 successful migration records.
- 0 unfinished records.
- 0 rolled-back records.
- 16/16 applied migration checksums matched the SQL files at the inspected Integration source SHA.
- Six repository migrations remain unrecorded in the App ledger:
  1. `20261207130000_sell7_dynamic_attributes_listing_link`
  2. `20261208190000_monthly_listing_quotas_and_featured_expiry`
  3. `20261210120000_add_listing_quota_runtime_schema`
  4. `20261210193000_sell7_b2_upload_grants`
  5. `20261212120000_add_homepage_layout_settings`
  6. `20261212130000_add_private_auction_invitations`

Store Preview ledger remains 3/3 successful migrations, with no discrepancy reported in the preceding read-only reconciliation.

The App Preview schema comparison found these missing structures relative to the repository schema:
- Tables: `SellIn7DaysUploadGrant`, `HomepageLayoutSettings`, `AuctionInvite`.
- Auction fields: `visibility`, `sealedBids`, `sellerDecision`, `sellerDecisionAt`, `sellerDecisionById`.
- `SellIn7DaysApplication.mediaAssetIds`.
- Additional index/foreign-key/default differences were part of the recorded schema drift and still require explicit reconciliation.

## 4. Isolated migration SQL validation

A temporary Prisma task database was created as a schema-only clone of App Preview, with no application rows copied. Four SQL migration files were executed against that disposable database:
- `20261210120000_add_listing_quota_runtime_schema`
- `20261210193000_sell7_b2_upload_grants`
- `20261212120000_add_homepage_layout_settings`
- `20261212130000_add_private_auction_invitations`

All four executions returned success. Introspection confirmed the three new tables and the tested Auction columns existed on the task database after execution.

The temporary task database was deleted after validation. The source `heavix-app-preview` database was re-introspected: the tested missing tables/columns remained absent, and its migration ledger remained unchanged at 16 successful records.

Important limits:
- This proves SQL execution against a schema-only disposable clone, not a successful live Preview migration.
- It is not a full data-preservation, backup, restore, or production-readiness proof.
- The two earlier pending migrations dated 2026-12-07 and 2026-12-08 were not rerun because their structural effects were already present in the source database and rerunning them may be unsafe.
- Structural equivalence alone is not sufficient evidence to mark a migration as applied with `prisma migrate resolve`.
- No migration history was edited.

## 5. Recovery and safety posture

At the preceding Prisma inspection, no separately listed manual backup was available. A 12-hour PITR window was reported, with zero days of backup retention. PITR availability is not equivalent to a verified encrypted B2 backup and restore.

Therefore, before any live Preview schema change:
1. Establish and independently verify the required App-only encrypted B2 backup, checksum/read-back, and restore evidence.
2. Use a reviewed, allowlisted, one-migration-at-a-time apply path with exact source SHA and exact pre/post ledger/schema assertions.
3. Obtain the required independent review and the separate owner authorization for the specific migration operation.
4. Apply only to the protected Preview environment; verify post-state and application behavior before considering the next migration.

No direct DDL/DML, migration, seed, `migrate resolve`, `migrate deploy`, `db push`, backup, restore, deployment, secret mutation, DNS change, Main update, or merge was performed in this checkpoint.

## 6. Current blockers and execution order

Blocking items:
- The migration gate must be reconciled to the verified 16-App / 3-Store ledger and must remain fail-closed for all unapproved migrations.
- Live Preview deployment and critical browser/user-journey acceptance have not been proven on the final head.
- A real encrypted B2 backup/read-back/restore proof is still missing.
- An independent APPROVED review on the final exact PR head is still missing.
- PR #340 remains DRAFT and must not be merged.

Next execution sequence:
1. Preserve this checkpoint and post the same evidence summary to PR #340.
2. Reconcile the migration gate and contract tests on the canonical Integration branch, subject to the repository's actual GitHub App permissions; do not weaken the gate or expand the migration allowlist.
3. Run and inspect CI and OpenNext on the resulting exact head.
4. Obtain an authorized fresh Preview deployment for that exact SHA and perform the critical-path browser acceptance.
5. Establish the independently reviewed B2 backup/restore proof.
6. Request independent review of the final SHA; only then evaluate exiting Draft and the separate Main/release authorization gates.

## 7. Evidence classification

| Item | Status | Meaning |
|---|---|---|
| App migration ledger and checksums | VERIFIED READ-ONLY | 16 successful; 16/16 checksums matched |
| Store migration ledger | VERIFIED READ-ONLY | 3/3 successful |
| Four SQL files on disposable schema clone | PASS — ISOLATED TEST ONLY | Not a live migration |
| Source Preview unchanged after test | VERIFIED READ-ONLY | No source DB writes |
| Temporary task DB | DELETED | Disposable validation resource removed |
| CI / OpenNext on source head | PASS | Exact SHA only |
| B2 Archive workflow | STATIC VALIDATION ONLY | Protected archive/restore jobs skipped |
| Live Preview deployment/browser acceptance | NOT PROVEN | Must not be reported as pass |
| Independent approval on final head | NOT PRESENT | Required before release |
| Production/Main/merge | NOT AUTHORIZED | No action taken |

---
This checkpoint is supplemental execution evidence under OPS-001 §29.25. In any conflict, the governing charter and its safety gates take precedence.


## 8. Migration gate audit — current workflow inventory

The three existing Preview migration workflows were inspected at the documentation checkpoint head.

### 8.1 Paired App + Store workflow

`.github/workflows/app-preview-product-model-attributes-migration.yml` contains an intentional stop immediately after checkout. Its old seven-App / three-Store allowlist is not the current 16-App / 3-Store baseline. It correctly refuses to reach backup, credentials, or database access. It must remain fail-closed until separately reviewed and re-baselined.

### 8.2 Historical two-migration workflow

`.github/workflows/app-preview-single-migration.yml` also stops immediately after checkout. Its original 2026-12-07/08 scope is stale, and its historical implementation includes `migrate resolve --applied` followed by an unquarantined `prisma migrate deploy`. It must not be re-enabled or pointed at the six pending migrations.

### 8.3 Existing sequential single-migration workflow is NOT valid for the current Preview ledger

`.github/workflows/app-preview-sequential-single-migration.yml` was inspected in full. It is not a usable apply path for the present database:
- It recognizes only six older targets through `20261120150000_buy_request_images`; none of the six unrecorded December migrations is supported.
- It pins historical source SHAs and expects migration histories of 6–12 records, while the verified live App Preview ledger has 16 records.
- It checks historical migration-folder counts of 7–12, while the current repository contains 22 App migration directories.
- It has no reconciliation mode for migrations whose SQL effects already exist but whose ledger rows are absent.
- Its backup is an encrypted GitHub Actions artifact with one-day retention, not the required encrypted App-only Backblaze B2 backup/read-back/restore evidence.

Therefore it must NOT be dispatched for the current Preview database, even if a request JSON is crafted. The only safe status for all three existing workflows is fail-closed.

## 9. Per-migration disposition and pinned SQL identities

The six unrecorded migrations were fetched from the canonical Integration source. The following Git blob SHAs identify the exact SQL files inspected; they are source identities, not proof of execution:

| Migration | Git blob SHA | Current disposition |
|---|---|---|
| `20261207130000_sell7_dynamic_attributes_listing_link` | `2ddfe95e3d67a488e1ae827250ec02e814b97f33` | Expected columns, index and FK are already present in Preview; SQL is additive but not idempotent. Do not rerun. Candidate for a separately reviewed ledger-reconciliation operation only after exact postcondition and data checks. |
| `20261208190000_monthly_listing_quotas_and_featured_expiry` | `4446c060e69a868b27e421217397eda8fe883f8b` | Expected columns, table, indexes and quota values are already present. SQL includes non-idempotent DDL and UPDATEs to SubscriptionPlan. Do not rerun. Candidate for a separately reviewed ledger-reconciliation operation only after exact schema and all plan-value checks. |
| `20261210120000_add_listing_quota_runtime_schema` | `14134d1aaca9446b676b1016e56caf592123700d` | SQL is explicitly idempotent and includes data reconciliation for featuredSource and ListingQuotaUsage. It passed the disposable schema-clone execution. Its live data postconditions must still be checked in the dedicated gate before a one-migration apply/reconcile decision. |
| `20261210193000_sell7_b2_upload_grants` | `c5f1202c15f14be90bad0b5b2308797dc847c125` | Additive schema; passed disposable schema-clone execution. Live target table/column are absent. One-migration apply candidate after backup, restore rehearsal, review and authorization. |
| `20261212120000_add_homepage_layout_settings` | `5a86f3cc45faf5b6a5906e1e93fd48a405cfaed9` | Creates singleton settings table and inserts its `main` row. Passed disposable schema-clone execution. Live table is absent. One-migration apply candidate after backup, restore rehearsal, review and authorization. |
| `20261212130000_add_private_auction_invitations` | `46af319e52ff89bcda9b13cd1922adff9e02a0e2` | Adds Auction fields/indexes and AuctionInvite with FKs. Passed disposable schema-clone execution. Live table/fields are absent. One-migration apply candidate after backup, restore rehearsal, review and authorization. |

The first two SQL files were not executed against the source or the task clone because their expected effects were already present in the source Preview. The third and final three SQL files were tested only on the disposable schema clone. No SQL file was edited.

## 10. Required replacement gate design

A replacement gate must be designed as two explicit operation types, with one migration/ledger action per protected run:

1. **RECONCILE_ALREADY_PRESENT** — for the 2026-12-07 and 2026-12-08 migrations (and potentially 2026-12-10 only if its complete data postconditions are independently proven). It must verify the exact SQL blob/checksum, every column/type/default, index, FK, constraint, and migration-specific data postcondition before recording only that migration as applied. It must not execute the non-idempotent historical SQL.
2. **APPLY_ONE_PENDING** — for each genuinely absent migration. It must verify the exact current source SHA, exact 16-record pre-history, zero unfinished/rolled-back records, one target SQL checksum, and quarantine every other unrecorded migration from Prisma's visible migration directory. It must create and independently restore-test a fresh encrypted App-only B2 backup before a separate protected approval, then apply exactly one migration and assert the exact 17-record post-history and all target schema/data postconditions.

Mandatory controls for both operation types:
- exact App Preview database OID and PostgreSQL system identifier; TLS `verify-full`;
- App Preview only; no Store or Production credentials in the job;
- current Integration source SHA, never a historical source checkout with a stale migration history;
- exact migration SQL checksum pin and exact before/after `_prisma_migrations` membership;
- independent encrypted B2 object read-back/checksum and restore into disposable PostgreSQL before live mutation;
- a separate `preview-backup` environment approval and explicit owner authorization for the single named migration action;
- fail closed on any schema/data mismatch; no automatic `db push`, no blanket `migrate deploy`, no multi-migration apply;
- after each operation, re-introspect the source, verify application behavior, then stop and report before requesting the next operation.

The exact current 16-record ledger and all six pending names are already recorded in §29.25 of OPS-001. This design does not grant authorization to run `migrate resolve`, `migrate deploy`, DDL/DML, or any database write.

## 11. Implementation permission blocker

The documentation checkpoint was successfully committed using the GitHub connection's repository Contents permission. The previously observed GitHub App response for workflow-path writes was HTTP 403: the integration lacks the GitHub `workflows: write` permission. This execution did not retry or bypass that restriction.

Consequently, the replacement workflow cannot be safely committed through the current connection until `Workflows: write` is granted to the GitHub App. The existing workflows remain unchanged and fail-closed. No workaround through a differently named workflow, direct database SQL, or manual migration command is permitted.


## 12. Execution-plan reaffirmation and exact-head status — 2026-12-20

The owner reaffirmed the following ordered execution plan. This section makes the order operational; it does not waive any approval gate or authorize a database write:

1. Complete and stabilize the replacement one-migration Migration Gate.
2. Execute security and migration contract tests, including negative/fail-closed cases.
3. Run CI and OpenNext against the resulting exact final SHA.
4. Produce a fresh encrypted Backblaze B2 backup, read it back, verify cryptographic checksums, decrypt, and perform a real restore into disposable PostgreSQL.
5. Only after independent review and separate explicit owner authorization, reconcile/apply Preview migrations one at a time; stop and report after each operation.
6. Deploy the same accepted SHA to Cloudflare Preview under the existing protected approval path and validate critical user journeys and runtime performance.
7. Complete independent PR review on the final exact SHA; only then prepare a separate release decision.

### Exact-head evidence rechecked

- Integration checkpoint head used for this recheck: `a2e2985bd743394407ccd3991768cf9800dbef59`.
- PR CI run `50599085263`: completed SUCCESS. Active jobs included Verify, phase tests, transaction audit, Docker build proof, TLS proof, and Workerd no-database smoke. Preview migration diagnostics and legacy archive inventory were SKIPPED; they are not passes.
- OpenNext run `50599085265`: completed SUCCESS. This is a no-DB runtime proof, not a Cloudflare Preview deployment or browser acceptance.
- B2 Archive run `50599085245`: completed SUCCESS only for static YAML/embedded Bash validation. Protected identity/archive/backup/restore jobs were SKIPPED. This is not a real B2 backup or restore proof.
- PR review history was re-read. The earlier CHANGES_REQUESTED review targets an older SHA and was later dismissed; later reviews are COMMENTED, not APPROVED. No independent APPROVED review on the exact head above is evidenced.
- Inline review threads currently returned by GitHub are resolved/outdated. Their resolution does not approve the current head.

### Workflow safety correction

- `app-preview-product-model-attributes-migration.yml` and `app-preview-single-migration.yml` contain explicit refusal steps immediately after checkout. Preserve those stops.
- `app-preview-sequential-single-migration.yml` is a historical workflow for six older migration targets and is not valid for the current 16-App / 3-Store ledger or the six pending December migrations. It must not be dispatched or repurposed. Its historical apply logic must not be treated as the replacement gate.
- No existing workflow is approved as an apply/reconcile path for the six pending migrations. The new gate must use explicit operation modes (`RECONCILE_ALREADY_PRESENT` or `APPLY_ONE_PENDING`), a single named migration per protected run, exact current Integration source and checksums, full pre/post ledger membership assertions, App Preview-only identity, quarantine of every other unrecorded migration, B2 restore proof, independent review, and a distinct protected approval.
- A successful CI/OpenNext result does not authorize or substitute for Preview DB operations, Preview deployment, B2 restore proof, or independent approval.

### Non-negotiable boundary

No change to Main, Production, live Preview databases, database credentials/secrets, DNS, or public deployment is part of this phase. No migration, `migrate resolve`, `migrate deploy`, `db push`, seed, DDL, or DML has been performed by this recheck. The owner’s ordered plan is an instruction to complete the engineering gates, not permission to bypass the per-operation authorization required by OPS-001 §29.25.

### Next active work item

Implement and validate the replacement Migration Gate and its executable contract tests on the canonical Integration branch only. Keep all existing migration workflows fail-closed; do not trigger them. After the gate and tests are committed, rerun exact-head CI and OpenNext, then proceed to the separately protected B2 backup/restore proof.
