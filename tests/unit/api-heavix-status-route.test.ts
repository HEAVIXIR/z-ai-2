import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({
  getCurrentUser: vi.fn(async () => ({ id: "admin-user" })),
}));
vi.mock("@/lib/authorization", () => ({
  isAdmin: vi.fn(async () => true),
}));

type FetchMock = typeof globalThis.fetch & { mock: { calls: unknown[] } };

function mockJSON(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function mockPR(number: number): Record<string, unknown> {
  return {
    number,
    title: `PR #${number}`,
    state: "open",
    draft: [619, 618, 617, 616, 615, 614, 611, 608, 607, 606, 605, 340].includes(number),
    merged: false,
    head: { sha: `sha-${number}` },
    mergeable_state: "clean",
    user: { login: "HEAVIXIR" },
    updated_at: "2026-12-10T09:00:00Z",
    html_url: `https://github.com/HEAVIXIR/z-ai-2/pull/${number}`,
    body: "Test PR",
    additions: 10,
    deletions: 5,
    changed_files: 2,
    commits: 1,
  };
}

function successFetch(): FetchMock {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = input.toString();
    if (url.includes("/user")) return mockJSON({ login: "HEAVIXIR", type: "User" });
    if (url.includes("/branches/")) {
      return mockJSON({ commit: { sha: "abc123", commit: { message: "test commit", author: { date: "2026-12-10T09:00:00Z" } } } });
    }
    const prMatch = url.match(/\/pulls\/(\d+)$/);
    if (prMatch) return mockJSON(mockPR(Number(prMatch[1])));
    if (url.includes("/reviews")) return mockJSON([]);
    if (url.includes("/check-runs")) return mockJSON({ check_runs: [] });
    return mockJSON({});
  }) as unknown as FetchMock;
}

function publicFetch(): typeof globalThis.fetch {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = input.toString();
    if (url.includes("/branches/")) {
      return mockJSON({ commit: { sha: "public-head", commit: { message: "public preview", author: { date: "2026-12-10T09:00:00Z" } } } });
    }
    if (url.includes("/pulls?state=open")) {
      return mockJSON([619, 618, 617, 616, 615, 614, 611, 608, 607, 606, 605, 376, 363, 366, 340].map(mockPR));
    }
    return mockJSON({}, 404);
  }) as typeof globalThis.fetch;
}

