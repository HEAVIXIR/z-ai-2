/* ============================================================
   HEAVIX — CSRF defense (F-004 / F-005 / F-006 hardening)
   ------------------------------------------------------------
   Fail-closed Origin/Referer verification for mutation routes.
   ============================================================ */

import { SITE_BASE_URL } from "@/lib/site-config";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function toOrigin(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Production includes the canonical SITE_BASE_URL, including the official
 * fallback domain when NEXT_PUBLIC_SITE_URL is not configured. Preview-only
 * origins are never trusted in Production, even if a stale variable remains.
 */
function allowedOrigins(): Set<string> {
  const allowed = new Set<string>();
  const isPreview =
    process.env.HEAVIX_ENV?.toLowerCase() === "preview" ||
    process.env.VERCEL_ENV?.toLowerCase() === "preview";

  const configured = isPreview
    ? [
        process.env.NEXT_PUBLIC_SITE_URL,
        process.env.HEAVIX_PREVIEW_URL,
        process.env.HEAVIX_PREVIEW_ORIGIN,
        process.env.VERCEL_URL,
        process.env.VERCEL_BRANCH_URL,
      ]
    : [
        process.env.NEXTAUTH_URL,
        process.env.NEXT_PUBLIC_SITE_URL,
        process.env.VERCEL_URL,
        process.env.VERCEL_PROJECT_PRODUCTION_URL,
      ];

  for (const value of configured) {
    if (!value) continue;
    const normalized = value.includes("://") ? value : `https://${value}`;
    const origin = toOrigin(normalized);
    if (origin) allowed.add(origin);
  }

  // The hardcoded canonical domain is a Production fallback only.
  // Development/test must retain the localhost fallback when no URL is set.
  if (!isPreview && process.env.NODE_ENV === "production") {
    const canonicalOrigin = toOrigin(SITE_BASE_URL);
    if (canonicalOrigin) allowed.add(canonicalOrigin);
  }

  if (allowed.size === 0 && process.env.NODE_ENV !== "production") {
    allowed.add("http://localhost:3000");
  }
  return allowed;
}

function originMatches(value: string | null, allowed: Set<string>): boolean {
  const origin = toOrigin(value);
  return origin !== null && allowed.has(origin);
}

function isCloudflareBranchPreviewOrigin(value: string | null): boolean {
  const origin = toOrigin(value);
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    return (
      parsed.protocol === "https:" &&
      /^[a-z0-9][a-z0-9-]*-heavix-preview\\.heavixir\\.workers\\.dev$/.test(
        parsed.hostname.toLowerCase(),
      )
    );
  } catch {
    return false;
  }
}

export function checkCsrf(req: Request): boolean {
  const method = (req.method || "GET").toUpperCase();
  if (SAFE_METHODS.has(method)) return true;
  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");
  if (!origin && !referer) return false;

  const allowed = allowedOrigins();

  // Cloudflare Workers Builds gives each branch Preview a unique hostname,
  // while wrangler.jsonc can only configure the stable canonical Preview URL.
  // Trust the request's own HTTPS origin only inside HEAVIX's dedicated
  // Workers Preview hostname namespace. Never wildcard all workers.dev hosts,
  // and never enable this exception outside Preview.
  if (
    process.env.HEAVIX_ENV?.toLowerCase() === "preview" ||
    process.env.VERCEL_ENV?.toLowerCase() === "preview"
  ) {
    if (isCloudflareBranchPreviewOrigin(toOrigin(req.url))) {
      allowed.add(toOrigin(req.url)!);
    }
  }

  if (allowed.size === 0) return false;
  if (origin && !originMatches(origin, allowed)) return false;
  if (referer && !originMatches(referer, allowed)) return false;
  return true;
}
