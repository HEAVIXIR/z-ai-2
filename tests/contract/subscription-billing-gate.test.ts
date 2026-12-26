import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (file: string) => fs.readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("subscription billing release gate", () => {
  it("rejects admin-created subscription payments", () => {
    const source = read("src/app/api/admin/payments/route.ts");
    expect(source).toContain('if (type === "SUBSCRIPTION")');
    expect(source).toContain('"SUBSCRIPTION_BILLING_UNAVAILABLE"');
    expect(source).not.toContain("premiumSubscription.updateMany");
  });

  it("blocks manual subscription settlement while the Production release flag is disabled", () => {
    const source = read("src/app/api/payments/[id]/verify/route.ts");
    expect(source).toContain("SubscriptionCheckoutDisabledError");
    expect(source).toContain("SUBSCRIPTION_CHECKOUT_DISABLED");
    expect(source).toContain('status === "PAID" && before.type === "SUBSCRIPTION"');
    expect(source).toContain('if (before.gateway !== "MANUAL")');
  });

  it("blocks approval of manual subscription receipts while the release gate is disabled", () => {
    const source = read("src/app/api/admin/payments/[id]/review/route.ts");
    expect(source).toContain('decision === "APPROVE" && !SUBSCRIPTION_CHECKOUT_ENABLED');
    expect(source).toContain('payment.currency !== "IRT"');
    expect(source).toContain("payment.amount !== expectedAmount");
    expect(source).toContain("receiptSubmittedAt: payment.receiptSubmittedAt");
  });

  it("allows only valid pre-existing pending gateway payments to settle after checkout is disabled", () => {
    const source = read("src/app/api/payments/gateway/callback/route.ts");
    expect(source).not.toContain("SUBSCRIPTION_CHECKOUT_ENABLED");
    expect(source).toContain("payment.amount !== expectedAmount");
    expect(source).toContain('payment.currency !== "IRT"');
    expect(source).toContain("!plan.active");
  });

  it("keeps generic admin actions fail-closed for subscription verification", () => {
    const source = read("src/lib/admin/action-engine.ts");
    expect(source).toContain("SUBSCRIPTION_BILLING_UNAVAILABLE");
    expect(source).toContain("String(before.type ?? '') === 'SUBSCRIPTION'");
    expect(source).not.toContain("txClient as any).premiumSubscription.updateMany");
  });

  it("exposes the server-owned gate to the account subscription page", () => {
    const options = read("src/app/api/payments/options/route.ts");
    const page = read("src/app/account/subscription/page.tsx");
    expect(options).toContain("SUBSCRIPTION_CHECKOUT_ENABLED");
    expect(options).toContain("subscriptionCheckout:");
    expect(page).toContain("options.subscriptionCheckout?.enabled === true");
    expect(page).toContain("disabled={!subscriptionCheckoutEnabled");
  });

  it("keeps the admin UI from offering generic subscription payment creation", () => {
    const source = read("src/app/admin/subscriptions/PaymentsAdminClient.tsx");
    expect(source).not.toContain('<option value="SUBSCRIPTION">');
    expect(source).toContain("p.type === \"SUBSCRIPTION\" && p.gateway === \"MANUAL\"");
  });
});
