import { describe, expect, it } from "vitest";
import fs from "node:fs";

const source = fs.readFileSync("src/app/api/payments/create/route.ts", "utf8");

describe("server-priced subscription payment intent audit contract", () => {
  it("creates the pending payment intent and audit event in one transaction", () => {
    expect(source).toContain("db.$transaction(async (tx) =>");
    expect(source).toContain("tx.payment.create");
    expect(source).toContain("tx.auditLog.create");
    expect(source).toContain('action: "payment.create"');
    expect(source).toContain('entityType: "Payment"');
    expect(source).toContain("created.amount.toString()");
  });

  it("does not expose idempotency keys or provider references in the audit snapshot", () => {
    const auditStart = source.indexOf('action: "payment.create"');
    const auditEnd = source.indexOf("reason:", auditStart);
    const audit = source.slice(auditStart, auditEnd);
    expect(audit).not.toContain("idempotencyKey");
    expect(audit).not.toContain("providerReference");
    expect(audit).not.toContain("gatewayUrl");
  });

  it("keeps the external gateway call outside the DB transaction and marks failures retryably", () => {
    const transactionEnd = source.indexOf("return created;\\n    });", source.indexOf("const payment = await db.$transaction"));
    const gatewayStart = source.indexOf("const gateway = await startGateway(payment.id);", transactionEnd);
    expect(transactionEnd).toBeGreaterThan(-1);
    expect(gatewayStart).toBeGreaterThan(transactionEnd);
    expect(source).toContain('where: { id: payment.id, status: "PENDING" }');
    expect(source).toContain('data: { status: "FAILED" }');
  });
});
