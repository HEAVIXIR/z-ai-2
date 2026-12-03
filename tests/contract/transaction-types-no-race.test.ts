import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("listing wizard loads transaction types independently", () => {
  const picker = read("src/components/listings/TransactionTypePicker.tsx");
  const wizard = read("src/app/listings/new/NewListingWizard.tsx");
  const taxonomy = read("src/app/api/taxonomy/route.ts");

  it("starts a dedicated transaction-type request from the listing wizard", () => {
    expect(wizard).toContain('fetch("/api/transaction-types"');
    expect(wizard).toContain("setTransactionTypes(data.types ?? [])");
    expect(wizard).toContain("setTransactionTypes(null)");
    expect(wizard).toContain("setTransactionTypes([])");
  });

  it("does not make the transaction picker wait for category taxonomy", () => {
    expect(wizard).toContain('fetch("/api/taxonomy?scope=listing"');
    const listingStart = taxonomy.indexOf('if (new URL(req.url).searchParams.get("scope") === "listing")');
    const listingEnd = taxonomy.indexOf("// Do not keep process-local taxonomy snapshots", listingStart);
    const listingRoute = taxonomy.slice(listingStart, listingEnd);
    expect(listingRoute).not.toContain("transactionTypes");
    expect(listingRoute).not.toContain("db.transactionType.findMany");
  });

  it("bounds and cancels both independent requests", () => {
    expect(wizard).toContain("setTimeout(() => controller.abort(), 10_000)");
    expect(wizard).toContain("setTimeout(() => controller.abort(), 15_000)");
    expect(wizard).toContain("controller.abort()");
  });

  it("retries both requests from the picker retry action", () => {
    expect(wizard).toContain("onRetry={() => setTaxonomyRetryKey");
    expect(picker).toContain("onRetry ? onRetry() : setRetryKey");
  });

  it("renders server-preloaded transaction types before client effects run", () => {
    expect(picker).toContain("useState<TransactionTypeOption[]>(() => providedTypes ?? [])");
    expect(picker).toContain("useState(() => providedTypes == null)");
    expect(picker).toContain('providedTypes.some((item) => item.key === "WANTED")');
  });

  it("keeps all seven canonical types and explicit selection", () => {
    for (const key of ["SALE", "RENT", "WANTED", "QUOTE", "AUCTION", "SERVICE_REQUEST", "SERVICE_OFFER"]) {
      expect(picker).toContain(`"${key}"`);
    }
    expect(picker).toContain('onClick={() => onChange(t.key)}');
    expect(picker).not.toMatch(/if\s*\(!value\s*&&[\s\S]*?onChange\(sale\.key\)/);
  });
});
