import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * HEAVIX Status Endpoint — Monitors integration branch and tracked PRs.
 *
 * Security: GitHub token read from HEAVIX_GITHUB_TOKEN environment variable.
 * No local file dependency.
 *
 * Performance: 5-minute cache with in-flight promise deduplication (cache
 * stampede prevention). Stale data served on GitHub API errors.
 */

// Secure token from environment variable — no local file reading
function getGitHubToken(): string | null {
  const token = process.env.HEAVIX_GITHUB_TOKEN;
  if (!token || token.length < 10) return null;
  return token;
}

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

/**
 * Fetch a single PR with per-source error handling.
 * Returns null if the fetch fails — caller filters nulls.
 */
async function fetchPR(prNumber: number, token: string): Promise<PRStatus | null> {
  const headers: Record<string, string> = {
    Authorization: `token ${token}`,
    Accept: "application/vnd.github+json",
  };

  try {
    const prRes = await fetch(
      `https://api.github.com/repos/HEAVIXIR/z-ai-2/pulls/${prNumber}`,
      { headers },
    );
    if (!prRes.ok) {
      console.error(`[heavix-status] PR #${prNumber} fetch failed: HTTP ${prRes.status}`);
      return null;
    }
    const pr = await prRes.json();

    // Fetch reviews and check-runs in parallel; tolerate per-source failures
    const [reviewsRes, checksRes] = await Promise.all([
      fetch(`https://api.github.com/repos/HEAVIXIR/z-ai-2/pulls/${prNumber}/reviews`, { headers }),
      fetch(`https://api.github.com/repos/HEAVIXIR/z-ai-2/commits/${pr.head?.sha}/check-runs`, { headers }),
    ]);

    const reviews = reviewsRes.ok ? await reviewsRes.json() : [];
    const checks = checksRes.ok ? await checksRes.json() : {};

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
  } catch (error) {
    console.error(`[heavix-status] PR #${prNumber} error:`, error);
    return null;
  }
}

// --- Cache with stampede prevention and stale-while-error ---

type CachedData = {
  data: unknown;
  ts: number;
};

let cachedResponse: CachedData | null = null;
let inflightPromise: Promise<CachedData | null> | null = null;
const RESPONSE_CACHE_TTL_MS = 300_000; // 5 minutes

// Current tracked PRs (updated 2026-12-10)
const TRACKED_PRS = [606, 605, 376, 363, 366];
const INTEGRATION_BRANCH = "integration/preview-readiness-workerd-2026-11-15";

async function fetchFreshData(token: string): Promise<CachedData | null> {
  const headers: Record<string, string> = {
    Authorization: `token ${token}`,
    Accept: "application/vnd.github+json",
  };

  try {
    const [userRes, branchRes] = await Promise.all([
      fetch("https://api.github.com/user", { headers }),
      fetch(
        `https://api.github.com/repos/HEAVIXIR/z-ai-2/branches/${encodeURIComponent(INTEGRATION_BRANCH)}`,
        { headers },
      ),
    ]);

    if (!userRes.ok || !branchRes.ok) {
      console.error(
        `[heavix-status] Base fetch failed: user=${userRes.status}, branch=${branchRes.status}`,
      );
      return null;
    }

    const user = await userRes.json();
    const branch = await branchRes.json();

    // Fetch tracked PRs in parallel (5 PRs × 3 calls each = 15 + 2 base = 17 total)
    const prs = await Promise.all(TRACKED_PRS.map((n) => fetchPR(n, token)));
    const validPRs = prs.filter((p): p is PRStatus => p !== null);

    const responseData = {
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
      // Note: module-level cache is per-isolate only, not shared across Worker instances
      cacheNote: "In-memory cache is isolate-local; not a global cross-Worker cache.",
    };

    return { data: responseData, ts: Date.now() };
  } catch (error) {
    console.error("[heavix-status] Fresh data fetch error:", error);
    return null;
  }
}

export async function GET() {
  const now = Date.now();

  // 1. Return fresh cached response if within TTL
  if (cachedResponse && now - cachedResponse.ts < RESPONSE_CACHE_TTL_MS) {
    return NextResponse.json({
      ...cachedResponse.data,
      cached: true,
      stale: false,
      cacheAge: Math.round((now - cachedResponse.ts) / 1000) + "s",
      lastUpdated: new Date(cachedResponse.ts).toISOString(),
    });
  }

  const token = getGitHubToken();
  if (!token) {
    // No token: return stale data if available, otherwise 503
    if (cachedResponse) {
      return NextResponse.json({
        ...cachedResponse.data,
        cached: true,
        stale: true,
        cacheAge: Math.round((now - cachedResponse.ts) / 1000) + "s",
        lastUpdated: new Date(cachedResponse.ts).toISOString(),
        warning: "HEAVIX_GITHUB_TOKEN not configured. Showing last cached data.",
      });
    }
    return NextResponse.json(
      { error: "GitHub token not configured. Set HEAVIX_GITHUB_TOKEN environment variable." },
      { status: 503 },
    );
  }

  // 2. Cache stampede prevention: if a fetch is in-flight, wait for it
  if (inflightPromise) {
    const result = await inflightPromise;
    if (result) {
      return NextResponse.json({
        ...result.data,
        cached: true,
        stale: false,
        cacheAge: Math.round((now - result.ts) / 1000) + "s",
        lastUpdated: new Date(result.ts).toISOString(),
        deduplicated: true,
      });
    }
  }

  // 3. Start a new fetch
  inflightPromise = fetchFreshData(token);

  try {
    const result = await inflightPromise;

    if (result) {
      // Success: update cache and return fresh data
      cachedResponse = result;
      return NextResponse.json({
        ...result.data,
        cached: false,
        stale: false,
        cacheAge: "0s",
        lastUpdated: new Date(result.ts).toISOString(),
      });
    } else {
      // Fetch failed: return stale data with stale marker (stale-while-error)
      if (cachedResponse) {
        return NextResponse.json({
          ...cachedResponse.data,
          cached: true,
          stale: true,
          cacheAge: Math.round((now - cachedResponse.ts) / 1000) + "s",
          lastUpdated: new Date(cachedResponse.ts).toISOString(),
          warning: "GitHub API request failed. Showing last cached data.",
        });
      }
      // No cached data available
      return NextResponse.json(
        { error: "GitHub API request failed and no cached data available." },
        { status: 503 },
      );
    }
  } finally {
    inflightPromise = null;
  }
}
