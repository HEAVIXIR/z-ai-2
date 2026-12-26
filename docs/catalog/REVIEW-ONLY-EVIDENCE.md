# Catalog review artifacts — non-executable

These files preserve the historical review evidence from PR #400. They are **not seed inputs** and must never be imported by application runtime, migration, seed, or catalog synchronization code.

- `prisma/catalog/model-registry.review.json` is a review-only model inventory. Its entries remain unreviewed; no OEM source evidence or human approval is implied.
- `prisma/catalog/compatibility-evidence.review.json` preserves legacy compatibility claims only to support manual review. Every claim is unverified, has no evidence reference/revision/applicability/reviewer, and is explicitly non-executable.
- `scripts/catalog-listing-product-audit.ts` is a read-only Preview audit. It requires `--confirm-preview-readonly`, `HEAVIX_ENV=preview`, and exact Preview database OID/system-identifier secrets through the guard already merged in #724. It emits candidate matches only; it does not link listings or mutate records.

## Review rules

1. Never turn a candidate into a canonical link from brand-only or fuzzy/suffix/punctuation matching.
2. Compatibility claims require a controlled OEM/source document, revision/date, exact model/serial applicability, and named human review.
3. No `verified=true`, compatibility write, listing/product link, seed execution, or data change is authorized by these artifacts.
4. Any future promotion must be a separate reviewed change with exact-head tests and explicit owner approval.

Provenance: preserved selectively from PR #400, whose source branch was based on the historical catalog-registry review stack. The current Integration seed guard and unsafe-inference removals are supplied by merged PR #724; this folder supplements them with review-only evidence and a read-only audit tool.
