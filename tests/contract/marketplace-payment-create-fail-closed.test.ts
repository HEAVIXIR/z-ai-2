import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (file: string) => fs.readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("Marketplace subscription checkout server-side pricing contract", () => {
  it("uses active server-owned plan prices and never trusts a client amount", () => {
    const source = read("src/app/api/payments/create/route.ts");
    expect(source).toContain("db.subscriptionPlan.findFirst");
    expect(source).toContain("plan.priceMonthly");
    expect(source).toContain("plan.priceYearly");
    expect(source).toContain("requestPayment");
    expect(source).toContain("expectedSubscriptionId");
    expect(source).toContain("existing.providerReference");
    expect(source).toContain("retryable: existing.status === \"FAILED\"");
    expect(source).toContain("retryable: true");
    expect(source).toContain('req.headers.get("Idempotency-Key")');
    expect(source).toContain('status: "PENDING"');
    expect(source).toContain('listing?.status !== "PENDING_PAYMENT"');
    expect(source).toContain('purpose === "FEATURED_LISTING"');
    expect(source).toContain('type: "FEATURED_LISTING"');
    expect(source).toContain("FEATURED_LISTING_PRICE_TOMAN");
    expect(source).not.toContain("body.amount");
    expect(source).not.toContain("input.amount");
    expect(source).not.toContain("parseBig(body.amount)");
  });

  it("fails closed before creating a payment until the billing contract is approved", () => {
    const readiness = read("src/lib/subscription-billing-readiness.ts");
    const source = read("src/app/api/payments/create/route.ts");
    const catalogue = read("src/app/api/subscription-plans/route.ts");
    const gate = source.indexOf("if (!SUBSCRIPTION_CHECKOUT_ENABLED)");
    expect(readiness).toContain("SUBSCRIPTION_CHECKOUT_ENABLED = true");
    expect(source).toContain("SUBSCRIPTION_CHECKOUT_DISABLED");
    expect(gate).toBeGreaterThan(-1);
    expect(gate).toBeLessThan(source.indexOf("db.subscriptionPlan.findFirst"));
    expect(gate).toBeLessThan(source.indexOf("db.payment.create"));
    expect(catalogue).toContain("checkoutEnabled: SUBSCRIPTION_CHECKOUT_ENABLED");
  });

  it("activates entitlements only after provider verification and an atomic pending-to-paid transition", () => {
    const callback = read("src/app/api/payments/gateway/callback/route.ts");
    expect(callback).toContain("verifyPayment");
    expect(callback).toContain('payment.type === "FEATURED_LISTING"');
    expect(callback).toContain('featuredSource: "PAID"');
    expect(callback).toContain('quotaType: "FEATURED"');
    expect(callback).toContain('status: "PENDING"');
    expect(callback).toContain('status: "PAID"');
    expect(callback).toContain("tx.premiumSubscription.upsert");
    expect(callback).toContain('status: "PENDING_PAYMENT"');
    expect(callback).toContain('data: { status: "PENDING" }');
    expect(callback).toContain("providerReference: authority");
    expect(callback).toContain('!["ZARINPAL", "MOCK"].includes(payment.gateway ?? "")');
    expect(callback).toContain("payment.planCode !== plan.code");
    expect(callback).toContain("payment.billingPeriod !== period");
  });

  it("keeps plan prices public but exposes only active plan catalogue fields", () => {
    const catalogue = read("src/app/api/subscription-plans/route.ts");
    expect(catalogue).toContain('where: { active: true }');
    expect(catalogue).toContain("priceMonthly");
    expect(catalogue).toContain("priceYearly");
  });
});
