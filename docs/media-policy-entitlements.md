# Heavix Media Policy & Subscription Entitlements

Status: policy contract / implementation plan  
Canonical implementation tracker: [Issue #131](https://github.com/HEAVIXIR/z-ai-2/issues/131)  
Created: 2026-11-29

## Purpose

Media handling must be governed by one server-side policy that is aware of a user's active subscription entitlements. The same policy must be discoverable from the canonical issue, implementation PRs, and project documentation. Upload endpoints and client UI must not independently invent limits or trust client-submitted plan names.

This document defines the contract. **It does not invent subscription tier names, prices, or numeric quotas.** Those must be read from the existing subscription/product model and reconciled with approved product definitions before enforcement is implemented.

## Policy ownership and enforcement

- Resolve the authenticated user/tenant and active entitlement on the server.
- Use one shared policy resolver for upload routes, image processing, storage operations, media library/listing associations, and admin controls.
- Client-provided plan IDs, quotas, dimensions, byte limits, or processing flags are never authoritative.
- Missing, expired, malformed, or unknown entitlements fail closed to the baseline/free policy.
- Validate quota and file constraints before buffering large payloads, decoding, processing, or storage writes; re-check atomic usage/reservations to prevent concurrent-upload quota races.
- Keep the existing UX and layout unless a documented product change is approved; responsive regressions must be reviewed.

## Recovered subscription tiers (source-backed snapshot)

The current Main schema and monetization seed define three plan codes, matching the product tiers: **BASIC (ordinary user), PRO, PREMIUM**. Existing seed values are superseded for image-count entitlement by this owner-approved correction; plan rows remain admin-editable, so runtime policy must resolve the active persisted plan rather than assume seed values never change.

| Tier / seed code | Active listings | Images per listing | Featured credits | Analytics | AI assistant | Priority leads | Company page | Verified badge | Support |
|---|---:|---:|---:|---|---|---|---|---|
| Ordinary / BASIC | 5 | 4 | 0 | Off | Off | Off | Off | BASIC |
| Pro / PRO | 50 | 8 | 10 | On | On | Off | On | PRIORITY |
| Premium / PREMIUM | Unlimited (seed uses 0) | 10 | 50 | On | On | On | On | DEDICATED |

**Important source caveats**
- BASIC's analytics/AI/priority/company-page/verified flags are omitted from its seed row and therefore rely on schema defaults (false).
- maxListings=0 is used by the seed to represent unlimited, but consuming enforcement code must be inspected and tested before relying on that interpretation.
- The seed advertises Premium support as dedicated 24/7 and a gold verification badge; the structured schema only records supportLevel=DEDICATED and verifiedBadge=true, not a separate gold-badge field or 24/7 schedule.
- maxImages 8/16/32 are **count limits only**. They do not establish per-plan byte/storage caps, dimensions, original retention, variants, or video/document quotas.
- Existing image processing is a shared bounded pipeline (browser compression plus server re-encode/sanitization), not a plan-specific policy.
- Seed prices are described in Tomans, while schema/admin payment currency defaults to IRR; Issue #271 documents this unresolved billing-unit inconsistency. Do not implement subscription billing/entitlement activation from those seed prices until that gate is resolved.

Source references:
- prisma/seed-phase6-7-automation-monetization.ts (plan seed)
- prisma/schema.prisma (SubscriptionPlan and PremiumSubscription)
- docs/product/STORE-CENTER-DETAILED-DESIGN.md §9
- docs/product/PRODUCT-ADMIN-STORE-CENTER-SPEC.md §9
- [Issue #271 — billing and entitlement activation gate](https://github.com/HEAVIXIR/z-ai-2/issues/271)

## Media entitlement matrix — confirmed counts, unresolved byte/storage policy

| Media dimension | Ordinary / BASIC | Pro / PRO | Premium / PREMIUM | Status |
|---|---:|---:|---:|---|
| Images per listing | 4 | 8 | 10 | Owner-approved plan count; server enforcement needs end-to-end proof |
| Max source/upload bytes per image | 4 MiB shared upload cap | 4 MiB shared upload cap | 4 MiB shared upload cap | Current route cap; not subscription-specific |
| Browser compression | Shared bounded compressor | Shared bounded compressor | Shared bounded compressor | Existing implementation; not entitlement-aware |
| Server re-encode/sanitization | Shared bounded pipeline | Shared bounded pipeline | Shared bounded pipeline | Existing implementation |
| Stored original | Not tier-configured | Not tier-configured | Not tier-configured | Pending decision |
| Total storage per account | Not configured | Not configured | Not configured | Pending |
| Variants (thumbnail/preview/display) | Not tier-configured | Not tier-configured | Not tier-configured | Pending |
| Dimensions/pixel ceiling | Shared processing ceilings | Shared processing ceilings | Shared processing ceilings | Existing processing bounds, not plan-specific |
| Video/document quota | Not defined | Not defined | Not defined | Pending |

Do not misrepresent image-count entitlements as compression/storage entitlements. The policy needs a separately reviewed matrix for bytes, dimensions, variants, retention and media classes.

## Entitlement dimensions

| Dimension | Server-enforced meaning |
|---|---|
| Media count | Maximum stored media items per user/tenant and per entity/gallery |
| Total storage | Bytes across original and generated variants; define whether quota uses actual stored bytes |
| Per-file bytes | Maximum source/upload and post-processing size |
| Image geometry | Maximum dimensions and decoded pixel count |
| Image processing | Supported formats, output formats, quality/scale bounds, variants available |
| Originals | Whether the original is retained in addition to optimized output |
| Variant count | Allowed bounded thumbnail/preview/display variants and retention |
| Video | Source size, duration, resolution, codec/container and processing eligibility |
| Documents | Source size, page count, file types and safe extraction eligibility |
| Retention | Lifecycle and cleanup policy, including temporary and superseded objects |

A finalized plan matrix must be versioned and based on owner-approved plan definitions. Until then, use conservative baseline defaults and do not grant unconfigured higher-tier capabilities.

## Image pipeline (baseline)

1. **Preflight in browser:** for supported static raster images, resize/compress before upload with bounded source bytes, dimensions, and pixel count. Preserve the existing upload flow; provide progress and a clear error.
2. **Server validation:** repeat authentication, entitlement, quota, file-size, MIME-by-content, format, dimensions, pixel-count, and decoded-output checks. Reject spoofed MIME and malformed content.
3. **Bounded processing:** re-encode supported static images, apply orientation, and strip sensitive metadata according to privacy defaults. Avoid unbounded decode or repeated work.
4. **Variants:** generate only a configured finite set of thumbnail/preview/display variants. Store each variant's actual MIME, extension, dimensions, byte size, and derivation metadata. Do not create duplicate variants on retries.
5. **Retention:** retain originals only when policy or product requirements call for them; otherwise optimized output is the canonical asset. Preserve gallery ordering, primary-image behavior, and existing references during replacements.
6. **UX:** after processing, show original-versus-optimized size (and optionally reduction), upload progress, cancellation/retry, and quota/format failures. Avoid blocking submit while processing is incomplete.

Current first slice already merged in PRs #133 and #138 (see issue history): pre-parse upload-size checks and bounded browser/server image compression/sanitization. This does **not** mean plan quotas, variant lifecycle, private staging, or full media policy are implemented.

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

Admin configuration must expose policy only to authorized roles and require confirmation for mutations. Provide bounded controls for allowed formats, file size, dimensions, pixel count, video duration, document pages, quotas, retention, and processing state. Audit policy changes and media mutations.

Metrics should include quota usage, accepted/rejected uploads by reason, source and optimized bytes, processing duration/failure, variant counts, abandoned staging cleanup, and storage consumption. Avoid collecting unnecessary personal or media content in logs.

## Required tests

- Plan upgrade/downgrade and entitlement expiry/change; missing, stale, or unknown entitlement fallback.
- User/tenant quota preflight and concurrent upload/reservation races.
- Count and byte limits across original plus variants; per-file and decoded geometry/pixel limits.
- MIME spoofing, malformed inputs, decoder bombs, unsupported/animated formats, and output validation.
- No storage/provider work when preflight rejects; cleanup on abort/failure and orphan reconciliation.
- Tenant/ownership isolation, safe attach/remove/primary/reorder, referenced asset deletion safety.
- Client/server cap alignment, progress/cancel/retry, responsive UI and existing upload route regression.
- Admin RBAC, confirmation, audit trail, policy bounds, and processing failure visibility.
- Exact-head CI and independent non-author review before merge.

## Remaining media policy decisions

The image-count tiers (4/8/10 per listing) above are owner-approved and supersede prior seeded counts. Still pending owner/product decision and implementation are: per-account total media count, total storage bytes, per-image source byte limits by tier (current upload cap is shared), dimensions/pixel ceilings by tier, original retention, variant permissions/retention, video/document access and quotas, and server-side atomic quota enforcement.

## PR traceability checklist

Any PR that changes media upload, media serving, storage, image processing, listing/gallery/profile/business assets, document/video handling, or quotas should:

- Link [Issue #131](https://github.com/HEAVIXIR/z-ai-2/issues/131) and this policy document.
- State which entitlement dimensions and processing stages it implements.
- State what remains unimplemented (for example: quota reservation, variants, retention, private staging).
- Include tests and exact-head CI evidence; independent review is required.
- Avoid production data/storage changes, deployments, or paid-provider activation without separate authorization.

## Implementation sequence

1. Apply the owner-approved image counts (BASIC 4, PRO 8, PREMIUM 10) across seed/config, runtime enforcement, UI and tests; audit drift.
2. Inventory every upload/serve/storage route and identify entity ownership and public/private behavior.
3. Implement shared entitlement resolver and policy types, with baseline fallback and tests.
4. Implement quota accounting/reservation and preflight rejection before I/O.
5. Add bounded variant processing and storage lifecycle; preserve compatibility.
6. Add admin policy visibility/configuration and observability.
7. Add video/document workflows only after their separate resource-bound and queue proofs.
8. Validate all affected flows, exact-head CI, and independent review before merge.
