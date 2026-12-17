import { describe, expect, it } from "vitest";
import { reconcileTransactionTypesFromResponse } from "@/lib/transaction-type-reconciliation";
import type { TransactionTypeOption } from "@/components/listings/TransactionTypePicker";

const FULL_LIST: TransactionTypeOption[] = [
  { id: "static-sale", key: "SALE", nameFa: "فروش", nameEn: "Sale", description: null, icon: "🏷️", sortOrder: 1 },
  { id: "static-rent", key: "RENT", nameFa: "اجاره", nameEn: "Rent", description: null, icon: "🔑", sortOrder: 2 },
  { id: "static-wanted", key: "WANTED", nameFa: "درخواست خرید", nameEn: "Wanted", description: null, icon: "📢", sortOrder: 3 },
];

describe("reconcileTransactionTypesFromResponse", () => {
  // ── Authoritative responses (must replace the SSR seed) ──

  it("treats a valid empty array as authoritative and clears the seed", () => {
    // This is the core scenario the user identified: if admins deactivate
    // every transaction type, the API returns { types: [] } with HTTP 200.
    // The wizard must replace the 7-type seed with the empty list, not
    // preserve the seed based on array length.
    const result = reconcileTransactionTypesFromResponse({
      ok: true,
      data: { types: [] },
    });
    expect(result.authoritative).toBe(true);
    expect(result.types).toEqual([]);
  });

  it("treats a valid non-empty array as authoritative", () => {
    const result = reconcileTransactionTypesFromResponse({
      ok: true,
      data: { types: FULL_LIST },
    });
    expect(result.authoritative).toBe(true);
    expect(result.types).toHaveLength(3);
    expect(result.types?.[0].key).toBe("SALE");
  });

  it("treats a partially-deactivated list as authoritative", () => {
    // Admin deactivated WANTED and RENT; only SALE remains active.
    const partial = [FULL_LIST[0]];
    const result = reconcileTransactionTypesFromResponse({
      ok: true,
      data: { types: partial },
    });
    expect(result.authoritative).toBe(true);
    expect(result.types).toHaveLength(1);
    expect(result.types?.[0].key).toBe("SALE");
  });

  // ── Non-authoritative responses (must preserve SSR seed) ──

  it("preserves SSR data when the payload types field is not an array", () => {
    const result = reconcileTransactionTypesFromResponse({
      ok: true,
      data: { types: "not-an-array" },
    });
    expect(result.authoritative).toBe(false);
    expect(result.types).toBeNull();
  });

  it("preserves SSR data when the types field is missing", () => {
    const result = reconcileTransactionTypesFromResponse({
      ok: true,
      data: { error: "internal server error" },
    });
    expect(result.authoritative).toBe(false);
    expect(result.types).toBeNull();
  });

  it("preserves SSR data on HTTP error (ok=false)", () => {
    const result = reconcileTransactionTypesFromResponse({
      ok: false,
      data: { error: "service unavailable" },
    });
    expect(result.authoritative).toBe(false);
    expect(result.types).toBeNull();
  });

  it("preserves SSR data when the response is null (transport failure)", () => {
    // This simulates a fetch() that threw before returning a Response
    // (network error, CORS, abort). The wizard's catch block handles this.
    const result = reconcileTransactionTypesFromResponse(null);
    expect(result.authoritative).toBe(false);
    expect(result.types).toBeNull();
  });

  it("preserves SSR data when data is null", () => {
    // res.json() returned null or failed to parse.
    const result = reconcileTransactionTypesFromResponse({
      ok: true,
      data: null,
    });
    expect(result.authoritative).toBe(false);
    expect(result.types).toBeNull();
  });

  it("preserves SSR data when data is a bare array (no types wrapper)", () => {
    // Malformed response: the API contract is { types: [...] }, but the
    // server returned a bare array. This is NOT authoritative.
    const result = reconcileTransactionTypesFromResponse({
      ok: true,
      data: ["SALE", "RENT"],
    });
    expect(result.authoritative).toBe(false);
    expect(result.types).toBeNull();
  });
});
