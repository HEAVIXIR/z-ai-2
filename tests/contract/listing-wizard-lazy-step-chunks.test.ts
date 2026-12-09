import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");

describe("listing wizard first-step bundle and server prefetch", () => {
  const route = read("src/app/listings/new/page.tsx");
  const wizard = read("src/app/listings/new/NewListingWizard.tsx");

  it("keeps the server route and preloads canonical transaction types for Step 1", () => {
    expect(route).not.toContain('"use client"');
    expect(route).toContain("getActiveTransactionTypes()");
    expect(route).toContain("initialTransactionTypes={initialTransactionTypes}");
    expect(route).toContain("initialStep={initialStep}");
    expect(route).toContain("SERVER_PREFETCH_TIMEOUT_MS = 1_800");
    expect(route).toContain("withSoftTimeout(");
  });

  it("defers image, location, and cascading category controls to separate chunks", () => {
    for (const component of ["ListingImageUploader", "LocationPicker", "CascadingCategoryPicker"]) {
      expect(wizard).toContain(`const ${component} = dynamic(`);
    }
    expect(wizard).not.toContain('import CascadingCategoryPicker,');
    expect(wizard).not.toContain('import ListingImageUploader from');
    expect(wizard).not.toContain('import LocationPicker,');
  });

  it("retains the server-provided transaction types in the client wizard", () => {
    expect(wizard).toContain("initialTransactionTypes: TransactionTypeOption[] | null");
    expect(wizard).toContain("useState<TransactionTypeOption[] | null>(initialTransactionTypes)");
    expect(wizard).toContain("types={transactionTypes}");
  });
});
