import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/authorization";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RESPONSE_CACHE_TTL_MS = 300_000;
const MAX_STALE_AGE_MS = 24 * 60 * 60 * 1000;
const GITHUB_API_TIMEOUT_MS = 8_000;
const PRIVATE_NO_STORE_HEADERS = { "Cache-Control": "private, no-store, max-age=0" };
const TRACKED_PRS = [619, 618, 617, 616, 615, 614, 611, 608, 607, 606, 605, 376, 363, 366, 340] as const;
const INTEGRATION_BRANCH = "integration/preview-readiness-workerd-2026-11-15";
const GITHUB_API_BASE = "https://api.github.com/repos/HEAVIXIR/z-ai-2";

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
  warnings: string[];
}

export interface StatusResponseData {
  timestamp: string;
  tokenIdentity: { login: string; type: string } | null;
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
  warnings: string[];
  cacheNote: string;
}

interface CachedData {
  data: StatusResponseData;
  ts: number;
}

interface GitHubPull {
  number: number;
  title: string;
  state: string;
  draft?: boolean;
  merged?: boolean;
  merged_at?: string | null;
  head?: { sha?: string };
  mergeable_state?: string;
  user?: { login?: string };
  updated_at?: string;
  html_url?: string;
  body?: string | null;
  additions?: number;
  deletions?: number;
  changed_files?: number;
  commits?: number;
}

let cachedResponse: CachedData | null = null;
let inflightPromise: Promise<CachedData | null> | null = null;

function getGitHubToken(): string | null {
  const token = process.env.HEAVIX_GITHUB_TOKEN?.trim();
  return token && token.length >= 10 ? token : null;
}

function githubHeaders(token: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "HEAVIX-Status-Monitor",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function githubFetch(url: string, headers: Record<string, string>): Promise<Response | null> {
  try {
    const response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(GITHUB_API_TIMEOUT_MS),
    });
    if (response.status === 403 || response.status === 429) {
      console.error(`[heavix-status] GitHub rate limited (${response.status})`);
      return null;
    }
    return response;
  } catch (error) {
    console.error("[heavix-status] GitHub request failed:", error instanceof Error ? error.name : "unknown");
    return null;
  }
}

function toPRStatus(pr: GitHubPull, checkRuns: CheckRun[] = [], reviews: PRStatus["reviews"] = [], warnings: string[] = []): PRStatus {
  return {
    number: pr.number,
    title: pr.title ?? `PR #${pr.number}`,
    state: pr.state ?? "unknown",
    draft: Boolean(pr.draft),
    merged: pr.merged === true || Boolean(pr.merged_at),
    headSha: pr.head?.sha ?? "",
    mergeableState: pr.mergeable_state ?? "unknown",
    author: pr.user?.login ?? "unknown",
    updatedAt: pr.updated_at ?? "",
    url: pr.html_url ?? `https://github.com/HEAVIXIR/z-ai-2/pull/${pr.number}`,
    body: (pr.body ?? "").slice(0, 400),
    additions: pr.additions ?? 0,
    deletions: pr.deletions ?? 0,
    changedFiles: pr.changed_files ?? 0,
    commits: pr.commits ?? 0,
    checkRuns,
    reviews,
    warnings,
  };
}

