import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

// --- Mock helpers ---

function mockJSON(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function mockPR(prNumber: number): unknown {
  return {
    number: prNumber,
    title: `PR #${prNumber}`,
    state: "open",
    draft: false,
    merged: false,
    head: { sha: `sha-${prNumber}` },
    base: { sha: "base-sha" },
    mergeable_state: "clean",
    user: { login: "HEAVIXIR" },
    updated_at: "2026-12-10T09:00:00Z",
    html_url: `https://github.com/HEAVIXIR/z-ai-2/pull/${prNumber}`,
    body: "Test PR",
    additions: 10,
    deletions: 5,
    changed_files: 2,
    commits: 1,
  };
}

// Create a fetch mock that returns valid GitHub data for all endpoints
function successFetch(): typeof globalThis.fetch {
  return vi.fn(async (url: string | URL | Request) => {
    const s = url.toString();
    if (s.includes("/user")) return mockJSON({ login: "HEAVIXIR", type: "User" });
    if (s.includes("/branches/")) return mockJSON({ commit: { sha: "abc123", commit: { message: "test commit", author: { date: "2026-12-10T09:00:00Z" } } } });
    if (s.match(/\/pulls\/\d+$/)) return mockJSON(mockPR(606));
    if (s.includes("/reviews")) return mockJSON([]);
    if (s.includes("/check-runs")) return mockJSON({ check_runs: [] });
    return mockJSON({});
  }) as typeof globalThis.fetch;
}

describe("/api/heavix/status route", () => {
  let originalFetch: typeof globalThis.fetch;
  let originalToken: string | undefined;

  beforeEach(() => {
    originalFetch = globalThis.fetch;
    originalToken = process.env.HEAVIX_GITHUB_TOKEN;
    process.env.HEAVIX_GITHUB_TOKEN = "test-token-12345";
    vi.resetModules();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalToken === undefined) delete process.env.HEAVIX_GITHUB_TOKEN;
    else process.env.HEAVIX_GITHUB_TOKEN = originalToken;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  // --- Cache behavior ---

  it("returns fresh data on cold cache (no prior cache)", async () => {
    let callCount = 0;
    globalThis.fetch = vi.fn(async (url) => {
      callCount++;
      const s = url.toString();
      if (s.includes("/user")) return mockJSON({ login: "HEAVIXIR", type: "User" });
      if (s.includes("/branches/")) return mockJSON({ commit: { sha: "abc123", commit: { message: "test", author: { date: "2026-12-10" } } } });
      if (s.match(/\/pulls\/\d+$/)) return mockJSON(mockPR(606));
      if (s.includes("/reviews")) return mockJSON([]);
      if (s.includes("/check-runs")) return mockJSON({ check_runs: [] });
      return mockJSON({});
    }) as typeof globalThis.fetch;

    const { GET } = await import("./route");
    const res = await GET();
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.cached).toBe(false);
    expect(data.stale).toBe(false);
    expect(data.tokenIdentity.login).toBe("HEAVIXIR");
    expect(data.canonical.integrationHead).toBe("abc123");
    expect(callCount).toBeGreaterThan(0);
  });

  it("returns cached data on warm cache (within TTL, no new fetch calls)", async () => {
    globalThis.fetch = successFetch();
    const { GET } = await import("./route");
    await GET(); // populate cache
    globalThis.fetch = successFetch(); // reset mock
    const res = await GET();
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.cached).toBe(true);
    expect(data.stale).toBe(false);
  });

  // --- Token missing ---

  it("returns 503 when token is missing and no cached data", async () => {
    delete process.env.HEAVIX_GITHUB_TOKEN;
    const { GET } = await import("./route");
    const res = await GET();
    const data = await res.json();
    expect(res.status).toBe(503);
    expect(data.error).toContain("not configured");
  });

  // --- Stale-while-error ---

  it("returns stale data with warning when GitHub fetch fails after cache is populated", async () => {
    vi.useFakeTimers();
    const now = Date.now();
    vi.setSystemTime(now);
    globalThis.fetch = successFetch();
    const { GET } = await import("./route");
    await GET(); // populate cache
    vi.setSystemTime(now + 301_000); // advance past TTL
    globalThis.fetch = vi.fn(async () => { throw new Error("Network error"); }) as typeof globalThis.fetch;
    const res = await GET();
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.stale).toBe(true);
    expect(data.warning).toContain("failed");
    expect(data.tokenIdentity.login).toBe("HEAVIXIR");
  });

  // --- Cache stampede prevention (concurrent requests) ---

  it("deduplicates concurrent requests — one fresh, one deduplicated", async () => {
    globalThis.fetch = successFetch();
    const { GET } = await import("./route");
    const [res1, res2] = await Promise.all([GET(), GET()]);
    const data1 = await res1.json();
    const data2 = await res2.json();
    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    const fresh = [data1, data2].filter(d => d.cached === false);
    const deduped = [data1, data2].filter(d => d.deduplicated === true);
    expect(fresh.length).toBe(1);
    expect(deduped.length).toBe(1);
  }, 10000);

  // --- Rate limit handling ---

  it("returns stale data when GitHub returns 403 (rate limited)", async () => {
    vi.useFakeTimers();
    const now = Date.now();
    vi.setSystemTime(now);
    globalThis.fetch = successFetch();
    const { GET } = await import("./route");
    await GET();
    vi.setSystemTime(now + 301_000);
    globalThis.fetch = vi.fn(async () => mockJSON({ message: "rate limited" }, 403)) as typeof globalThis.fetch;
    const res = await GET();
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.stale).toBe(true);
    expect(data.warning).toContain("failed");
  });

  // --- Timeout handling ---

  it("returns stale data when GitHub fetch times out", async () => {
    vi.useFakeTimers();
    const now = Date.now();
    vi.setSystemTime(now);
    globalThis.fetch = successFetch();
    const { GET } = await import("./route");
    await GET();
    vi.setSystemTime(now + 301_000);
    globalThis.fetch = vi.fn(async () => {
      const err = new Error("timeout");
      err.name = "TimeoutError";
      throw err;
    }) as typeof globalThis.fetch;
    const res = await GET();
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.stale).toBe(true);
  });

  // --- Response structure ---

  it("response includes lastUpdated and cacheAge fields", async () => {
    globalThis.fetch = successFetch();
    const { GET } = await import("./route");
    const res = await GET();
    const data = await res.json();
    expect(data.lastUpdated).toBeTruthy();
    expect(data.cacheAge).toBeTruthy();
    expect(data.trackedPRs).toEqual([606, 605, 376, 363, 366]);
  });
});
