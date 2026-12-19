# Baseline — STEP 18.2.7.2

## Repository State

| Repository | HEAD SHA | Branch | Date |
|-----------|----------|--------|------|
| HEAVIXIR/z-ai-2 (current) | 6fe1bd79561c5afcc783249153a4ab7332d210a1 | main | 2026-10-29 |
| HEAVIXIR/z (legacy) | 217f98ecc800aa64ae4739d27ed2aeb95dd260ed | main | 2026-10-26 |
| dellk00k/z (fork, extracted) | bbb1f4947e4b1a05e39f7b510c5c7801d52389e7 | legacy/extracted-archives | 2026-11-03 |

## Archive Provenance — ALL 13 ZIPs

### Extracted (10 ZIPs)

| Archive | SHA-256 | Size (bytes) |
|---------|---------|-------------|
| src.zip | 5ec7314f356cc69646584f39d304fd0095f35240ac0f9ebbc2831161b3789496 | 10866241 |
| scripts.zip | 57346b79919d680662e2698d33fbc6ca079d5651ad415b95b69925d52b9ca93a | 62321 |
| prisma.zip | 03fb62fd41b10a34f4158a79738d510091615e20b117508abfd71346a7188848 | 203686 |
| tests.zip | baffb992037c7c40da1dd195faa945c8119f12eb1205d38a7d3d21e7780dbb61 | 32545 |
| docs.zip | 7096b79001bf05a93256290dfe7ce31f353cd1f3ea0c492a3c773744a83db6b4 | 55629 |
| public.zip | 18eb5868a59f2037ba5f130a1b267ff48be80a3f1581234d3bc7a78891ce0d5c | 3693360 |
| examples.zip | 399b45a6dc256d9a8f2ddbe96dc4d89afa9c277dbd4691563cc0a234f3f88bbe | 3703 |
| mini-services.zip | ede3e4c1db0b2d8eff1bdde03ff62fb08bc16e3212260236c74900e58e2b94fb | 376 |
| .zscripts.zip | 9891d8682e85ef37e00edfc5535ef1ddbacc62da20b941e9802730dcbfd50424 | 13543 |
| download.zip | 031a0ef099aaf5b1c5b0ecd4a9f28ae6dc6ddeb7a459ba368d631070231ca883 | 389 |

### Quarantined — NOT extracted (3 ZIPs)

| Archive | SHA-256 | Size (bytes) | Reason |
|---------|---------|-------------|--------|
| bun.zip | 65e944aa86c2179e76739c7d2230d79b5915ad41b1ef36a3c89011dda3b457e0 | 13873381 | Build artifact — Bun runtime + node_modules |
| db.zip | 57a997a51c26214d0554cf91641fdf03fcf0a2f4c4abefd79081b1ad04fb9e84 | 2399229 | Database files — sensitive |
| upload.zip | c788e05ae1ea99cc470658b7265dd6212249d4b954166eb373c13c3e7c2604ad | 2925087 | User uploads — sensitive |

All SHA-256 hashes verified by downloading each ZIP from `HEAVIXIR/z` main branch
and computing hash locally. No ZIP was modified between download and extraction.

## Method

1. Downloaded all 13 ZIPs from HEAVIXIR/z main branch (commit 217f98e)
2. Computed SHA-256 for each ZIP — all 13 hashes recorded above
3. Extracted 10 ZIPs to local filesystem (3 quarantined)
4. Removed Prisma generated client files during extraction (build artifacts)
5. Computed SHA-256 for every extracted file → dellk00k/z MANIFEST-SHA256.txt
6. Retrieved HEAVIXIR/z-ai-2 main tree via GitHub API
7. Compared file paths and content (SHA-256) between old and current
8. Generated FILE-MATRIX.csv with status: SAME / CHANGED / ONLY_OLD

## Dellk00k/z Manifest Issue and Corrected Source Mirror

The original `dellk00k/z` extraction manifest contains 845 lines. Its first line is an invalid self-reference:

```
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  extracted/MANIFEST-SHA256.txt
```

That digest is the SHA-256 of an empty file, not the populated manifest. The source fork branch is retained as historical provenance and was not modified. To make the evidence package self-contained and remove the invalid entry from the authoritative audit input, this PR includes `SOURCE-MANIFEST-SHA256.txt`: a corrected mirror containing exactly the 844 non-self-referential content-file entries. The invalid source line is not counted as a file or used for verification.

### Independent Verification Method

1. Download the 10 extracted ZIPs from `HEAVIXIR/z` main branch.
2. Compare each archive SHA-256 with the 10 values recorded above.
3. Extract each ZIP to a temporary directory.
4. Apply the documented generated-artifact exclusions.
5. Compute SHA-256 for each remaining file.
6. Compare the 844 results with `SOURCE-MANIFEST-SHA256.txt`.

The corrected mirror is a normalized copy of the source manifest entries, not a claim that the original fork branch was rewritten.

## Discrepancy Explanation: 844 vs 792

| Count | Source | Explanation |
|-------|--------|-------------|
| 844 | `SOURCE-MANIFEST-SHA256.txt` | 844 extracted content files; invalid self-reference excluded |
| 792 | `FILE-MATRIX.csv` | Five compared categories: src, scripts, prisma, tests, docs |
| 52 | Difference | Extracted files in categories not included in FILE-MATRIX |

The 52 excluded files are:
- public.zip contents: 38 files
- .zscripts.zip contents: 10 files
- examples.zip contents: 2 files
- mini-services.zip contents: 1 file
- download.zip contents: 1 file

The category arithmetic is reproducible: 690 (src) + 39 (prisma) + 25 (scripts) + 20 (tests) + 18 (docs) = 792 compared files; adding 38 + 10 + 2 + 1 + 1 = 52 gives 844 extracted content files.

## Manifest Verification (legacy-files)

The `legacy-files/MANIFEST-SHA256.txt` contains 30 entries:
- 29 legacy files (23 adapt + 6 reject)
- 1 README.md
- 0 self-references (manifest file itself excluded)
