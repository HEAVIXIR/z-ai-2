import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const source = readFileSync(
  path.join(process.cwd(), "src/app/page.tsx"),
  "utf8",
);

describe("homepage machinery category query reuse contract", () => {
  it("derives machinery cards from the catalog rows already loaded in batch 1", () => {
    expect(source).toContain('withHomepageQueryDiagnostics("category.catalog", getCachedCatalogCategories)');
    expect(source).toContain('const machinery = allCategories.find((category) => category.slug === "machinery")');
    expect(source).toContain(".filter((category) => category.parentId === parentId)");
    expect(source).toContain(".slice(0, 12)");
    expect(source).toContain("listingCount: c._count.listings");
  });

  it("does not issue the former sequential machinery-root and child queries", () => {
    expect(source).not.toContain("getCachedMachineryRoot");
    expect(source).not.toContain("getCachedL1Children");
    expect(source).not.toContain('withHomepageQueryDiagnostics("category.machinery-root"');
    expect(source).not.toContain('withHomepageQueryDiagnostics("category.l1-children"');
  });

  it("preserves the configured generation-two parent selection", () => {
    expect(source).toContain(
      "homeCategoryConfig.generation === 2 && homeCategoryConfig.parentId",
    );
  });
});
