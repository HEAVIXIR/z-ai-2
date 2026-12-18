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
    expect(source).toContain('const ALLOWED = ["PROMOTION", "LEAD_FEE", "INSPECTION_FEE"]');
    expect(source).not.toContain("premiumSubscription.updateMany");
  });

  it("limits legacy subscription settlement to validated manual payments in the direct API", () => {
    const source = read("src/app/api/payments/[id]/verify/route.ts");
    expect(source).toContain('status === "PAID" && before.type === "SUBSCRIPTION"');
    expect(source).toContain("SubscriptionCheckoutDisabledError");
    expect(source).toContain("SUBSCRIPTION_CHECKOUT_DISABLED");
    expect(source).toContain('if (before.gateway !== "MANUAL")');
    expect(source).toContain("Subscription payment snapshot is incomplete.");
    expect(source).not.toContain("tx.premiumSubscription.updateMany");
  });

  it("keeps the generic admin action engine fail-closed for subscription verification", () => {
    const source = read("src/lib/admin/action-engine.ts");
    expect(source).toContain("SUBSCRIPTION_BILLING_UNAVAILABLE");
    expect(source).toContain("String(before.type ?? '') === 'SUBSCRIPTION'");
    expect(source).not.toContain("txClient as any).premiumSubscription.updateMany");
  });

  it("allows only valid pre-existing pending subscription callbacks and preserves the settlement boundary", () => {
    const source = read("src/app/api/payments/gateway/callback/route.ts");
    expect(source).not.toContain("SUBSCRIPTION_CHECKOUT_ENABLED");
    expect(source).toContain('const expectedAmount = period === "YEARLY" ? plan?.priceYearly : plan?.priceMonthly;');
    expect(source).toContain("payment.amount !== expectedAmount");
    expect(source).toContain('payment.currency !== "IRT"');
    expect(source).toContain("!plan.active");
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
  it("does not expose legacy IRR plan rows as Toman", () => {
    const source = read("src/app/api/subscription-plans/route.ts");
    expect(source).toContain('where: { active: true, currency: "IRT" }');
    expect(source).toContain("currency: plan.currency");
    expect(source).not.toContain('currency: "IRT",');
  });

  it("passes the Toman ledger unit explicitly to provider verification for pending payments", () => {
    const source = read("src/app/api/payments/gateway/callback/route.ts");
    expect(source).toContain('verifyPayment({ authority, status, amount, currency: "IRT" })');
  });

  it("rejects legacy IRR plan rows in manual subscription checkout", () => {
    const source = read("src/app/api/payments/manual/create/route.ts");
    expect(source).toContain('plan.currency !== "IRT"');
    expect(source).not.toContain('["IRR", "IRT"]');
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

  it("keeps Preview subscription checkout sandbox-only and Production disabled by default", () => {
    const readiness = read("src/lib/subscription-billing-readiness.ts");
    const adapter = read("src/lib/store-zarinpal.ts");
    expect(readiness).toContain('process.env.HEAVIX_ENV !== "production" || productionCheckoutExplicitlyEnabled');
    expect(readiness).toContain('process.env.HEAVIX_SUBSCRIPTION_CHECKOUT_PRODUCTION === "true"');
    expect(readiness).not.toContain("SUBSCRIPTION_CHECKOUT_ENABLED = true;");
    expect(readiness).not.toContain("SUBSCRIPTION_CHECKOUT_ENABLED = false;");
    expect(adapter).toContain('process.env.NODE_ENV !== "production" || process.env.HEAVIX_ENV !== "production"');
  });

  it("publishes the server-owned subscription checkout release gate to the account UI", () => {
    const options = read("src/app/api/payments/options/route.ts");
    const page = read("src/app/account/subscription/page.tsx");
    expect(options).toContain("SUBSCRIPTION_CHECKOUT_ENABLED");
    expect(options).toContain("subscriptionCheckout:");
    expect(page).toContain("options.subscriptionCheckout?.enabled === true");
    expect(page).toContain("disabled={!subscriptionCheckoutEnabled");
    expect(page).toContain("خرید اشتراک پولی موقتاً غیرفعال است");
  });

});