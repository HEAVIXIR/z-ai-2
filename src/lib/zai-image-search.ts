export type ZaiImageSearchResult = {
  results?: Array<{
    original_url?: string;
    url?: string;
    caption?: string;
    title?: string;
    source?: string;
    host?: string;
  }>;
};

export type ZaiImageSearchInput = {
  query: string;
  count?: number;
  rank?: boolean;
  signal?: AbortSignal;
};

/**
 * Call ZAI image search with the Workers-native fetch API.
 *
 * Avoid importing z-ai-web-dev-sdk in this route: its Node compatibility
 * surface adds unnecessary module/CPU work to the Cloudflare Free Worker.
 * The request contract mirrors the SDK operation (POST /images/search).
 */
export async function searchZaiImages(
  input: ZaiImageSearchInput,
): Promise<ZaiImageSearchResult> {
  const provider = (process.env.AI_PROVIDER || "zai").trim().toLowerCase();
  if (provider !== "zai") {
    throw new Error("ZAI image search is unavailable for the selected AI provider.");
  }

  const baseUrl = process.env.ZAI_BASE_URL?.trim().replace(/\\/+$/, "");
  const apiKey = process.env.ZAI_API_KEY?.trim();
  if (!baseUrl || !apiKey) {
    throw new Error("ZAI image search is not configured.");
  }

  const query = input.query.trim().slice(0, 200);
  if (!query) throw new Error("A search query is required.");

  const count = Math.min(5, Math.max(1, Math.trunc(input.count ?? 5)));
  const response = await fetch(`${baseUrl}/images/search`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
      "X-Z-AI-From": "Z",
    },
    body: JSON.stringify({ query, count, rank: input.rank ?? true }),
    signal: input.signal,
  });

  if (!response.ok) {
    throw new Error(`ZAI image search returned HTTP ${response.status}.`);
  }

  const payload = await response.json() as ZaiImageSearchResult;
  return {
    results: Array.isArray(payload?.results) ? payload.results.slice(0, count) : [],
  };
}
