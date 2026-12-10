import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * HEAVIX Status Endpoint v3 — Monitors integration branch and tracked PRs.
 *
 * Security: GitHub token from HEAVIX_GITHUB_TOKEN env var. No local file.
 * Performance: 5-min cache + in-flight promise dedup (stampede prevention).
 * Reliability: 8s timeout per GitHub request, 403/429 rate-limit detection,
 *   stale-while-error fallback. Failed in-flight promise does NOT trigger
 *   a new fetch (prevents stampede on error).
 * Types: StatusResponseData is explicitly typed (no `unknown` spread).
 */

// --- Configuration ---
const RESPONSE_CACHE_TTL_MS = 300_000; // 5 minutes
const GITHUB_API_TIMEOUT_MS = 8_000; // 8 seconds per request
const TRACKED_PRS = [606, 605, 376, 363, 366];
const INTEGRATION_BRANCH = "integration/preview-readiness-workerd-2026-11-15";
const GITHUB_API_BASE = "https://api.github.com/repos/HEAVIXIR/z-ai-2";

// --- Types ---

interface CheckRun {
  name: string;
  status: string;
  conclusion: string | null;
  html_url: string;
}

interface PRStatus {
  number: number;
  title: string;
  state: string;
  draft: boolean;
  merged: boolean;
  headSha: string;
  mergeableState: string;
  author: string;
  updatedAt: string;
  url: string;
  body: string;
  additions: number;
  deletions: number;
  changedFiles: number;
  commits: number;
  checkRuns: CheckRun[];
  reviews: Array<{
    user: string;
    state: string;
    submittedAt: string | null;
    body: string;
  }>;
}

export interface StatusResponseData {
  timestamp: string;
  tokenIdentity: { login: string; type: string };
  canonical: {
    integrationBranch: string;
    integrationHead: string;
    integrationCommitMessage: string;
    integrationDate: string;
    repoUrl: string;
  };
  trackedPRs: number[];
  prs: PRStatus[];
  prCount: number;
  cacheNote: string;
}

interface CachedData {
  data: StatusResponseData;
  ts: number;
}

// --- Token ---

function getGitHubToken(): string | null {
  const token = process.env.HEAVIX_GITHUB_TOKEN;
  if (!token || token.length < 10) return null;
  return token;
}

// --- GitHub fetch with timeout and rate-limit handling (Issue C) ---

async function githubFetch(
  url: string,
  headers: Record<string, string>,
): Promise<Response | null> {
  try {
    const res = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(GITHUB_API_TIMEOUT_MS),
    });
    if (res.status === 403 || res.status === 429) {
      console.error(`[heavix-status] GitHub rate limited (${res.status}): ${url}`);
      return null;
    }
    return res;
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      console.error(`[heavix-status] Timeout (${GITHUB_API_TIMEOUT_MS}ms): ${url}`);
    } else {
      console.error(`[heavix-status] Fetch error: ${url}`, error);
    }
    return null;
  }
}

// --- PR fetcher with per-source error handling ---

async function fetchPR(prNumber: number, token: string): Promise<PRStatus | null> {
  const headers: Record<string, string> = {
    Authorization: `token ${token}`,
    Accept: "application/vnd.github+json",
  };

  const prRes = await githubFetch(`${GITHUB_API_BASE}/pulls/${prNumber}`, headers);
  if (!prRes || !prRes.ok) {
    if (prRes) console.error(`[heavix-status] PR #${prNumber}: HTTP ${prRes.status}`);
    return null;
  }
  const pr = await prRes.json();

  const [reviewsRes, checksRes] = await Promise.all([
    githubFetch(`${GITHUB_API_BASE}/pulls/${prNumber}/reviews`, headers),
    githubFetch(`${GITHUB_API_BASE}/commits/${pr.head?.sha}/check-runs`, headers),
  ]);

  const reviews = reviewsRes?.ok ? await reviewsRes.json() : [];
  const checks = checksRes?.ok ? await checksRes.json() : {};

  const reviewsArr = Array.isArray(reviews) ? reviews : [];
  const checksArr = Array.isArray(checks?.check_runs) ? checks.check_runs : [];

  return {
    number: pr.number,
    title: pr.title,
    state: pr.state,
    draft: pr.draft,
    merged: pr.merged,
    headSha: pr.head?.sha ?? "",
    mergeableState: pr.mergeable_state ?? "unknown",
    author: pr.user?.login ?? "unknown",
    updatedAt: pr.updated_at ?? "",
    url: pr.html_url,
    body: (pr.body ?? "").slice(0, 400),
    additions: pr.additions ?? 0,
    deletions: pr.deletions ?? 0,
    changedFiles: pr.changed_files ?? 0,
    commits: pr.commits ?? 0,
    checkRuns: checksArr.map((c: CheckRun) => ({
      name: c.name,
      status: c.status,
      conclusion: c.conclusion,
      html_url: c.html_url,
    })),
    reviews: reviewsArr.map((r: { user?: { login?: string }; state: string; submitted_at: string | null; body?: string }) => ({
      user: r.user?.login ?? "unknown",
      state: r.state,
      submittedAt: r.submitted_at,
      body: (r.body ?? "").slice(0, 200),
    })),
  };
}

// --- Fresh data fetcher ---

