import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const read = (file: string) => readFileSync(resolve(process.cwd(), file), "utf8");

describe("public brand directory Free-tier performance contract", () => {
  it("keeps the /brands route as a revalidated static shell without server-side request data", () => {
    const page = read("src/app/brands/page.tsx");
    expect(page).toContain("export const revalidate = 300");
    expect(page).not.toContain('export const dynamic = "force-dynamic"');
    expect(page).not.toContain("searchParams");
    expect(page).not.toContain("@/lib/db");
    expect(page).not.toContain("getCachedBrandDirectoryRows");
  });

  it("loads directory data through a bounded cached API instead of SSR", () => {
    const client = read("src/app/brands/BrandDirectoryClient.tsx");
    const api = read("src/app/api/brands/directory/route.ts");
    expect(client).toContain('fetch("/api/brands/directory?"');
    expect(client).toContain("AbortController");
    expect(client).toContain("setReloadToken");
    expect(api).toContain("getCachedBrandDirectoryRows");
    expect(api).toContain("getCachedBrandDirectoryFilters");
    expect(api).toContain("BRANDS_DIRECTORY_PAGE_SIZE");
    const cache = read("src/lib/brands-directory-cache.ts");
    expect(cache).toContain("take: BRANDS_DIRECTORY_PAGE_SIZE + 1");
    expect(api).toContain("s-maxage=300");
  });

  it("defers nonessential header catalog/settings requests until interaction", () => {
    const client = read("src/app/brands/BrandDirectoryClient.tsx");
    expect(client).toContain("deferNonessentialDataUntilInteraction");
  });
});
