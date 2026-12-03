import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

/**
 * Regression test for PR #469 second audit (comment 7371594761):
 * the picker must NOT synthesize a fallback WANTED transaction record
 * when the canonical source doesn't return it. Missing WANTED must be
 * surfaced as a data/availability error, not hidden with a fake record.
 */
describe("no synthetic WANTED fallback record", () => {
  const picker = read("src/components/listings/TransactionTypePicker.tsx");

  it("does not contain the synthetic local-wanted-fallback record", () => {
    expect(picker).not.toContain("local-wanted-fallback");
  });

  it("does not push a synthetic WANTED record into the types array", () => {
    // The old code had: if (!normalized.some(...)) normalized.push(wanted)
    // This pattern must be gone — no push of a manufactured record
    expect(picker).not.toMatch(/normalized\.push\(/);
  });

  it("surfaces a data error when WANTED is missing from the canonical source", () => {
    // Both branches must check for WANTED and setError if missing
    expect(picker).toContain('item.key === "WANTED"');
    expect(picker).toContain("refusing to synthesize a fallback record");
    // Must set error state (not silently omit)
    expect(picker).toContain("setError(true)");
    // Must log a warning for observability
    expect(picker).toContain("console.warn");
    expect(picker).toContain("[transaction-types] WANTED is missing");
  });

  it("does not allow proceeding when WANTED is missing", () => {
    // When WANTED is missing, types is set to [] and error is set to true
    // The error state renders a retry button, not the type cards
    const errorCheck = picker.indexOf('item.key === "WANTED"');
    const setErrorAfter = picker.indexOf("setError(true)", errorCheck);
    expect(setErrorAfter).toBeGreaterThan(errorCheck);
    // The empty types array is set before the error
    const setTypesEmpty = picker.indexOf("setTypes([])", errorCheck);
    expect(setTypesEmpty).toBeGreaterThan(errorCheck);
    expect(setTypesEmpty).toBeLessThan(setErrorAfter);
  });

  it("WANTED is still expected as a canonical type (not removed from the contract)", () => {
    // The canonical labels still include WANTED
    expect(picker).toContain('"WANTED":"درخواست خرید"');
    // The canonical icons still include WANTED
    expect(picker).toContain('"WANTED":"📢"');
  });
});
