import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (file: string) =>
  fs.readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("subscription billing release gate", () => {
  it("rejects manual subscription payment creation at the API boundary", () => {
    const source = read("src/app/api/admin/payments/route.ts");
    expect(source).toContain('if (type === "SUBSCRIPTION")');
    expect(source).toContain('"SUBSCRIPTION_BILLING_UNAVAILABLE"');
    expect(source).toContain('["PROMOTION", "LEAD_FEE", "INSPECTION_FEE"]');
    expect(source).not.toContain("premiumSubscription.updateMany");
  });

  it("disables legacy status-only settlement and routes manual subscription receipts through evidence review", () => {
    const legacy = read("src/app/api/payments/[id]/verify/route.ts");
    const review = read("src/app/api/admin/payments/[id]/review/route.ts");
    expect(legacy).toContain('code: "MANUAL_PAYMENT_REVIEW_REQUIRED"');
    expect(legacy).toContain("{ status: 410 }");
    expect(legacy).not.toContain("premiumSubscription.updateMany");
    expect(review).toContain('["SUBSCRIPTION", "FEATURED_LISTING"].includes(payment.type)');
    expect(review).toContain("receiptSubmittedAt: payment.receiptSubmittedAt");
    expect(review).toContain("tx.premiumSubscription.upsert");
  });

  it("keeps the generic admin action engine fail-closed for subscription verification", () => {
    const source = read("src/lib/admin/action-engine.ts");
    expect(source).toContain("SUBSCRIPTION_BILLING_UNAVAILABLE");
    expect(source).toContain("String(before.type ?? '') === 'SUBSCRIPTION'");
    expect(source).not.toContain("txClient as any).premiumSubscription.updateMany");
  });

  it("prevents a pending gateway callback from activating a subscription while checkout is disabled", () => {
    const source = read("src/app/api/payments/gateway/callback/route.ts");
    expect(source).toContain("SUBSCRIPTION_CHECKOUT_ENABLED");
    expect(source).toContain('if (payment.type === "SUBSCRIPTION" && !SUBSCRIPTION_CHECKOUT_ENABLED) return fail();');
    expect(source.indexOf('if (payment.status === "PAID") return success()')).toBeLessThan(
      source.indexOf('if (payment.type === "SUBSCRIPTION" && !SUBSCRIPTION_CHECKOUT_ENABLED) return fail();'),
    );
    expect(source.indexOf("if (!SUBSCRIPTION_CHECKOUT_ENABLED) return fail()")).toBeLessThan(
      source.indexOf("await verifyPayment("),
    );
  });

  it("does not offer manual subscription payments in the admin UI", () => {
    const source = read("src/app/admin/subscriptions/PaymentsAdminClient.tsx");
    expect(source).not.toContain('<option value="SUBSCRIPTION">');
    expect(source).not.toContain("subscriptionId: form.subscriptionId");
    expect(source).toContain("FEATURED_LISTING");
    expect(source).toContain('p.type === "SUBSCRIPTION"');
    expect(source).toContain('p.type === "SUBSCRIPTION" && p.gateway === "MANUAL"');
    expect(source).toContain("در انتظار ارسال رسید");
    expect(source).toContain("disabled={busy === p.id || !p.receiptUrl}");
  });
});
