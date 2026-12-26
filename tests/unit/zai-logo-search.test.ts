import { afterEach, describe, expect, it, vi } from "vitest";
import { searchZaiLogoCandidates } from "@/lib/zai-logo-search";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Workers-native ZAI logo candidate search", () => {
  it("uses the supported web_search function and returns a safe favicon fallback", async () => {
    vi.stubEnv("AI_PROVIDER", "zai");
    vi.stubEnv("ZAI_BASE_URL", "https://ai.example/v1/");
    vi.stubEnv("ZAI_API_KEY", "test-only-key");

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        results: [{ url: "https://www.caterpillar.com/en.html", title: "Caterpillar official website" }],
      }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const controller = new AbortController();
    const result = await searchZaiLogoCandidates({
      query: "Caterpillar official logo transparent png",
      count: 9,
      signal: controller.signal,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://ai.example/v1/functions/invoke",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          authorization: "Bearer test-only-key",
          "X-Z-AI-From": "Z",
        }),
        body: JSON.stringify({
          function_name: "web_search",
          arguments: {
            query: "Caterpillar official logo transparent png",
            num: 5,
          },
        }),
        signal: controller.signal,
      }),
    );
    expect(result.results).toEqual([{
      original_url: "https://www.google.com/s2/favicons?domain_url=https%3A%2F%2Fwww.caterpillar.com&sz=128",
      caption: "Caterpillar official website",
      source: "www.caterpillar.com",
    }]);
  });

  it("prefers an HTTPS image supplied by the search result", async () => {
    vi.stubEnv("AI_PROVIDER", "zai");
    vi.stubEnv("ZAI_BASE_URL", "https://ai.example/v1");
    vi.stubEnv("ZAI_API_KEY", "test-only-key");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response(JSON.stringify({
        data: { results: [{ url: "https://example.com", image_url: "https://cdn.example/logo.png" }] },
      }), { status: 200 }),
    ));

    const result = await searchZaiLogoCandidates({ query: "Example logo" });
    expect(result.results[0]?.original_url).toBe("https://cdn.example/logo.png");
  });

  it("fails closed when ZAI credentials are missing", async () => {
    vi.stubEnv("AI_PROVIDER", "zai");
    vi.stubEnv("ZAI_BASE_URL", "");
    vi.stubEnv("ZAI_API_KEY", "");

    await expect(searchZaiLogoCandidates({ query: "logo" })).rejects.toThrow(
      "ZAI web search is not configured.",
    );
  });

  it("does not call the ZAI endpoint when another provider is selected", async () => {
    vi.stubEnv("AI_PROVIDER", "openai");
    vi.stubEnv("ZAI_BASE_URL", "https://ai.example/v1");
    vi.stubEnv("ZAI_API_KEY", "test-only-key");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(searchZaiLogoCandidates({ query: "logo" })).rejects.toThrow(
      "ZAI web search is unavailable for the selected AI provider.",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
