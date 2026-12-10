# Canonical Cloudflare Preview Domain — HEAVIX

**Status:** Binding project architecture decision  
**Recorded:** 2026-12-05  
**Applies to:** Integration branch, Preview deployments, CI/CD, application URLs and service-to-service connections

## 1. Canonical domain

The single canonical HEAVIX Preview domain is the stable `workers.dev` domain assigned by Cloudflare to the existing Preview Worker:

`https://heavix-preview.heavixir.workers.dev`

This is the Cloudflare-provided Worker domain. It is the authoritative domain for Integration testing and Preview connectivity. Do not substitute a branch-specific, date-stamped, generated, or temporary `workers.dev` hostname.

## 2. Binding rule for all future work

All Integration connections and capabilities must converge on the canonical domain above, including (where applicable):

- `NEXT_PUBLIC_SITE_URL` and other public application URL settings
- `HEAVIX_PREVIEW_ORIGIN`, callback URLs, CORS/origin allowlists and redirects
- Integration deployment workflows and smoke/health checks
- Media, upload, staging and other API endpoint base URLs
- Authentication callbacks, webhooks and inter-service requests
- Browser tests, E2E tests, diagnostics and operational documentation

Use the canonical domain as the single Preview entry point. Do not create or depend on a separate Worker for each Integration branch or preview run unless the project owner explicitly changes this decision.

## 3. Environment boundaries

- This domain is the **shared Preview/Integration target**, not the Production domain.
- Integration may deploy to the existing `heavix-preview` Worker.
- Do not change Production Worker configuration, Production traffic, DNS records, or custom-domain routing as part of this decision.
- DNS/custom-domain setup is a later, separate stage and must not be used as a prerequisite for stabilizing this Preview domain.
- Keep Preview secrets and resources isolated from Production. Never copy secret values into source control, documentation, logs, or chat.

## 4. Configuration and implementation requirements

1. Treat `https://heavix-preview.heavixir.workers.dev` as the one source of truth for the Integration Preview origin.
2. Remove temporary branch-specific Preview hostnames from active Integration configuration and workflows.
3. Ensure the deployed `heavix-preview` Worker has every required Preview secret and binding before deploying. A successful local build does not prove a successful Worker deployment.
4. Ensure Wrangler configuration and the remote Worker configuration are intentionally aligned. Review any Wrangler warning that deployment will overwrite Dashboard-managed variables before proceeding.
5. Health checks and functional tests must target the canonical domain.
6. Verify real user-facing flows (especially listing creation and media upload) after deployment; a generic health response or isolated object-storage test alone is not sufficient proof.
7. Do not report the Preview migration as complete until deployment, health checks, and the relevant functional tests pass on the canonical domain.

## 5. Incident recorded — 2026-12-05

Workflow run: [47528833476](https://github.com/HEAVIXIR/z-ai-2/actions/runs/47528833476)  
Integration commit: `2efd34f75cc93ec9dbd3875d34c02b8f236927ec`

Observed results:
- Dependency installation, both Prisma client generation steps, and the OpenNext build succeeded.
- The deployment step targeting the canonical `heavix-preview` Worker failed because the Worker is missing required secrets `ZAI_API_KEY` and `ZAI_BASE_URL`.
- Consequently, the subsequent Preview health check and B2 PUT/GET/DELETE diagnostic did not run. No claim is made that the deployment or B2 test succeeded.
- The cleanup step also failed because this Wrangler version does not accept `--force` for `wrangler secret delete`. Correct the workflow's cleanup interaction using syntax supported by the installed Wrangler version, and ensure cleanup runs safely even after an earlier deployment failure.

Required follow-up:
1. Provision the missing ZAI Preview secrets securely on the canonical `heavix-preview` Worker (do not expose their values).
2. Correct the Wrangler secret cleanup command and verify cleanup behavior.
3. Re-run the Integration deployment to the canonical domain.
4. Confirm the deployed Worker responds on `/api/health`.
5. Run the B2 diagnostic and then test the actual application media-staging/listing-upload flow.
6. Keep DNS and Production unchanged throughout these steps.

## 6. Handoff rule for future chats and contributors

Before changing Preview infrastructure, read this document. Preserve the canonical domain and the single-Preview architecture. Do not ask the project owner to re-select or re-confirm the domain, and do not reintroduce temporary Integration hostnames. If a change appears to conflict with this decision, stop and explain the conflict before changing infrastructure.
