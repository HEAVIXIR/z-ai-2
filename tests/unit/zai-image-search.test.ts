import { afterEach, describe, expect, it, vi } from "vitest";
import { searchZaiImages } from "@/lib/zai-image-search";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Workers-native ZAI image search", () => {
  it("uses a bounded fetch request without loading the Node SDK", async () => {
    vi.stubEnv("AI_PROVIDER", "zai");
    vi.stubEnv("ZAI_BASE_URL", "https://ai.example/v1/");
    vi.stubEnv("ZAI_API_KEY", "test-only-key");

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ results: [{ original_url: "https://cdn.example/logo.png" }] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const controller = new AbortController();
    const result = await searchZaiImages({
      query: "Caterpillar official logo",
      count: 9,
      rank: true,
      signal: controller.signal,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://ai.example/v1/images/search",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          authorization: "Bearer test-only-key",
          "X-Z-AI-From": "Z",
        }),
        body: JSON.stringify({
          query: "Caterpillar official logo",
          count: 5,
          rank: true,
        }),
        signal: controller.signal,
      }),
    );
    expect(result.results).toHaveLength(1);
  });

  it("fails closed when ZAI credentials are missing", async () => {
    vi.stubEnv("AI_PROVIDER", "zai");
    vi.stubEnv("ZAI_BASE_URL", "");
    vi.stubEnv("ZAI_API_KEY", "");

    await expect(searchZaiImages({ query: "logo" })).rejects.toThrow(
      "ZAI image search is not configured.",
    );
  });

  it("does not call the ZAI endpoint when another provider is selected", async () => {
    vi.stubEnv("AI_PROVIDER", "openai");
    vi.stubEnv("ZAI_BASE_URL", "https://ai.example/v1");
    vi.stubEnv("ZAI_API_KEY", "test-only-key");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(searchZaiImages({ query: "logo" })).rejects.toThrow(
      "ZAI image search is unavailable for the selected AI provider.",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
