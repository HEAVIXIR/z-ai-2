export type ZaiLogoSearchCandidate = {
  original_url: string;
  caption: string;
  source: string;
};

export type ZaiLogoSearchInput = {
  query: string;
  count?: number;
  signal?: AbortSignal;
};

type WebSearchRow = {
  url?: unknown;
  link?: unknown;
  href?: unknown;
  title?: unknown;
  favicon?: unknown;
  image_url?: unknown;
  thumbnail_url?: unknown;
  image?: unknown;
};

function asHttpsUrl(value: unknown, base?: string): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value, base);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * ZAI's supported web_search function is used instead of the OpenAI-style
 * images/search endpoint, which is not consistently available across ZAI
 * compatible gateways. We return explicit image URLs when supplied by the
 * search result, otherwise a domain favicon as a reviewable fallback.
 *
 * Uses Workers-native fetch and avoids importing the Node SDK in this route.
 */
export async function searchZaiLogoCandidates(
  input: ZaiLogoSearchInput,
): Promise<{ results: ZaiLogoSearchCandidate[] }> {
  const provider = (process.env.AI_PROVIDER || "zai").trim().toLowerCase();
  if (provider !== "zai") {
    throw new Error("ZAI web search is unavailable for the selected AI provider.");
  }

  const baseUrl = process.env.ZAI_BASE_URL?.trim().replace(/\/+$/, "");
  const apiKey = process.env.ZAI_API_KEY?.trim();
  if (!baseUrl || !apiKey) {
    throw new Error("ZAI web search is not configured.");
  }

  const query = input.query.trim().slice(0, 200);
  if (!query) throw new Error("A search query is required.");

  const count = Math.min(5, Math.max(1, Math.trunc(input.count ?? 5)));
  const response = await fetch(`${baseUrl}/functions/invoke`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`,
      "X-Z-AI-From": "Z",
    },
    body: JSON.stringify({
      function_name: "web_search",
      arguments: { query, num: count },
    }),
    signal: input.signal,
  });

  if (!response.ok) {
    throw new Error(`ZAI web search returned HTTP ${response.status}.`);
  }

  const payload = await response.json() as {
    results?: WebSearchRow[];
    data?: { results?: WebSearchRow[] };
    items?: WebSearchRow[];
  } | WebSearchRow[];
  const rows = Array.isArray(payload)
    ? payload
    : Array.isArray(payload.results)
      ? payload.results
      : Array.isArray(payload.data?.results)
        ? payload.data.results
        : Array.isArray(payload.items)
          ? payload.items
          : [];

  const seen = new Set<string>();
  const results: ZaiLogoSearchCandidate[] = [];
  for (const row of rows) {
    const pageUrl = asHttpsUrl(row.url ?? row.link ?? row.href);
    if (!pageUrl) continue;
    const page = new URL(pageUrl);
    const imageValue =
      row.image_url ??
      row.thumbnail_url ??
      (typeof row.image === "string" ? row.image : undefined) ??
      row.favicon;
    const imageUrl =
      asHttpsUrl(imageValue, page.origin) ??
      `https://www.google.com/s2/favicons?domain_url=${encodeURIComponent(page.origin)}&sz=128`;
    if (seen.has(imageUrl)) continue;
    seen.add(imageUrl);
    results.push({
      original_url: imageUrl,
      caption: typeof row.title === "string" && row.title.trim()
        ? row.title.trim().slice(0, 180)
        : page.hostname,
      source: page.hostname,
    });
    if (results.length >= count) break;
  }

  return { results };
}
