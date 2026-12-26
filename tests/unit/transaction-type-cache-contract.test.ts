import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (relativePath: string) =>
  readFileSync(path.join(process.cwd(), relativePath), "utf8");

describe("active transaction type read cache contract", () => {
  it("uses a shared bounded Next data cache backed by configured Preview storage", () => {
    const cache = read("src/lib/transaction-type-cache.ts");
    const openNext = read("open-next.config.ts");
    const wrangler = read("wrangler.jsonc");
    expect(cache).toContain("unstable_cache(");
    expect(cache).toContain("{ revalidate: 300, tags: [ACTIVE_TRANSACTION_TYPES_CACHE_TAG] }");
    expect(cache).toContain("where: { active: true }");
    expect(cache).toContain('orderBy: [{ sortOrder: "asc" }, { nameFa: "asc" }]');
    expect(cache).toContain("return readActiveTransactionTypes();");
    expect(cache).not.toContain("CACHE_TTL_MS");
    expect(cache).not.toContain("inFlight");
    expect(openNext).toContain("incrementalCache: kvIncrementalCache");
    expect(openNext).toContain("tagCache: d1NextTagCache");
    expect(openNext).toContain("queue: memoryQueue");
    expect(wrangler).toContain('"binding": "NEXT_INC_CACHE_KV"');
    expect(wrangler).toContain('"binding": "NEXT_TAG_CACHE_D1"');
    expect(wrangler).toContain('"binding": "WORKER_SELF_REFERENCE"');
    expect(wrangler).toContain('"database_name": "heavix-preview-next-tags"');
  });

  it("invalidates the shared cache after create, update and delete mutations", () => {
    const cache = read("src/lib/transaction-type-cache.ts");
    const collectionRoute = read("src/app/api/transaction-types/route.ts");
    const itemRoute = read("src/app/api/transaction-types/[id]/route.ts");
    expect(cache).toContain("revalidateTag(ACTIVE_TRANSACTION_TYPES_CACHE_TAG");
    expect(collectionRoute).toContain("invalidateActiveTransactionTypesCache()");
    expect(itemRoute.match(/invalidateActiveTransactionTypesCache\(\)/g)).toHaveLength(2);
  });

  it("preserves the public response shape and enables short-lived edge caching", () => {
    const route = read("src/app/api/transaction-types/route.ts");
    expect(route).toContain("{ types }");
    expect(route).toContain('"Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300"');
  });
});
