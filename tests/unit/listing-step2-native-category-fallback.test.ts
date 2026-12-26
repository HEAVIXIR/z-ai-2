import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (relativePath: string) =>
  readFileSync(path.join(process.cwd(), relativePath), "utf8");

describe("listing Step 2 native category selection fallback", () => {
  it("submits category choices through native href links before React hydration", () => {
    const picker = read("src/components/listings/CascadingCategoryPicker.tsx");
    const wizard = read("src/app/listings/new/NewListingWizard.tsx");

    // Category links use <a href> with selectCategoryPath in the URL
    expect(picker).toContain("href=");
    expect(picker).toContain("selectCategoryPath=");
    expect(picker).toContain("<a");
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
    expect(page).toContain("resolveListingCategoryPath(requestedTaxonomy, requestedCategoryPath, expectedLayer)");
    expect(page).not.toContain("getListingCategoryPath(");
    expect(page).toContain("initialCategoryPath={initialCategoryPath}");
    expect(page).toContain("initialCategoryId={initialCategoryId}");
    expect(taxonomy).toContain("active: true");
    expect(taxonomy).toContain('expectedLayer === "SERVICE" ? taxonomy.serviceRoots : taxonomy.catalogRoots');
    expect(taxonomy).toContain("candidates.find((candidate) => candidate.id === id)");
    expect(taxonomy).toContain('expectedLayer === "SERVICE" ? taxonomy.serviceRoots : taxonomy.catalogRoots');
    expect(taxonomy).toContain("last.children.length === 0 ? last.id : \"\"");
    expect(picker).toContain("useState<CategoryPathItem[]>(selectedPath ?? [])");
  });
});
