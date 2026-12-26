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

## Latest successful Integration-PR inventory run — 2026-12-18

- Run: `50312663024`
- Audited PR merge-ref commit: `025bf4097cbbebbac33578921b52271253f82aa5`
- Job: `Legacy archive inventory (read-only)` — successful. The two scanner regression tests ran first and passed.
- Artifact ID: `17234490361`
- Artifact: https://github.com/HEAVIXIR/z-ai-2/actions/runs/50312663024/artifacts/17234490361
- 13/13 valid archives; 2,751 entries; 1,715 files; 1,652 text files scanned.
- 34 findings total: 17 credential-pattern matches (all values redacted), 13 sensitive-path candidates, and 4 nested-archive candidates.
- 0 unsafe archive paths and 0 symlinks.
- This successful run validates the corrected scanner and inventories the public legacy archive snapshot available to that run. It does not establish that the archive contents are safe to import or that any credential-pattern match is live.

## Findings disposition
- The first report exposed a false negative for database files stored under `upload/`; the scanner was corrected to flag `.db`, `.sqlite`, `.sqlite3`, `.dump`, and `.bak` anywhere in an archive.
- Nested `.zip`, `.tar`, `.tgz`, `.gz`, `.7z`, and `.rar` members are now flagged for separate review.
- The 17 credential-pattern matches remain redacted and are not assumed to be live credentials without owner verification.
- `.env` paths, database files, credential-pattern hits, and nested archives remain quarantined pending owner review. This inventory does not approve their import or execution.

## Import policy
- This inventory is evidence only; it does not approve wholesale import.
- Review each candidate against current routes, Prisma schemas/migrations, RBAC, tests, and current assets.
- Never import credentials, production database dumps, generated clients, node_modules, or executable legacy migration/backup scripts without a separate explicit review.
