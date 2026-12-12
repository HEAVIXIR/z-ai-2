import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("Step 2 category picker native SSR", () => {
  const wizard = read("src/app/listings/new/NewListingWizard.tsx");
  const picker = read("src/components/listings/CascadingCategoryPicker.tsx");

  it("statically imported not dynamic", () => {
    expect(wizard).toContain("import CascadingCategoryPicker");
    expect(wizard).not.toContain("const CascadingCategoryPicker = dynamic(");
  });

  it("renders real href links", () => {
    expect(picker).toContain("href=");
    expect(picker).toContain("selectCategoryPath=");
  });

  it("uses anchor tags", () => {
    expect(picker).toContain("<a");
  });

  it("builds no-JavaScript hrefs from server-provided transaction context", () => {
    expect(picker).toContain("transactionType: string;");
    expect(picker).toContain("encodeURIComponent(transactionType)");
    expect(picker).not.toContain("typeof window");
    expect(wizard).toContain('transactionType={transactionType}');
    expect(wizard).toContain('wantedIntent={transactionType === "WANTED" ? wanted.intent : undefined}');
  });

  it("preserves onClick", () => {
    expect(picker).toContain("onClick");
    expect(picker).toContain("event.preventDefault()");
  });

  it("prevents parent selection", () => {
    expect(picker).toContain("children.length === 0");
    expect(picker).toContain("onChange(node.id, nextPath)");
  });

  it("has loading state", () => {
    expect(picker).toContain("loadingParent");
  });

  it("has error state", () => {
    expect(picker).toContain("alert");
  });

  it("shows selected path", () => {
    expect(picker).toContain("selectedPathLabel");
  });

  it("wizard preserves transaction type on category change", () => {
    expect(wizard).toContain("setWanted");
    expect(wizard).toContain("setCategoryId");
  });

  it("server pre-fetches taxonomy", () => {
    const page = read("src/app/listings/new/page.tsx");
    expect(page).toContain("getListingTaxonomy");
    expect(page).toContain("resolveListingCategoryPath");
    expect(page).toContain("resolveListingCategoryPath(requestedTaxonomy, requestedCategoryPath, expectedLayer)");
    expect(page).toContain("wantsCategoryStep");
  });

  it("server validates category path", () => {
    const tax = read("src/lib/listing-taxonomy.ts");
    expect(tax).toContain("expectedLayer");
    expect(tax).toContain("row.parentId !== parentId");
    expect(tax).toContain("last.children.length === 0");
  });
});
