# Security & Provenance — STEP 18.2.7.2

## Security Scan Results

| Check | Result |
|-------|--------|
| .env files in archives | None found in the inspected archive set |
| Connection strings with credentials | None found in the inspected archive set |
| Private keys | No private keys retained; one Prisma-binary false positive was removed |
| API keys / tokens | None found in the inspected archive set |
| Prisma generated client files | Removed during extraction and excluded from the content manifest |
| SQLite migration files | Identified and marked REJECT for the PostgreSQL target |

## Provenance Chain

```
HEAVIXIR/z (main branch, commit 217f98e)
  └── 13 ZIP files at root
       ├── 10 extracted ZIPs (all 10 hashes recorded in BASELINE.md)
       └── 3 quarantined ZIPs (bun.zip, db.zip, upload.zip)
            ↓
       Extracted to dellk00k/z branch legacy/extracted-archives
       (commit bbb1f49, PR #2)
            ↓
       Original fork manifest: 845 lines
       ├── 844 content-file entries
       └── 1 invalid self-reference (empty-file SHA-256)
            ↓
       Corrected mirror in this PR:
       SOURCE-MANIFEST-SHA256.txt (844 content-file entries)
            ↓
       Compared with HEAVIXIR/z-ai-2 main (commit 6fe1bd7)
            ↓
       COMPLETE-FILE-MATRIX.csv (844 files)
       FILE-MATRIX.csv (792 files, five selected categories)
```

## Integrity Verification

- The original fork manifest's first line is an invalid self-reference: its digest is the SHA-256 of an empty file. The source fork is retained unchanged as historical provenance.
- This PR contains a corrected mirror, `SOURCE-MANIFEST-SHA256.txt`, with exactly 844 non-self-referential content-file entries.
- The 844 content files are distributed as: src=690, prisma=39, public=38, scripts=25, tests=20, docs=18, .zscripts=10, examples=2, mini-services=1, download=1.
- `COMPLETE-FILE-MATRIX.csv` compares all 844 content files: IN_MAIN=815 and ONLY_OLD=29.
- `FILE-MATRIX.csv` compares five categories only: src=690, prisma=39, scripts=25, tests=20, docs=18, totaling 792.
- The 52 files outside those five comparison categories are public=38, .zscripts=10, examples=2, mini-services=1, download=1. Therefore 792 + 52 = 844.
- The candidate package manifest, `legacy-files/MANIFEST-SHA256.txt`, contains 30 entries: 29 candidate files (23 ADAPT + 6 REJECT) and README.md. It excludes itself by design.
- All 13 source archive SHA-256 values are recorded in BASELINE.md; 10 archives were extracted and 3 were quarantined.

## Independent Verification Method

1. Download the 10 extracted ZIPs from `HEAVIXIR/z` main branch.
2. Verify each archive hash against BASELINE.md.
3. Extract the archives into a temporary directory.
4. Apply the documented generated-artifact exclusions.
5. Compute SHA-256 for every remaining content file.
6. Compare the 844 computed values with `SOURCE-MANIFEST-SHA256.txt`.
7. Verify the 29 candidate files against `legacy-files/MANIFEST-SHA256.txt`.

The corrected source mirror excludes the invalid self-reference and is the canonical manifest for this evidence package. No migration, seed, database write, deployment, or production operation is part of this audit.
