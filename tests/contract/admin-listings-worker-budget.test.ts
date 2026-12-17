import { describe, expect, it } from "vitest";
import fs from "node:fs";

const read = (file: string) => fs.readFileSync(file, "utf8");

describe("Admin listings Worker and database budget", () => {
  it("bounds list rows and projects only the fields needed by the table", () => {
    const api = read("src/app/api/admin/listings/route.ts");
    expect(api).toContain("const requestedLimit = parseNumber(url.searchParams.get(\"limit\")) ?? 25");
    expect(api).toContain("Math.min(Math.max(Math.floor(requestedLimit), 1), 50)");
    expect(api).toContain("take: limit");
    expect(api).toContain("take: 1");
    expect(api).toContain('_count: { select: { images: true } }');
    expect(api).not.toContain("include: {");
  });

  it("computes dashboard counters in one aggregate query instead of many count calls", () => {
    const api = read("src/app/api/admin/listings/route.ts");
    expect(api).toContain("db.$queryRaw<Array<{");
    expect(api).toContain('COUNT(*) FILTER (WHERE "status" = \'PUBLISHED\')::int AS published');
    expect(api).toContain('COALESCE(SUM("viewCount"), 0)::bigint AS "totalViews"');
    expect(api.match(/db\.listing\.count\(/g)?.length).toBe(1);
  });

  it("paginates the client and defers the large brand/category filter catalogs", () => {
    const client = read("src/app/admin/listings/AdminListingsClient.tsx");
    expect(client).toContain("const PAGE_SIZE = 25");
    expect(client).toContain("debouncedSearch");
    expect(client).toContain("loadFilterOptions");
    expect(client).toContain("onFocus={loadFilterOptions}");
    expect(client).toContain('params.set("offset", String((page - 1) * PAGE_SIZE))');
    expect(client).toContain("نمایش {totalFiltered");
    expect(client).toContain("l.imageCount");
  });
});
