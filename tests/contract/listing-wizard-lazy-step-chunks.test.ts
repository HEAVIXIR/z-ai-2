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
    expect(route).toContain("SERVER_PREFETCH_TIMEOUT_MS = 1_200");
    // Canonical seed eliminates the 5s client waterfall on cold Worker isolates:
    // when the prefetch times out, the wizard receives the seed instead of null,
    // so its useEffect short-circuits and no redundant /api/transaction-types
    // fetch is fired from the client.
    expect(route).toContain("STATIC_TRANSACTION_TYPE_SEED");
    expect(route).toContain("?? STATIC_TRANSACTION_TYPE_SEED");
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