async function fetchPRWithToken(prNumber: number, headers: Record<string, string>): Promise<PRStatus | null> {
  const prResponse = await githubFetch(`${GITHUB_API_BASE}/pulls/${prNumber}`, headers);
  if (!prResponse?.ok) {
    console.error(`[heavix-status] PR #${prNumber} details unavailable: ${prResponse?.status ?? "network"}`);
    return null;
  }

  const pr = await prResponse.json() as GitHubPull;
  const [reviewsResponse, checksResponse] = await Promise.all([
    githubFetch(`${GITHUB_API_BASE}/pulls/${prNumber}/reviews?per_page=100`, headers),
    pr.head?.sha ? githubFetch(`${GITHUB_API_BASE}/commits/${pr.head.sha}/check-runs?per_page=100`, headers) : Promise.resolve(null),
  ]);

  const warnings: string[] = [];
  let reviews: PRStatus["reviews"] = [];
  let checkRuns: CheckRun[] = [];

  if (reviewsResponse?.ok) {
    const rows = await reviewsResponse.json() as Array<{ user?: { login?: string }; state?: string; submitted_at?: string | null; body?: string }>;
    reviews = rows.map((review) => ({
      user: review.user?.login ?? "unknown",
      state: review.state ?? "unknown",
      submittedAt: review.submitted_at ?? null,
      body: (review.body ?? "").slice(0, 200),
    }));
  } else {
    warnings.push("Review details are temporarily unavailable.");
  }

  if (checksResponse?.ok) {
    const result = await checksResponse.json() as { check_runs?: Array<{ name?: string; status?: string; conclusion?: string | null; html_url?: string }> };
    checkRuns = (result.check_runs ?? []).map((check) => ({
      name: check.name ?? "unknown",
      status: check.status ?? "unknown",
      conclusion: check.conclusion ?? null,
      html_url: check.html_url ?? "",
    }));
  } else {
    warnings.push("CI check details are temporarily unavailable.");
  }

  return toPRStatus(pr, checkRuns, reviews, warnings);
}

