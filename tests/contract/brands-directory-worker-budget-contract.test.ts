import { describe, expect, it } from "vitest";
import fs from "node:fs";

const read = (file: string) => fs.readFileSync(file, "utf8");

describe("brand directory Worker CPU budget", () => {
  it("keeps the public directory payload bounded and filters compact", () => {
    const cache = read("src/lib/brands-directory-cache.ts");
    const page = read("src/app/brands/page.tsx");
    expect(cache).toContain("BRANDS_DIRECTORY_PAGE_SIZE = 24");
    expect(page).toContain('method="get"');
    expect(page).toContain('name="industry"');
    expect(page).toContain('name="country"');
    expect(page).toContain('name="type"');
    expect(page).not.toContain("function FilterChip(");
    expect(page).toContain('loading="lazy"');
    expect(page).toContain('decoding="async"');
  });
});
