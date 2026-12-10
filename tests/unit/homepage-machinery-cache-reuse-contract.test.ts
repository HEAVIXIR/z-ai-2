import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const source = readFileSync(
  path.join(process.cwd(), "src/app/page.tsx"),
  "utf8",
);

describe("homepage machinery category query reuse contract", () => {
  it("reuses the machinery root from catalog rows loaded in batch 1", () => {
    expect(source).toContain('withHomepageQueryDiagnostics("category.catalog", getCachedCatalogCategories)');
    expect(source).toContain('const machinery = allCategories.find((category) => category.slug === "machinery")');
    expect(source).not.toContain("getCachedMachineryRoot");
    expect(source).not.toContain('withHomepageQueryDiagnostics("category.machinery-root"');
  });

  it("derives generation-one machinery children from the existing catalog result", () => {
    expect(source).toContain("parentId === machinery.id");
    expect(source).toContain(".filter((category) => category.parentId === parentId)");
    expect(source).toContain(".slice(0, 12)");
    expect(source).toContain("listingCount: getCategoryListingCount(c.id)");
  });

  it("retains the original scoped query for configured generation-two parents", () => {
    expect(source).toContain('withHomepageQueryDiagnostics("category.l1-children", () => getCachedL1Children(parentId))');
    expect(source).toContain(
      "homeCategoryConfig.generation === 2 && homeCategoryConfig.parentId",
    );
  });
});
