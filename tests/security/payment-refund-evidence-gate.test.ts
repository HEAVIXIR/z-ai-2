import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("marketplace refund evidence gate", () => {
  it("does not expose a status-only refund action for Payment", () => {
    const source = fs.readFileSync(path.resolve(process.cwd(), "src/lib/admin/resources/store-resources.ts"), "utf8");
    const start = source.indexOf("export const paymentConfig:");
    const end = source.indexOf("export const companyConfig:", start);
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
    const payment = source.slice(start, end);
    expect(payment).not.toMatch(/key:\s*['"]refund['"]/);
    expect(payment).not.toMatch(/key:\s*['"]verify['"]/);
    expect(payment).toContain("actions: []");
    expect(payment).not.toContain("'payment.refund'");
  });

  it("documents the evidence requirement and dedicated review path", () => {
    const source = fs.readFileSync(path.resolve(process.cwd(), "src/lib/admin/resources/store-resources.ts"), "utf8");
    const review = fs.readFileSync(path.resolve(process.cwd(), "src/app/api/admin/payments/[id]/review/route.ts"), "utf8");
    expect(source).toContain("immutable audit record");
    expect(source).toContain("dedicated evidence-review endpoint");
    expect(review).toContain("receiptUrl: payment.receiptUrl");
    expect(review).toContain("receiptSubmittedAt: payment.receiptSubmittedAt");
    expect(review).toContain("await tx.auditLog.create");
    expect(review).toContain("reason,");
  });

  it("disables the legacy status-only verification endpoint", () => {
    const legacy = fs.readFileSync(path.resolve(process.cwd(), "src/app/api/payments/[id]/verify/route.ts"), "utf8");
    expect(legacy).toContain("MANUAL_PAYMENT_REVIEW_REQUIRED");
    expect(legacy).toContain("{ status: 410 }");
    expect(legacy).not.toContain("db.payment.updateMany");
    expect(legacy).not.toContain("tx.auditLog.create");
  });
});
