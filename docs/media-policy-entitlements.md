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

## Plan matrix — intentionally pending source reconciliation

| Plan | Media count | Storage bytes | Per-file image cap | Dimensions/pixels | Original retention | Variant access | Video/docs |
|---|---:|---:|---:|---|---|---|
| Baseline/free | **derive from approved product config** | **derive** | **derive** | **derive** | **derive** | disabled or bounded by approved config |
| Paid tiers (each) | **derive per tier** | **derive per tier** | **derive per tier** | **derive per tier** | **derive per tier** | **derive per tier** |

No values in this matrix should be shipped until the existing subscription definitions are inspected and the owner approves any missing product values.

## PR traceability checklist

Any PR that changes media upload, media serving, storage, image processing, listing/gallery/profile/business assets, document/video handling, or quotas should:

- Link [Issue #131](https://github.com/HEAVIXIR/z-ai-2/issues/131) and this policy document.
- State which entitlement dimensions and processing stages it implements.
- State what remains unimplemented (for example: quota reservation, variants, retention, private staging).
- Include tests and exact-head CI evidence; independent review is required.
- Avoid production data/storage changes, deployments, or paid-provider activation without separate authorization.

## Implementation sequence

1. Reconcile authoritative subscription tier definitions and numeric allowances.
2. Inventory every upload/serve/storage route and identify entity ownership and public/private behavior.
3. Implement shared entitlement resolver and policy types, with baseline fallback and tests.
4. Implement quota accounting/reservation and preflight rejection before I/O.
5. Add bounded variant processing and storage lifecycle; preserve compatibility.
6. Add admin policy visibility/configuration and observability.
7. Add video/document workflows only after their separate resource-bound and queue proofs.
8. Validate all affected flows, exact-head CI, and independent review before merge.
