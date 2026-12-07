import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (relativePath: string) =>
  readFileSync(path.join(process.cwd(), relativePath), "utf8");

describe("active transaction type read cache contract", () => {
  it("uses a shared bounded Next data cache across Worker isolates", () => {
    const cache = read("src/lib/transaction-type-cache.ts");
    expect(cache).toContain("unstable_cache(");
    expect(cache).toContain("{ revalidate: 300, tags: [ACTIVE_TRANSACTION_TYPES_CACHE_TAG] }");
    expect(cache).toContain("where: { active: true }");
    expect(cache).toContain('orderBy: [{ sortOrder: "asc" }, { nameFa: "asc" }]');
    expect(cache).toContain("return readActiveTransactionTypes();");
    expect(cache).not.toContain("CACHE_TTL_MS");
    expect(cache).not.toContain("inFlight");
  });

  it("invalidates the shared cache after create, update and delete mutations", () => {
    const cache = read("src/lib/transaction-type-cache.ts");
    const collectionRoute = read("src/app/api/transaction-types/route.ts");
    const itemRoute = read("src/app/api/transaction-types/[id]/route.ts");
    expect(cache).toContain("revalidateTag(ACTIVE_TRANSACTION_TYPES_CACHE_TAG");
    expect(collectionRoute).toContain("invalidateActiveTransactionTypesCache()");
    expect(itemRoute.match(/invalidateActiveTransactionTypesCache\\(\\)/g)).toHaveLength(2);
  });

  it("preserves the public response shape and does not enable HTTP caching", () => {
    const route = read("src/app/api/transaction-types/route.ts");
    expect(route).toContain("{ types }");
    expect(route).toContain('"Cache-Control": "no-store, max-age=0"');
  });
});
