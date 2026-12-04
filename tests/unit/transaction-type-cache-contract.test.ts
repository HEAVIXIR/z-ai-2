import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (relativePath: string) =>
  readFileSync(path.join(process.cwd(), relativePath), "utf8");

describe("active transaction type read cache contract", () => {
  it("coalesces reads and bounds the isolate-local snapshot lifetime", () => {
    const cache = read("src/lib/transaction-type-cache.ts");
    expect(cache).toContain("const CACHE_TTL_MS = 8_000");
    expect(cache).toContain("if (inFlight?.generation === currentGeneration) return inFlight.promise");
    expect(cache).toContain("where: { active: true }");
    expect(cache).toContain('orderBy: [{ sortOrder: "asc" }, { nameFa: "asc" }]');
    expect(cache).toContain("if (generation === currentGeneration)");
  });

  it("invalidates the snapshot after create, update and delete mutations", () => {
    const collectionRoute = read("src/app/api/transaction-types/route.ts");
    const itemRoute = read("src/app/api/transaction-types/[id]/route.ts");
    expect(collectionRoute).toContain("invalidateActiveTransactionTypesCache()");
    expect(itemRoute.match(/invalidateActiveTransactionTypesCache\(\)/g)).toHaveLength(2);
  });

  it("preserves the public response shape and does not enable HTTP caching", () => {
    const route = read("src/app/api/transaction-types/route.ts");
    expect(route).toContain("{ types }");
    expect(route).toContain('"Cache-Control": "no-store, max-age=0"');
  });
});
