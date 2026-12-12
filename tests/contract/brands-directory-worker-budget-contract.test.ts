import { describe, expect, it } from "vitest";
import fs from "node:fs";

const read = (file: string) => fs.readFileSync(file, "utf8");

describe("brand directory Worker CPU budget", () => {
  it("keeps the public directory shell static and the API payload bounded", () => {
    const cache = read("src/lib/brands-directory-cache.ts");
    const page = read("src/app/brands/page.tsx");
    const client = read("src/app/brands/BrandDirectoryClient.tsx");
    const api = read("src/app/api/brands/directory/route.ts");
    expect(cache).toContain("BRANDS_DIRECTORY_PAGE_SIZE = 24");
    expect(cache).toContain("take: BRANDS_DIRECTORY_PAGE_SIZE + 1");
    expect(page).toContain("export const revalidate = 300");
    expect(page).not.toContain('export const dynamic = "force-dynamic"');
    for (const key of ["industry", "country", "type"]) {
      expect(client).toContain(`const [${key}, set${key[0].toUpperCase() + key.slice(1)}] = useState("")`);
      expect(client).toContain(`set${key[0].toUpperCase() + key.slice(1)}(params.get("${key}") ?? "")`);
      expect(client).toContain(`value={${key}}`);
      expect(client).toContain(`set${key[0].toUpperCase() + key.slice(1)}(event.target.value)`);
    }
    expect(client).not.toContain("function FilterChip(");
    expect(client).toContain('loading="lazy"');
    expect(client).toContain('decoding="async"');
    expect(api).toContain("BRANDS_DIRECTORY_PAGE_SIZE");
    expect(api).toContain("getCachedBrandDirectoryRows");
  });
});
