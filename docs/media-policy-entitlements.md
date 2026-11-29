# Heavix Media Policy & Subscription Entitlements

Status: policy contract / implementation plan  
Canonical implementation tracker: [Issue #131](https://github.com/HEAVIXIR/z-ai-2/issues/131)  
Created: 2026-11-29

## Purpose

Media handling must be governed by one server-side policy that is aware of a user's active subscription entitlements. The same policy must be discoverable from the canonical issue, implementation PRs, and project documentation. Upload endpoints and client UI must not independently invent limits or trust client-submitted plan names.

This document defines the contract. It does not invent subscription tier names, prices, or numeric quotas. The owner-approved image count and stored-image size ceilings are listed below; other entitlement dimensions must be reconciled with the existing subscription/product model before enforcement is implemented.

## Policy ownership and enforcement

- Resolve the authenticated user/tenant and active entitlement on the server.
- Use one shared policy resolver for upload routes, image processing, storage operations, media library/listing associations, and admin controls.
- Client-provided plan IDs, quotas, dimensions, byte limits, or processing flags are never authoritative.
- Missing, expired, malformed, or unknown entitlements fail closed to the baseline/free policy.
- Validate quota and source-file constraints before buffering large payloads, decoding, processing, or storage writes; re-check atomic usage/reservations to prevent concurrent-upload quota races.
- Keep the existing UX and layout unless a documented product change is approved; responsive regressions must be reviewed.

## Recovered subscription tiers (source-backed snapshot)

The current Main schema and monetization seed define three plan codes, matching the product tiers: **BASIC (ordinary user), PRO, PREMIUM**. The owner-approved image-count and stored-output size corrections below supersede older seeded values. Plan rows remain admin-editable, so runtime policy must resolve the active persisted plan rather than assume seed values never change.

| Tier / seed code | Active listings | Images per listing | Max optimized/stored image size | Featured credits | Analytics | AI assistant | Priority leads | Company page | Verified badge | Support |
|---|---:|---:|---:|---:|---|---|---|---|---|
| Ordinary / BASIC | 5 | 4 | 500 KB per image | 0 | Off | Off | Off | Off | BASIC |
| Pro / PRO | 50 | 8 | 1 MB per image | 10 | On | On | Off | On | PRIORITY |
| Premium / PREMIUM | Unlimited (seed uses 0) | 10 | 1 MB per image | 50 | On | On | On | On | DEDICATED |

**Important source caveats**
- BASIC's analytics/AI/priority/company-page/verified flags are omitted from its seed row and therefore rely on schema defaults (false).
- maxListings=0 is used by the seed to represent unlimited, but consuming enforcement code must be inspected and tested before relying on that interpretation.
- The seed advertises Premium support as dedicated 24/7 and a gold verification badge; the structured schema only records supportLevel=DEDICATED and verifiedBadge=true, not a separate gold-badge field or 24/7 schedule.
- Seed prices are described in Tomans, while schema/admin payment currency defaults to IRR; Issue #271 documents this unresolved billing-unit inconsistency. Do not implement subscription billing/entitlement activation from those seed prices until that gate is resolved.

Source references:
- prisma/seed-phase6-7-automation-monetization.ts (plan seed)
- prisma/schema.prisma (SubscriptionPlan and PremiumSubscription)
- docs/product/STORE-CENTER-DETAILED-DESIGN.md §9
- docs/product/PRODUCT-ADMIN-STORE-CENTER-SPEC.md §9
- [Issue #271 — billing and entitlement activation gate](https://github.com/HEAVIXIR/z-ai-2/issues/271)

## Media entitlement matrix — owner-approved policy

| Media dimension | Ordinary / BASIC | Pro / PRO | Premium / PREMIUM | Status |
|---|---:|---:|---:|---|
| Images per listing | 4 | 8 | 10 | Owner-approved; server enforcement requires end-to-end proof |
| Maximum optimized/stored output size per image | 500 KB | 1 MB | 1 MB | Owner-approved compression target/cap; server enforcement requires proof |
| Input/source image size | May exceed stored-output cap | May exceed stored-output cap | May exceed stored-output cap | Accept larger input within a separate bounded ingress/resource limit, then optimize |
| Browser compression | Plan-aware output policy | Plan-aware output policy | Plan-aware output policy | Must remain bounded and not be the authority |
| Server re-encode/optimization | Enforce 500 KB output ceiling | Enforce 1 MB output ceiling | Enforce 1 MB output ceiling | Server-side authoritative; not yet proven implemented |
| Stored original | Not retained by default unless separately approved | Not retained by default unless separately approved | Not retained by default unless separately approved | Optimized output is the canonical stored asset by default; originals are not implicitly retained |
| Total storage per account | Not configured | Not configured | Not configured | Pending |
| Variants (thumbnail/preview/display) | Shared bounded set unless entitlement changes are approved | Shared bounded set | Shared bounded set | Variant byte accounting and lifecycle pending |
| Dimensions/pixel ceiling | Shared processing ceilings | Shared processing ceilings | Shared processing ceilings | Keep separate from subscription byte cap |
| Video/document quota | Not defined | Not defined | Not defined | Pending |

The image size limits apply to the **optimized output stored by HEAVIX**, not necessarily the uploaded source file. A user may upload a substantially larger image, subject to a separate safe ingress limit; the processing pipeline should resize/re-encode/compress and validate the final output before storage. Do not misrepresent image-count entitlements as storage entitlements or the source upload cap as the final stored image size.

## Entitlement dimensions

| Dimension | Server-enforced meaning |
|---|---|
| Media count | Maximum stored media items per user/tenant and per entity/gallery |
| Total storage | Bytes across canonical optimized assets and generated variants; define quota accounting |
| Per-file ingress bytes | Separate safe limit for source/upload before decode or processing |
| Per-file stored bytes | Plan-specific post-optimization ceiling: BASIC 500 KB, PRO/PREMIUM 1 MB |
| Image geometry | Maximum dimensions and decoded pixel count |
| Image processing | Supported formats, output formats, quality/scale bounds, variants available |
| Originals | Default is not to retain original source unless policy/product requirements call for it |
| Variant count | Allowed bounded thumbnail/preview/display variants and retention |
| Video | Source size, duration, resolution, codec/container and processing eligibility |
| Documents | Source size, page count, file types and safe extraction eligibility |
| Retention | Lifecycle and cleanup policy, including temporary and superseded objects |

## Image pipeline (baseline)

1. **Preflight in browser:** for supported static raster images, accept source images larger than the tier's stored-output ceiling within a separate bounded ingress limit; resize/compress before upload as an optimization. Browser processing is UX/performance help, not enforcement.
2. **Server validation:** repeat authentication, entitlement, quota, source-file ingress limit, MIME-by-content, format, dimensions, pixel-count, and decoded-output checks. Reject spoofed MIME and malformed content.
3. **Plan-aware output:** use the server-resolved tier policy. BASIC output must be no more than 500 KB per image; PRO and PREMIUM output must be no more than 1 MB per image. The server should adjust quality and/or dimensions in bounded steps to reach the byte ceiling, validate the result, and reject with a clear actionable message if it cannot meet the cap safely.
4. **Bounded processing:** re-encode supported static images, apply orientation, and strip sensitive metadata according to privacy defaults. Avoid unbounded decode or repeated work.
5. **Variants:** generate only a configured finite set of thumbnail/preview/display variants. Store each variant's actual MIME, extension, dimensions, byte size, and derivation metadata. Do not create duplicate variants on retries; define whether variants count against total storage quota.
6. **Retention:** optimized output is the canonical asset by default; do not retain the larger original unless separately configured/approved. Preserve gallery ordering, primary-image behavior, and existing references during replacements.
7. **UX:** after processing, show original-versus-optimized size and reduction, upload progress, cancellation/retry, and quota/format failures. Avoid blocking submit while processing is incomplete.

Existing bounded browser/server compression and sanitization in PRs #133/#138 is a partial foundation, not proof of plan-aware output caps or storage lifecycle. The exact current-head implementation must be audited and tested.

## Video and document processing

- Treat video and documents as separate media classes with their own entitlement and resource limits.
- Perform metadata-first validation; reject excessive file size, duration, dimensions, pages, and unsupported types before expensive work.
- Transcoding, OCR, extraction, and AI processing must not be added to ordinary synchronous request handlers without measured runtime, CPU, memory, time, and storage bounds plus a proven queue/worker path.
- AI/OCR is opt-in, schema-validated, budget/rate-limited, and logged; it must never auto-publish media or silently alter listing facts.
- Keep unsupported formats explicit in the UX; no flattening of animation/multi-page formats unless a deliberate conversion policy is approved.

## Storage, privacy, lifecycle

- Private staging and tenant ownership checks are required; media is not public by default.
- Use short-lived access URLs where supported, and never expose provider credentials.
- Cleanup abandoned uploads, processing failures, and orphaned variants using bounded retention and observable jobs.
- Keep deletion/attachment operations safe against path traversal, symlinks, cross-tenant access, and referenced assets.
- Storage/provider usage and costs must have caps/alerts and no surprise paid activation.
- Do not move storage providers or enable paid services as part of policy-only work.

## Admin and observability

Admin configuration must expose policy only to authorized roles and require confirmation for mutations. Provide bounded controls for allowed formats, ingress size, stored-output size, dimensions, pixel count, video duration, document pages, quotas, retention, and processing state. Audit policy changes and media mutations.

Metrics should include quota usage, accepted/rejected uploads by reason, source and optimized bytes, compression ratio, processing duration/failure, variant counts, abandoned staging cleanup, and storage consumption. Avoid collecting unnecessary personal or media content in logs.

## Required tests

- Plan upgrade/downgrade and entitlement expiry/change; missing, stale, or unknown entitlement fallback.
- User/tenant quota preflight and concurrent upload/reservation races.
- Image count limits and plan-specific output byte caps (BASIC 500 KB; PRO/PREMIUM 1 MB), including larger-source compression and output validation.
- MIME spoofing, malformed inputs, decoder bombs, unsupported/animated formats, and output validation.
- Compression target edge cases: quality/scale retry bounds, failure when an image cannot meet cap, correct reported source/output size and reduction.
- No storage/provider work when preflight rejects; cleanup on abort/failure and orphan reconciliation.
- Tenant/ownership isolation, safe attach/remove/primary/reorder, referenced asset deletion safety.
- Client/server cap alignment, progress/cancel/retry, responsive UI and existing upload route regression.
- Admin RBAC, confirmation, audit trail, policy bounds, and processing failure visibility.
- Exact-head CI and independent non-author review before merge.

## Remaining media policy decisions

The following owner-approved decisions are now fixed: per-listing counts (4/8/10), final stored-image byte ceilings (500 KB/1 MB/1 MB), larger source inputs permitted subject to a separate bounded ingress cap, and optimized output as the canonical stored asset by default (no implicit original retention).

Still pending owner/product decision and implementation are: per-account total media count, total storage bytes, source ingress cap, dimensions/pixel ceilings by tier (or shared policy), variant storage/quota accounting, video/document access and quotas, and atomic server-side quota enforcement.

## PR traceability checklist

Any PR that changes media upload, media serving, storage, image processing, listing/gallery/profile/business assets, document/video handling, or quotas should:

- Link [Issue #131](https://github.com/HEAVIXIR/z-ai-2/issues/131) and this policy document.
- State which entitlement dimensions and processing stages it implements.
- State what remains unimplemented (for example: quota reservation, variants, retention, private staging).
- Include tests and exact-head CI evidence; independent review is required.
- Avoid production data/storage changes, deployments, or paid-provider activation without separate authorization.

## Implementation sequence

1. Apply owner-approved image counts (BASIC 4, PRO 8, PREMIUM 10) and stored-output ceilings (BASIC 500 KB, PRO/PREMIUM 1 MB) across seed/config, runtime enforcement, UI and tests; audit drift.
2. Inventory every upload/serve/storage route and identify entity ownership and public/private behavior.
3. Implement shared entitlement resolver and policy types, with baseline fallback and tests.
4. Implement bounded source ingress, plan-aware optimization, quota accounting/reservation and preflight rejection before I/O.
5. Add bounded variant processing and storage lifecycle; preserve compatibility.
6. Add admin policy visibility/configuration and observability.
7. Add video/document workflows only after their separate resource-bound and queue proofs.
8. Validate all affected flows, exact-head CI, and independent review before merge.
