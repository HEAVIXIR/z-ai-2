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
    expect(client).toContain("const [industry, setIndustry] = useState(\"\")");
    expect(client).toContain("setIndustry(params.get(\"industry\") ?? \"\")");
    expect(client).toContain("value={industry}");
    expect(client).toContain("setIndustry(event.target.value)");
    expect(client).toContain('name="country"');
    expect(client).toContain('name="type"');
    expect(client).not.toContain("function FilterChip(");
    expect(client).toContain('loading="lazy"');
    expect(client).toContain('decoding="async"');
    expect(api).toContain("BRANDS_DIRECTORY_PAGE_SIZE");
    expect(api).toContain("getCachedBrandDirectoryRows");
  });
});