describe("/api/heavix/status", () => {
  let originalFetch: typeof globalThis.fetch;
  let originalToken: string | undefined;

  beforeEach(async () => {
    originalFetch = globalThis.fetch;
    originalToken = process.env.HEAVIX_GITHUB_TOKEN;
    process.env.HEAVIX_GITHUB_TOKEN = "test-token-12345";
    vi.resetModules();
    const auth = await import("@/lib/auth");
    const authorization = await import("@/lib/authorization");
    vi.mocked(auth.getCurrentUser).mockResolvedValue({ id: "admin-user" } as Awaited<ReturnType<typeof auth.getCurrentUser>>);
    vi.mocked(authorization.isAdmin).mockResolvedValue(true);
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalToken === undefined) delete process.env.HEAVIX_GITHUB_TOKEN;
    else process.env.HEAVIX_GITHUB_TOKEN = originalToken;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("returns fresh data on cold cache and distinct PR identities", async () => {
    globalThis.fetch = successFetch();
    const { GET } = await import("@/app/api/heavix/status/route");
    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(data.cached).toBe(false);
    expect(data.stale).toBe(false);
    expect(data.tokenIdentity.login).toBe("HEAVIXIR");
    expect(data.canonical.integrationHead).toBe("abc123");
    expect(data.prs.map((pr: { number: number }) => pr.number)).toEqual([619, 618, 617, 616, 615, 614, 611, 608, 607, 606, 605, 376, 363, 366, 340]);
  });

  it("returns cached data within TTL without additional GitHub calls", async () => {
    const fetchMock = successFetch();
    globalThis.fetch = fetchMock;
    const { GET } = await import("@/app/api/heavix/status/route");
    await GET();
    const callsAfterCold = fetchMock.mock.calls.length;
    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.cached).toBe(true);
    expect(data.stale).toBe(false);
    expect(fetchMock.mock.calls.length).toBe(callsAfterCold);
  });

  it("uses safe public mode when the token is missing", async () => {
    delete process.env.HEAVIX_GITHUB_TOKEN;
    globalThis.fetch = publicFetch();
    const { GET } = await import("@/app/api/heavix/status/route");
    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.tokenIdentity).toBeNull();
    expect(data.prs).toHaveLength(11);
    expect(data.prs[0].checkRuns).toEqual([]);
    expect(data.warnings.join(" ")).toContain("not configured");
  });

  it("rejects unauthenticated callers before reading GitHub data", async () => {
    const auth = await import("@/lib/auth");
    vi.mocked(auth.getCurrentUser).mockResolvedValue(null);
    const fetchMock = successFetch();
    globalThis.fetch = fetchMock;
    const { GET } = await import("@/app/api/heavix/status/route");
    const response = await GET();

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects non-admin callers", async () => {
    const authorization = await import("@/lib/authorization");
    vi.mocked(authorization.isAdmin).mockResolvedValue(false);
    const fetchMock = successFetch();
    globalThis.fetch = fetchMock;
    const { GET } = await import("@/app/api/heavix/status/route");
    const response = await GET();

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("falls back to public mode when the configured token is rejected", async () => {
    let branchCalls = 0;
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = input.toString();
      if (url.includes("/branches/")) {
        branchCalls += 1;
        if (branchCalls === 1) return mockJSON({ message: "bad token" }, 401);
        return mockJSON({ commit: { sha: "public-head", commit: { message: "public fallback", author: { date: "2026-12-10" } } } });
      }
      if (url.includes("/user")) return mockJSON({ message: "bad token" }, 401);
      if (url.includes("/pulls?state=open")) return mockJSON([619, 618, 617, 616, 615, 614, 611, 608, 607, 606, 605, 376, 363, 366, 340].map(mockPR));
      return mockJSON({}, 404);
    }) as typeof globalThis.fetch;
    const { GET } = await import("@/app/api/heavix/status/route");
    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.tokenIdentity).toBeNull();
    expect(data.canonical.integrationHead).toBe("public-head");
    expect(data.warnings.join(" ")).toContain("could not be authenticated");
  });

  it("returns stale data with warning when GitHub is unavailable", async () => {
    vi.useFakeTimers();
    const start = Date.now();
    vi.setSystemTime(start);
    globalThis.fetch = successFetch();
    const { GET } = await import("@/app/api/heavix/status/route");
    await GET();
    vi.setSystemTime(start + 301_000);
    globalThis.fetch = vi.fn(async () => { throw new Error("Network error"); }) as typeof globalThis.fetch;
    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.stale).toBe(true);
    expect(data.warning).toContain("failed");
    expect(Number.parseInt(data.cacheAge, 10)).toBeGreaterThanOrEqual(301);
  });

  it.each([403, 429])("returns stale data when GitHub responds with %i", async (status) => {
    vi.useFakeTimers();
    const start = Date.now();
    vi.setSystemTime(start);
    globalThis.fetch = successFetch();
    const { GET } = await import("@/app/api/heavix/status/route");
    await GET();
    vi.setSystemTime(start + 301_000);
    globalThis.fetch = vi.fn(async () => mockJSON({ message: "rate limited" }, status)) as typeof globalThis.fetch;
    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.stale).toBe(true);
    expect(data.warning).toContain("failed");
  });

  it("marks partial review/check failures instead of silently reporting empty arrays", async () => {
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = input.toString();
      if (url.includes("/user")) return mockJSON({ login: "HEAVIXIR", type: "User" });
      if (url.includes("/branches/")) return mockJSON({ commit: { sha: "abc123", commit: { message: "test", author: { date: "2026-12-10" } } } });
      const prMatch = url.match(/\/pulls\/(\d+)$/);
      if (prMatch) return mockJSON(mockPR(Number(prMatch[1])));
      if (url.includes("/reviews")) return mockJSON({ message: "unavailable" }, 500);
      if (url.includes("/check-runs")) return mockJSON({ message: "rate limited" }, 429);
      return mockJSON({});
    }) as typeof globalThis.fetch;
    const { GET } = await import("@/app/api/heavix/status/route");
    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.prs[0].warnings).toContain("Review details are temporarily unavailable.");
    expect(data.prs[0].warnings).toContain("CI check details are temporarily unavailable.");
  });

  it("refuses stale data older than 24 hours", async () => {
    vi.useFakeTimers();
    const start = Date.now();
    vi.setSystemTime(start);
    globalThis.fetch = successFetch();
    const { GET } = await import("@/app/api/heavix/status/route");
    await GET();
    vi.setSystemTime(start + 24 * 60 * 60 * 1000 + 1);
    globalThis.fetch = vi.fn(async () => mockJSON({ message: "rate limited" }, 429)) as typeof globalThis.fetch;
    const response = await GET();
    const data = await response.json();

    expect(response.status).toBe(503);
    expect(data.error).toContain("24-hour");
  });

  it("deduplicates concurrent requests and never returns a negative cache age", async () => {
    globalThis.fetch = successFetch();
    const { GET } = await import("@/app/api/heavix/status/route");
    const [first, second] = await Promise.all([GET(), GET()]);
    const firstData = await first.json();
    const secondData = await second.json();

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    const results = [firstData, secondData];
    expect(results.filter((item) => item.cached === false)).toHaveLength(1);
    expect(results.filter((item) => item.deduplicated === true)).toHaveLength(1);
    for (const item of results) {
      expect(Number.parseInt(item.cacheAge, 10)).toBeGreaterThanOrEqual(0);
    }
  });
});
