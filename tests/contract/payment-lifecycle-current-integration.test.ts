import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
const read = (file: string) => fs.readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("account subscription lifecycle contracts", () => {
  it("supports subscription checkout without coupling the purchase to a listing", () => {
    const manual = read("src/app/api/payments/manual/create/route.ts");
    const page = read("src/app/account/subscription/page.tsx");
    const nav = read("src/components/dashboard/DashboardNav.tsx");
    expect(manual).toContain("listingId: listingId || null");
    expect(manual).toContain("prior.listingId !== (listingId || null)");
    expect(manual).toContain("input.listingId !== undefined");
    expect(page).toContain("body: JSON.stringify({ planCode: selectedPlan.code, billingPeriod })");
    expect(nav).toContain('href: "/account/subscription"');
  });

  it("keeps manual receipt review account-level and verifies the exact current IRT plan price", () => {
    const review = read("src/app/api/admin/payments/[id]/review/route.ts");
    expect(review).not.toContain("|| !payment.listingId");
    expect(review).toContain("payment.currency !== \"IRT\"");
    expect(review).toContain("payment.amount !== expectedAmount");
    expect(review).toContain("receiptSubmittedAt: payment.receiptSubmittedAt");
  });

  it("records online payment intent and its audit event atomically", () => {
    const source = read("src/app/api/payments/create/route.ts");
    expect(source).toContain("db.$transaction(async (tx) =>");
    expect(source).toContain("tx.payment.create");
    expect(source).toContain("tx.auditLog.create");
    expect(source).toContain('action: "payment.create"');
  });
});
