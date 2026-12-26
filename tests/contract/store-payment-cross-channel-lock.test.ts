import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(path.join(process.cwd(), file), "utf8");

describe("Store payment ledger serialization contract", () => {
  it("uses one shared advisory-lock helper for every order payment mutation", () => {
    const routes = [
      "src/app/api/store/payments/manual/route.ts",
      "src/app/api/store/payments/gateway/request/route.ts",
      "src/app/api/store/payments/gateway/callback/route.ts",
      "src/app/api/admin/store/payments/[id]/route.ts",
    ];
    for (const route of routes) expect(read(route)).toContain("lockStorePaymentLedger(tx");
    expect(read("src/lib/store-payment-lock.ts")).toContain("pg_advisory_xact_lock(hashtextextended($1, 0))");
  });

  it("keeps gateway charges limited to the remaining approved balance and blocks pending manual receipts", () => {
    const route = read("src/app/api/store/payments/gateway/request/route.ts");
    expect(route).toContain("approvedTotal");
    expect(route).toContain("totalIrr - approvedTotal");
    expect(route).toContain('payment.method !== "GATEWAY"');
    expect(route).toContain('kind: "pending-manual"');
  });

  it("records late verified captures without reopening cancelled/refunded orders", () => {
    const route = read("src/app/api/store/payments/gateway/callback/route.ts");
    expect(route).toContain("Gateway capture arrived after order closure; manual reconciliation required");
    expect(route).toContain("reviewRequired: wasClosed");
    expect(route).toContain("status: nextOrderStatus");
  });
});
