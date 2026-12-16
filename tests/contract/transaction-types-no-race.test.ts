import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import TransactionTypePicker, { type TransactionTypeOption } from "../../src/components/listings/TransactionTypePicker";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("listing wizard loads transaction types independently", () => {
  const picker = read("src/components/listings/TransactionTypePicker.tsx");
  const wizard = read("src/app/listings/new/NewListingWizard.tsx");
  const taxonomy = read("src/app/api/taxonomy/route.ts");

  it("starts a dedicated transaction-type request from the listing wizard", () => {
    expect(picker).toContain('fetch("/api/transaction-types"');
    expect(wizard).not.toContain('fetch("/api/transaction-types"');
    // The wizard delegates the authoritative-vs-preserve decision to the
    // extracted pure function (src/lib/transaction-type-reconciliation.ts)
    // so the wizard and unit tests share a single source of truth. A valid
    // empty array (types: []) is authoritative and clears the SSR seed;
    // only transport/HTTP/malformed failures preserve the seed.
    expect(picker).toContain("providedTypes !== undefined");
    expect(picker).toContain("setTypes(normalized.sort((a, b) => a.sortOrder - b.sortOrder))");
    expect(picker).toContain("setLoading(false)");
    // The old inline logic must not exist in the wizard (it lives in the lib).
    expect(picker).toContain("const received = data.types ?? []");
    expect(picker).toContain("signal: controller.signal");
    expect(picker).toContain("providedTypes === null");
    expect(wizard).toContain("if (!transactionType || !transactionTypes) return;");
    expect(wizard).toContain("!transactionTypes.some((t) => t.key === transactionType)");
    expect(wizard).toContain("useState<TransactionTypeOption[] | null>(initialTransactionTypes)");
    expect(wizard).not.toContain('fetch("/api/transaction-types"');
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
    expect(picker).toContain("setTimeout(() => controller.abort(), 15_000)");
    expect(wizard).toContain("setTimeout(() => controller.abort(), 15_000)");
    expect(wizard).toContain("controller.abort()");
  });

  it("retries both requests from the picker retry action", () => {
    expect(wizard).toContain("onRetry={() => setTaxonomyRetryKey");
    expect(picker).toContain("onRetry ? onRetry() : setRetryKey");
  });

  it("renders all seven server-preloaded options in the actual server HTML before effects run", () => {
    const types: TransactionTypeOption[] = [
      { id: "1", key: "SALE", nameFa: "فروش", nameEn: "Sale", description: null, icon: null, sortOrder: 1 },
      { id: "2", key: "RENT", nameFa: "اجاره", nameEn: "Rent", description: null, icon: null, sortOrder: 2 },
      { id: "3", key: "WANTED", nameFa: "درخواست خرید", nameEn: "Wanted", description: null, icon: null, sortOrder: 3 },
      { id: "4", key: "QUOTE", nameFa: "پیشنهاد قیمت", nameEn: "Quote", description: null, icon: null, sortOrder: 4 },
      { id: "5", key: "AUCTION", nameFa: "مزایده", nameEn: "Auction", description: null, icon: null, sortOrder: 5 },
      { id: "6", key: "SERVICE_REQUEST", nameFa: "درخواست خدمت", nameEn: "Service request", description: null, icon: null, sortOrder: 6 },
      { id: "7", key: "SERVICE_OFFER", nameFa: "ارائه خدمت", nameEn: "Service offer", description: null, icon: null, sortOrder: 7 },
    ];
    const html = renderToStaticMarkup(createElement(TransactionTypePicker, { value: "", onChange: () => undefined, types }));

    for (const label of ["فروش", "اجاره", "درخواست خرید", "پیشنهاد قیمت", "مزایده", "درخواست خدمت", "ارائه خدمت"]) {
      expect(html).toContain(label);
    }
    expect(html).not.toContain("در حال بارگذاری انواع معامله");
    expect(html).not.toContain('role="alert"');
  });

  it("keeps all seven canonical types and explicit selection", () => {
    for (const key of ["SALE", "RENT", "WANTED", "QUOTE", "AUCTION", "SERVICE_REQUEST", "SERVICE_OFFER"]) {
      expect(picker).toContain(`"${key}"`);
    }
    expect(picker).toContain('type="radio"');
    expect(picker).toContain('name="transactionType"');
    expect(picker).toContain('onChange={() => onChange(t.key)}');
    expect(picker).not.toMatch(/if\s*\(!value\s*&&[\s\S]*?onChange\(sale\.key\)/);
  });
});
