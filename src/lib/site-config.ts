/* ============================================================
   HEAVIX — Canonical Site URL (single source of truth)
   ------------------------------------------------------------
   STEP 13.00 — Canonical Domain Hotfix

   All URL-emitting code (metadataBase, sitemap, robots, canonical,
   Open Graph, JSON-LD, absoluteUrl helpers) MUST consume the
   constants and helpers exported from this module. Repeating the
   domain string — or reading `process.env.NEXT_PUBLIC_SITE_URL`
   with different fallbacks — in multiple files is what caused the
   STEP 12.99 split-brain (heavix.ir vs havix.ir).

   Resolution order:
     1. Vercel Preview: deployment-specific `VERCEL_URL`.
     2. Cloudflare Worker Preview: configured `HEAVIX_PREVIEW_ORIGIN`.
     3. `NEXT_PUBLIC_SITE_URL` for explicit non-preview environments.
     4. Production fallback `https://heavix.ir`; local fallback localhost.

   Worker Previews run with NODE_ENV=production, so they must be
   recognized explicitly or they incorrectly inherit the Production
   canonical host and emit a misleading Production configuration warning.
   ============================================================ */

const IS_VERCEL_PREVIEW = process.env.VERCEL_ENV === "preview";
const IS_CLOUDFLARE_PREVIEW = process.env.HEAVIX_ENV === "preview";
const IS_PREVIEW_DEPLOYMENT = IS_VERCEL_PREVIEW || IS_CLOUDFLARE_PREVIEW;

const PREVIEW_HOST = process.env.VERCEL_URL
  ?.replace(/^https?:\\/\\//, "")
  .replace(/\\/+$/, "");
const CLOUDFLARE_PREVIEW_ORIGIN = process.env.HEAVIX_PREVIEW_ORIGIN
  ?.replace(/\\/+$/, "");

const PREVIEW_SITE_URL = IS_VERCEL_PREVIEW
  ? PREVIEW_HOST
    ? `https://${PREVIEW_HOST}`
    : "http://localhost:3000"
  : IS_CLOUDFLARE_PREVIEW
    ? CLOUDFLARE_PREVIEW_ORIGIN || "http://localhost:3000"
    : null;

// Preview URLs must never inherit the Production canonical host.
// Cloudflare's configured Preview origin is branch-configurable; Vercel
// uses its deployment-specific VERCEL_URL. Production keeps the explicit
// owner-configured URL; local development uses localhost by default.
const RAW_SITE_URL =
  PREVIEW_SITE_URL ??
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\\/+$/, "") ??
  (process.env.NODE_ENV === "production" ? "https://heavix.ir" : "http://localhost:3000");

if (
  process.env.NODE_ENV === "production" &&
  !process.env.NEXT_PUBLIC_SITE_URL &&
  !IS_PREVIEW_DEPLOYMENT
) {
  // Non-fatal: the hardcoded fallback keeps the app functional, but
  // Production should set NEXT_PUBLIC_SITE_URL explicitly.
  console.warn(
    "[site-config] NEXT_PUBLIC_SITE_URL is not set in production — falling back to https://heavix.ir. " +
      "Set it explicitly in your production hosting environment to avoid canonical/sitemap mismatches.",
  );
}

/**
 * Canonical base URL of the site, without a trailing slash.
 * Example: `"https://heavix.ir"`.
 */
export const SITE_BASE_URL: string = RAW_SITE_URL;

/** Site display name (Persian). */
export const IS_PREVIEW_DEPLOYMENT_EXPORT = IS_PREVIEW_DEPLOYMENT;
export const SITE_NAME = "هویکس";

/**
 * Resolve a possibly-relative URL against the canonical site base.
 *
 * - Absolute `http(s)://` URLs are returned unchanged.
 * - Protocol-relative `//host/path` URLs are upgraded to `https:`.
 * - Leading-slash paths (`/listings`) are appended to `SITE_BASE_URL`.
 * - Bare path segments (`listings`) are appended with a `/` separator.
 * - Empty input returns `SITE_BASE_URL` (useful for the homepage canonical).
 */
export function absoluteUrl(maybeRelative: string): string {
  if (!maybeRelative) return SITE_BASE_URL;
  if (/^https?:\\/\\//i.test(maybeRelative)) return maybeRelative;
  if (maybeRelative.startsWith("//")) return `https:${maybeRelative}`;
  if (maybeRelative.startsWith("/")) return `${SITE_BASE_URL}${maybeRelative}`;
  return `${SITE_BASE_URL}/${maybeRelative}`;
}