async function fetchFreshData(token: string | null): Promise<CachedData | null> {
  try {
    const branchUrl = `${GITHUB_API_BASE}/branches/${encodeURIComponent(INTEGRATION_BRANCH)}`;
    let branchResponse = await githubFetch(branchUrl, githubHeaders(token));
    // A revoked/under-scoped token must not make a public repository status
    // endpoint unavailable. Retry the branch metadata without credentials.
    if (!branchResponse?.ok && token) {
      branchResponse = await githubFetch(branchUrl, githubHeaders(null));
    }
    if (!branchResponse?.ok) return null;

    const branch = await branchResponse.json() as {
      commit?: { sha?: string; commit?: { message?: string; author?: { date?: string } } };
    };

    let tokenIdentity: StatusResponseData["tokenIdentity"] = null;
    let prs: PRStatus[] = [];
    const warnings: string[] = [];

    if (token) {
      const userResponse = await githubFetch("https://api.github.com/user", githubHeaders(token));
      if (userResponse?.ok) {
        const user = await userResponse.json() as { login?: string; type?: string };
        tokenIdentity = { login: user.login ?? "unknown", type: user.type ?? "unknown" };
        const results = await Promise.all(TRACKED_PRS.map((number) => fetchPRWithToken(number, githubHeaders(token))));
        prs = results.filter((item): item is PRStatus => item !== null);
        const missing = TRACKED_PRS.filter((number) => !prs.some((pr) => pr.number === number));
        if (missing.length) warnings.push(`Unable to load PR details for: ${missing.map((n) => `#${n}`).join(", ")}.`);
      } else {
        warnings.push("GitHub token could not be authenticated; public read-only mode was used.");
      }
    }

    if (!tokenIdentity) {
      const pullsResponse = await githubFetch(
        `${GITHUB_API_BASE}/pulls?state=open&per_page=100&sort=updated&direction=desc`,
        githubHeaders(null),
      );
      if (!pullsResponse?.ok) return null;
      const pulls = await pullsResponse.json() as GitHubPull[];
      prs = TRACKED_PRS
        .map((number) => pulls.find((pull) => pull.number === number))
        .filter((pull): pull is GitHubPull => Boolean(pull))
        .map((pull) => toPRStatus(pull, [], [], ["CI checks and reviews are omitted in public rate-limit-safe mode."]));
      const missing = TRACKED_PRS.filter((number) => !prs.some((pr) => pr.number === number));
      if (missing.length) warnings.push(`Tracked PRs not found in the latest public PR list: ${missing.map((n) => `#${n}`).join(", ")}.`);
      if (!token) warnings.push("HEAVIX_GITHUB_TOKEN is not configured; PR metadata is read publicly without review/check details.");
    }

    const data: StatusResponseData = {
      timestamp: new Date().toISOString(),
      tokenIdentity,
      canonical: {
        integrationBranch: INTEGRATION_BRANCH,
        integrationHead: branch.commit?.sha ?? "unknown",
        integrationCommitMessage: branch.commit?.commit?.message?.slice(0, 100) ?? "",
        integrationDate: branch.commit?.commit?.author?.date ?? "",
        repoUrl: "https://github.com/HEAVIXIR/z-ai-2",
      },
      trackedPRs: [...TRACKED_PRS],
      prs,
      prCount: prs.length,
      warnings,
      cacheNote: "In-memory cache is isolate-local; it is not a global cross-Worker cache.",
    };
    return { data, ts: Date.now() };
  } catch (error) {
    console.error("[heavix-status] Fresh data fetch failed:", error instanceof Error ? error.name : "unknown");
    return null;
  }
}

function noCacheErrorResponse(message: string): NextResponse {
  return NextResponse.json({ error: message }, { status: 503, headers: PRIVATE_NO_STORE_HEADERS });
}

function freshResponse(data: CachedData): NextResponse {
  return NextResponse.json({
    ...data.data,
    cached: false,
    stale: false,
    cacheAge: "0s",
    lastUpdated: new Date(data.ts).toISOString(),
  }, { headers: PRIVATE_NO_STORE_HEADERS });
}

function cachedFreshResponse(data: CachedData, now: number): NextResponse {
  return NextResponse.json({
    ...data.data,
    cached: true,
    stale: false,
    cacheAge: Math.max(0, Math.round((now - data.ts) / 1000)) + "s",
    lastUpdated: new Date(data.ts).toISOString(),
  }, { headers: PRIVATE_NO_STORE_HEADERS });
}

function staleResponse(data: CachedData, now: number, warning: string): NextResponse {
  const age = Math.max(0, now - data.ts);
  if (age > MAX_STALE_AGE_MS) {
    return noCacheErrorResponse("Cached GitHub status is older than the 24-hour stale-data limit.");
  }
  return NextResponse.json({
    ...data.data,
    cached: true,
    stale: true,
    cacheAge: Math.round(age / 1000) + "s",
    lastUpdated: new Date(data.ts).toISOString(),
    warning,
  }, { headers: PRIVATE_NO_STORE_HEADERS });
}

function deduplicatedResponse(data: CachedData, now: number): NextResponse {
  return NextResponse.json({
    ...data.data,
    cached: true,
    stale: false,
    cacheAge: Math.max(0, Math.round((now - data.ts) / 1000)) + "s",
    lastUpdated: new Date(data.ts).toISOString(),
    deduplicated: true,
  }, { headers: PRIVATE_NO_STORE_HEADERS });
}

export async function GET(): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: PRIVATE_NO_STORE_HEADERS });
  if (!(await isAdmin(user.id))) return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: PRIVATE_NO_STORE_HEADERS });

  const now = Date.now();
  if (cachedResponse && now - cachedResponse.ts < RESPONSE_CACHE_TTL_MS) {
    return cachedFreshResponse(cachedResponse, now);
  }

  if (inflightPromise) {
    const result = await inflightPromise;
    const completedAt = Date.now();
    if (result) return deduplicatedResponse(result, completedAt);
    if (cachedResponse) return staleResponse(cachedResponse, completedAt, "In-flight GitHub refresh failed; showing last cached data.");
    return noCacheErrorResponse("GitHub status refresh failed and no cached data is available.");
  }

  inflightPromise = fetchFreshData(getGitHubToken());
  try {
    const result = await inflightPromise;
    const completedAt = Date.now();
    if (result) {
      cachedResponse = result;
      return freshResponse(result);
    }
    if (cachedResponse) return staleResponse(cachedResponse, completedAt, "GitHub refresh failed; showing last cached data.");
    return noCacheErrorResponse("GitHub status refresh failed and no cached data is available.");
  } finally {
    inflightPromise = null;
  }
}
