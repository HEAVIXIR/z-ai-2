import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (relativePath: string) =>
  readFileSync(path.join(process.cwd(), relativePath), "utf8");

describe("listing Step 2 native category selection fallback", () => {
  it("submits category choices through the existing GET form before React hydration", () => {
    const picker = read("src/components/listings/CascadingCategoryPicker.tsx");
    const wizard = read("src/app/listings/new/NewListingWizard.tsx");

    expect(picker).toContain('type="submit"');
    expect(picker).toContain('name="selectCategoryPath"');
    expect(picker).toContain('value={[...path.slice(0, level), option].map((item) => item.id).join(",")}');
    expect(picker).toContain("event.preventDefault()");
    expect(wizard).toContain('<input type="hidden" name="transactionType" value={transactionType} />');
    expect(wizard).toContain('<input type="hidden" name="categoryPath" value={categoryPath.map((item) => item.id).join(",")} />');
    expect(wizard).toContain('value={step === 1 ? "2" : step === 2 ? "3" : undefined}');
  });

  it("restores and validates the submitted category path on the server", () => {
    const page = read("src/app/listings/new/page.tsx");
    const taxonomy = read("src/lib/listing-taxonomy.ts");
    const picker = read("src/components/listings/CascadingCategoryPicker.tsx");

    expect(page).toContain('params.selectCategoryPath ? "2" : ""');
    expect(page).toContain("getListingCategoryPath(requestedCategoryPath, expectedLayer)");
    expect(page).toContain("initialCategoryPath={initialCategoryPath}");
    expect(page).toContain("initialCategoryId={initialCategoryId}");
    expect(taxonomy).toContain("active: true");
    expect(taxonomy).toContain("layer: expectedLayer");
    expect(taxonomy).toContain("row.parentId !== parentId || row.level !== index");
    expect(taxonomy).toContain("last.children.length === 0 ? last.id : \"\"");
    expect(picker).toContain("useState<CategoryPathItem[]>(selectedPath ?? [])");
  });
});
