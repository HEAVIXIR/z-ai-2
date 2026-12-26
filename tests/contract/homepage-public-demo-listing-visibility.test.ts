import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (file: string) => readFileSync(file, "utf8");

describe("public homepage inventory visibility", () => {
  const filter = read("src/lib/homepage-listing-visibility.ts");
  const page = read("src/app/page.tsx");
  const cachedQueries = read("src/lib/homepage-cached-queries.ts");

  it("excludes only explicitly identifiable demo and test fixtures", () => {
    expect(filter).toContain('title: { startsWith: "نمونه نمایشی" }');
    expect(filter).toContain('description: { contains: "آگهی نمونه برای بررسی" }');
    expect(filter).toContain('slug: { startsWith: "phase-cat-" }');
  });

  it("applies the same visibility rule to featured, latest, verified, and hero-card listings", () => {
    expect(page).toContain("...PUBLIC_HOME_LISTING_FILTER");
    expect(page.match(/\.\.\.PUBLIC_HOME_LISTING_FILTER/g)?.length).toBeGreaterThanOrEqual(4);
  });

  it("keeps homepage published-listing totals consistent with visible cards", () => {
    expect(cachedQueries).toContain("...PUBLIC_HOME_LISTING_FILTER");
    expect(cachedQueries).toContain("db.listing.groupBy");
  });

  it("does not suppress listings based on their price or verification status", () => {
    expect(filter).not.toContain("price:");
    expect(filter).not.toContain("verified:");
  });
});