async function fetchFreshData(token: string): Promise<CachedData | null> {
  const headers: Record<string, string> = {
    Authorization: `token ${token}`,
    Accept: "application/vnd.github+json",
  };

  try {
    const [userRes, branchRes] = await Promise.all([
      githubFetch("https://api.github.com/user", headers),
      githubFetch(
        `${GITHUB_API_BASE}/branches/${encodeURIComponent(INTEGRATION_BRANCH)}`,
        headers,
      ),
    ]);

    if (!userRes || !userRes.ok || !branchRes || !branchRes.ok) {
      console.error(
        `[heavix-status] Base fetch failed: user=${userRes?.status ?? "null"}, branch=${branchRes?.status ?? "null"}`,
      );
      return null;
    }

    const user = await userRes.json();
    const branch = await branchRes.json();

    const prs = await Promise.all(TRACKED_PRS.map((n) => fetchPR(n, token)));
    const validPRs = prs.filter((p): p is PRStatus => p !== null);

    const responseData: StatusResponseData = {
      timestamp: new Date().toISOString(),
      tokenIdentity: {
        login: user.login,
        type: user.type,
      },
      canonical: {
        integrationBranch: INTEGRATION_BRANCH,
        integrationHead: branch.commit?.sha ?? "unknown",
        integrationCommitMessage: branch.commit?.commit?.message?.slice(0, 100) ?? "",
        integrationDate: branch.commit?.commit?.author?.date ?? "",
        repoUrl: "https://github.com/HEAVIXIR/z-ai-2",
      },
      trackedPRs: TRACKED_PRS,
      prs: validPRs,
      prCount: validPRs.length,
      cacheNote: "In-memory cache is isolate-local; not a global cross-Worker cache.",
    };

    return { data: responseData, ts: Date.now() };
  } catch (error) {
    console.error("[heavix-status] Fresh data fetch error:", error);
    return null;
  }
}

// --- Cache state (module-level, isolate-local) ---

let cachedResponse: CachedData | null = null;
let inflightPromise: Promise<CachedData | null> | null = null;

// --- Response helpers (typed, no `unknown` spread — Issue B) ---

function freshResponse(data: CachedData): NextResponse {
  return NextResponse.json({
    ...data.data,
    cached: false,
    stale: false,
    cacheAge: "0s",
    lastUpdated: new Date(data.ts).toISOString(),
  });
}

function cachedFreshResponse(data: CachedData, now: number): NextResponse {
  return NextResponse.json({
    ...data.data,
    cached: true,
    stale: false,
    cacheAge: Math.round((now - data.ts) / 1000) + "s",
    lastUpdated: new Date(data.ts).toISOString(),
  });
}

function staleResponse(data: CachedData, now: number, warning: string): NextResponse {
  return NextResponse.json({
    ...data.data,
    cached: true,
    stale: true,
    cacheAge: Math.round((now - data.ts) / 1000) + "s",
    lastUpdated: new Date(data.ts).toISOString(),
    warning,
  });
}

function deduplicatedResponse(data: CachedData, now: number): NextResponse {
  return NextResponse.json({
    ...data.data,
    cached: true,
    stale: false,
    cacheAge: Math.round((now - data.ts) / 1000) + "s",
    lastUpdated: new Date(data.ts).toISOString(),
    deduplicated: true,
  });
}

function noCacheErrorResponse(message: string): NextResponse {
  return NextResponse.json({ error: message }, { status: 503 });
}

// --- Main handler ---

export async function GET(): Promise<NextResponse> {
  const now = Date.now();

  // 1. Return fresh cached response if within TTL
  if (cachedResponse && now - cachedResponse.ts < RESPONSE_CACHE_TTL_MS) {
    return cachedFreshResponse(cachedResponse, now);
  }

  const token = getGitHubToken();
  if (!token) {
    if (cachedResponse) {
      return staleResponse(
        cachedResponse,
        now,
        "HEAVIX_GITHUB_TOKEN not configured. Showing last cached data.",
      );
    }
    return noCacheErrorResponse(
      "GitHub token not configured. Set HEAVIX_GITHUB_TOKEN environment variable.",
    );
  }

  // 2. Cache stampede prevention: if a fetch is in-flight, wait for it
  if (inflightPromise) {
    const result = await inflightPromise;
    if (result) {
      return deduplicatedResponse(result, now);
    }
    // Issue A fix: In-flight fetch FAILED — do NOT fall through to start
    // a new fetch. Return stale data or 503. The next request will retry
    // after inflightPromise is cleared in the original caller's finally.
    if (cachedResponse) {
      return staleResponse(
        cachedResponse,
        now,
        "In-flight GitHub fetch failed. Showing last cached data.",
      );
    }
    return noCacheErrorResponse(
      "GitHub API request failed and no cached data available.",
    );
  }

  // 3. No in-flight promise — start a new fetch
  inflightPromise = fetchFreshData(token);

  try {
    const result = await inflightPromise;

    if (result) {
      cachedResponse = result;
      return freshResponse(result);
    } else {
      if (cachedResponse) {
        return staleResponse(
          cachedResponse,
          now,
          "GitHub API request failed. Showing last cached data.",
        );
      }
      return noCacheErrorResponse(
        "GitHub API request failed and no cached data available.",
      );
    }
  } finally {
    inflightPromise = null;
  }
}
