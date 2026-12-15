import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(path, "utf8");

describe("listing wizard first-step bundle and server prefetch", () => {
  const route = read("src/app/listings/new/page.tsx");
  const wizard = read("src/app/listings/new/NewListingWizard.tsx");

  it("keeps the server route and preloads canonical transaction types for Step 1", () => {
    expect(route).not.toContain('"use client"');
    expect(route).not.toContain("getActiveTransactionTypes");
    expect(route).toContain("initialTransactionTypes={initialTransactionTypes}");
    expect(route).toContain("initialStep={initialStep}");
    expect(route).toContain("SERVER_TAXONOMY_PREFETCH_TIMEOUT_MS = 8_000");
    // Canonical seed keeps the first SSR render usable when the bounded
    // prefetch times out. After hydration, the wizard still performs a
    // canonical transaction seed is passed to the picker; taxonomy is deferred.
    expect(route).toContain("STATIC_TRANSACTION_TYPE_SEED");
    expect(route).toContain("const initialTransactionTypes = STATIC_TRANSACTION_TYPE_SEED;");
    expect(route).toContain("withSoftTimeout(");
  });

  it("defers image and location controls to separate chunks; category picker uses normal import", () => {
    // CascadingCategoryPicker is now a normal import (not dynamic) so it
    // renders in the server HTML — category selection works without JS.
    for (const component of ["ListingImageUploader", "LocationPicker"]) {
      expect(wizard).toContain(`const ${component} = dynamic(`);
    }
    expect(wizard).toContain('import CascadingCategoryPicker,');
    expect(wizard).not.toContain('import ListingImageUploader from');
    expect(wizard).not.toContain('import LocationPicker,');
    expect(wizard).not.toContain('const CascadingCategoryPicker = dynamic(');
  });

  it("retains the server-provided transaction types in the client wizard", () => {
    expect(wizard).toContain("initialTransactionTypes: TransactionTypeOption[] | null");
    expect(wizard).toContain("useState<TransactionTypeOption[] | null>(initialTransactionTypes)");
    expect(wizard).toContain("types={transactionTypes}");
  });
});

