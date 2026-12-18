# Legacy archive inventory — 2026-12-18

## Purpose
Run the repository's existing read-only legacy ZIP inventory against the current canonical Integration source state and record the redacted findings.

## Scope and controls
- The workflow downloads the public `HEAVIXIR/z` legacy archive repository into the GitHub Actions runner's temporary directory.
- The scanner reads archive metadata and bounded text members only; it does not extract or execute archive members.
- Secret-pattern findings contain path/category/line only; matched values are never included in the report.
- Database files and nested archive containers are identified for separate review.
- No database, credentials, Production resource, or deployment is accessed by this inventory job.

## Corrected inventory execution
- Run: `50312102795`
- Audited source head: `af21f2a45a08b436688dc9ebed5e5228273a776e`
- Legacy inventory job: successful; regression tests ran first and passed.
- Artifact ID: `17232899881`
- Artifact: https://github.com/HEAVIXIR/z-ai-2/actions/runs/50312102795/artifacts/17232899881
- 13/13 valid archives; 2,751 entries; 1,715 files; 1,652 text files scanned.
- 34 findings: 17 credential-pattern hits, 13 sensitive-path candidates, and 4 nested-archive candidates.
- 0 unsafe archive paths and 0 symlinks.

## Findings disposition
- The first report exposed a false negative for database files stored under `upload/`; the scanner was corrected to flag `.db`, `.sqlite`, `.sqlite3`, `.dump`, and `.bak` anywhere in an archive.
- Nested `.zip`, `.tar`, `.tgz`, `.gz`, `.7z`, and `.rar` members are now flagged for separate review.
- The 17 credential-pattern matches remain redacted and are not assumed to be live credentials without owner verification.
- `.env` paths, database files, credential-pattern hits, and nested archives remain quarantined pending owner review. This inventory does not approve their import or execution.

## Import policy
- This inventory is evidence only; it does not approve wholesale import.
- Review each candidate against current routes, Prisma schemas/migrations, RBAC, tests, and current assets.
- Never import credentials, production database dumps, generated clients, node_modules, or executable legacy migration/backup scripts without a separate explicit review.

## Follow-up exact inventory and manual disposition — 2026-12-18

- Corrected scan run: `50312663024`; artifact ID: `17234490361`; source head: `ca4e75af0d26ad186ad06d6f8cf834260ad7a175`.
- The redacted artifact was inspected without extracting or executing any archive member. It confirms 13/13 valid ZIP archives, 2,751 entries, 1,715 files, 1,652 text files scanned, 0 unsafe paths and 0 symlinks.
- The 17 credential-pattern records are pattern matches only, not verified active credentials. Their values remain redacted and were not opened or copied. They occur in legacy `.env`/compose/config, old auth/admin/client source, and historical documentation/test text. Disposition: **quarantine; never import into Integration or transfer to runtime secrets**. No live credential was confirmed, so no credential rotation or secret transfer was performed.
- The 13 sensitive-path records resolve to legacy SQLite database/backups (five DB path names repeated across `bun.zip` and `db.zip`, plus two backup copies in `upload.zip`). Disposition: **quarantine as untrusted legacy data; do not restore, connect, migrate, or import**. The owner's separate confirmation that current project data is test data does not turn these historical binary dumps into approved source databases.
- The four nested archives in `upload.zip` are not expanded. Disposition: **quarantine; separate bounded read-only scan required before any use**.
- All 34 findings now have a documented no-import/quarantine disposition. This closes the manual triage of the inventory report only; it does **not** prove B2 backup encryption, retention, key recovery, or restore readiness, and it does not authorize archive promotion.
