import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (file: string) =>
  readFileSync(path.join(process.cwd(), file), "utf8");

const editor = read("src/app/admin/listings/[id]/edit/ListingEditForm.tsx");
const adminPage = read("src/app/admin/listings/[id]/edit/page.tsx");
const sellerPage = read("src/app/dashboard/listings/[id]/edit/page.tsx");

describe("listing edit taxonomy hydration contract", () => {
  it("hydrates the persisted category ID and label for both editor entry points", () => {
    for (const page of [adminPage, sellerPage]) {
      expect(page).toContain('categoryId: listing.categoryId ?? ""');
      expect(page).toContain('categoryName: listing.category?.name ?? ""');
      expect(page).toContain('brandId: listing.brandId ?? ""');
      expect(page).toContain('brandName: listing.brand?.name ?? ""');
    }
  });

  it("offers every loaded taxonomy level and preserves a saved category omitted by the active catalog response", () => {
    expect(editor).toContain("categories.map((category) => (");
    expect(editor).toContain("getCategoryLabel(category)");
    expect(editor).toContain(
      "categoryId && !categories.some((category) => category.id === categoryId)",
    );
    expect(editor).toContain("initial.categoryName");
  });

  it("keeps the selected canonical brand independent of search suggestions and draft text", () => {
    expect(editor).toContain("useState(initial.brandId)");
    expect(editor).toContain("useState(initial.brandName)");
    expect(editor).toContain("useState(initial.brandName);");
    expect(editor).toContain("const [selectedBrandName, setSelectedBrandName] = useState(initial.brandName)");
    expect(editor).toContain("nextQuery.trim() !== selectedBrandName.trim()");
    expect(editor).toContain('setBrandId("");');
    expect(editor).toContain('setSelectedBrandName("");');
    expect(editor).toContain("برند ذخیره‌شده: {selectedBrandName}");
    expect(editor).not.toContain("برند ذخیره‌شده: {brandQuery}");
  });
});
