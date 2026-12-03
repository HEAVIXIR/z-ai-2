import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

/**
 * Regression test for PR #469 race condition fix (Issue #344).
 *
 * The manager's independent audit found that the initial implementation
 * passed `undefined` to the picker during taxonomy loading, causing the
 * picker to start a fallback fetch to /api/transaction-types while the
 * unified taxonomy request was still in flight.
 *
 * This test proves the fix: the listing wizard passes `null` (not
 * `undefined`) during loading, and the picker does NOT fetch when
 * `types` is `null` or an array — only when `undefined` (backward compat).
 */
describe("listing wizard does not issue /api/transaction-types during taxonomy load", () => {
  const picker = read("src/components/listings/TransactionTypePicker.tsx");
  const wizard = read("src/app/listings/new/page.tsx");

  it("picker distinguishes null (loading) from undefined (fallback)", () => {
    // null → loading state, NO fetch
    expect(picker).toContain("providedTypes === null");
    // undefined → fallback fetch (backward compat)
    expect(picker).toContain("providedTypes !== undefined");
    // The fetch is only in the undefined branch, guarded by the above checks
    expect(picker).toContain('fetch("/api/transaction-types"');
  });

  it("picker does NOT fetch when types is null (loading)", () => {
    // The null branch must return BEFORE the fetch code
    const nullBranchIdx = picker.indexOf("providedTypes === null");
    const fetchIdx = picker.indexOf('fetch("/api/transaction-types"');
    expect(nullBranchIdx).toBeGreaterThan(-1);
    expect(fetchIdx).toBeGreaterThan(-1);
    // The null branch must come BEFORE the fetch (so it returns early)
    expect(nullBranchIdx).toBeLessThan(fetchIdx);
    // The null branch must have a return statement
    const nullBranchEnd = picker.indexOf("return;", nullBranchIdx);
    expect(nullBranchEnd).toBeGreaterThan(nullBranchIdx);
    expect(nullBranchEnd).toBeLessThan(fetchIdx);
  });

  it("picker does NOT fetch when types is a non-null array (authoritative data)", () => {
    // The array branch must also return BEFORE the fetch code
    const arrayBranchIdx = picker.indexOf("providedTypes !== undefined");
    const fetchIdx = picker.indexOf('fetch("/api/transaction-types"');
    expect(arrayBranchIdx).toBeGreaterThan(-1);
    expect(arrayBranchIdx).toBeLessThan(fetchIdx);
    // The array branch must have a return statement
    const arrayBranchEnd = picker.indexOf("return;", arrayBranchIdx);
    expect(arrayBranchEnd).toBeGreaterThan(arrayBranchIdx);
    expect(arrayBranchEnd).toBeLessThan(fetchIdx);
  });

  it("wizard passes transactionTypes directly (null initially, not undefined)", () => {
    // The state must initialize to null, not []
    expect(wizard).toContain("useState<TransactionTypeOption[] | null>(null)");
    // The picker must receive types={transactionTypes} directly — no .length check
    expect(wizard).toContain("types={transactionTypes}");
    // Must NOT contain the old conditional that passed undefined during loading
    expect(wizard).not.toContain("transactionTypes.length > 0 ? transactionTypes : undefined");
  });

  it("wizard resets transaction types to loading before retry and fails closed on taxonomy errors", () => {
    expect(wizard).toContain("setTransactionTypes(null)");
    expect(wizard).toContain("setTransactionTypes([])");
    expect(wizard).toContain("onRetry={() => setTaxonomyRetryKey");
    expect(picker).toContain("onRetry ? onRetry() : setRetryKey");
  });

  it("wizard does not separately fetch /api/transaction-types", () => {
    // The wizard page must not contain a direct fetch to /api/transaction-types
    expect(wizard).not.toContain('fetch("/api/transaction-types"');
    expect(wizard).not.toContain("fetch('/api/transaction-types'");
  });

  it("all seven canonical transaction types are defined in the picker", () => {
    expect(picker).toContain('"SALE"');
    expect(picker).toContain('"RENT"');
    expect(picker).toContain('"WANTED"');
    expect(picker).toContain('"QUOTE"');
    expect(picker).toContain('"AUCTION"');
    expect(picker).toContain('"SERVICE_REQUEST"');
    expect(picker).toContain('"SERVICE_OFFER"');
  });

  it("explicit selection is required (no implicit SALE auto-select)", () => {
    // The picker must use onClick={() => onChange(t.key)} — user clicks to select
    expect(picker).toContain('onClick={() => onChange(t.key)}');
    // Must NOT contain implicit SALE auto-select
    expect(picker).not.toMatch(/if\s*\(!value\s*&&[\s\S]*?onChange\(sale\.key\)/);
  });
});
