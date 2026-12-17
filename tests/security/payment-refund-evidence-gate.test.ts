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
    expect(payment).not.toMatch(/key:\\s*['"]refund['"]/);
    expect(payment).not.toMatch(/key:\\s*['"]verify['"]/);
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

  it("rejects refund status until an evidence-backed refund workflow exists", () => {
    const route = fs.readFileSync(path.resolve(process.cwd(), "src/app/api/payments/[id]/verify/route.ts"), "utf8");
    expect(route).toContain('const ALLOWED_STATUSES = new Set(["PAID", "FAILED"])');
    expect(route).toContain("refunds are currently unavailable pending evidence-backed reconciliation");
    expect(route).not.toContain('"REFUNDED"');
    expect(route).not.toContain("status: \"REFUNDED\"");
  });

  it("requires a reason and performs payment transition with an immutable audit record in one transaction", () => {
    const route = fs.readFileSync(path.resolve(process.cwd(), "src/app/api/payments/[id]/verify/route.ts"), "utf8");
    expect(route).toContain('const allowedFields = new Set(["status", "trackingCode", "reason"])');
    expect(route).toContain("A reason of 5–500 characters is required");
    expect(route).toContain("await db.$transaction(async (tx) =>");
    expect(route).toContain("await tx.payment.updateMany");
    expect(route).toContain("await tx.auditLog.create");
    expect(route).toContain("reason,");
  });
});
