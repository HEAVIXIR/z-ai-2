import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) =>
  readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("admin brand catalog semantics", () => {
  const page = read("src/app/admin/taxonomy/brands/page.tsx");
  const filters = read("src/app/admin/taxonomy/brands/BrandListFilters.tsx");

  it("keeps the full catalog count separate from the filtered pagination count", () => {
    expect(page).toContain("db.brand.count()");
    expect(page).toContain("const [filteredCount, catalogCount");
    expect(page).toContain("Math.ceil(filteredCount / pageSize)");
    expect(page).toContain("Math.min(requestedPage, totalPages)");
    expect(page).toContain('{ id: "asc" }');
  });

  it("keeps lifecycle status, public activation, verification, and featured state distinct", () => {
    expect(page).toContain('...(activeFilter ? { active: activeFilter === "true" } : {})');
    expect(page).toContain('...(featuredFilter ? { featured: featuredFilter === "true" } : {})');
    expect(page).toContain('status: "ACTIVE", verification: "VERIFIED"');
    expect(page).toContain("currentActive={activeFilter}");
    expect(page).toContain("currentFeatured={featuredFilter}");
    expect(filters).toContain("نمایش عمومی");
    expect(filters).toContain("ویژه");
  });

  it("debounces brand search and resets pagination when a filter changes", () => {
    expect(filters).toContain("window.setTimeout");
    expect(filters).toContain("update(\"q\", normalized), 300)");
    expect(filters).toContain('if (key !== "page") params.delete("page")');
  });
});
