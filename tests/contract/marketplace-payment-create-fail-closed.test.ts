import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (file: string) => fs.readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("Marketplace subscription checkout server-side pricing contract", () => {
  it("uses active canonical IRT plan prices and never trusts a client amount", () => {
    const source = read("src/app/api/payments/create/route.ts");
    expect(source).toContain('currency: "IRT"');
    expect(source).toContain("plan.priceMonthly");
    expect(source).toContain("plan.priceYearly");
    expect(source).toContain("requestPayment");
    expect(source).toContain("expectedSubscriptionId");
    expect(source).toContain("existing.providerReference");
    expect(source).toContain('req.headers.get("Idempotency-Key")');
    expect(source).toContain('status: "PENDING"');
    expect(source).toContain("amount > BigInt(Math.floor(Number.MAX_SAFE_INTEGER / 10))");
    expect(source).not.toContain("body.amount");
    expect(source).not.toContain("input.amount");
    expect(source).not.toContain("parseBig(body.amount)");
  });

  it("gates new subscription checkout before database or payment side effects", () => {
    const readiness = read("src/lib/subscription-billing-readiness.ts");
    const source = read("src/app/api/payments/create/route.ts");
    const manual = read("src/app/api/payments/manual/create/route.ts");
    const gate = source.indexOf("if (!SUBSCRIPTION_CHECKOUT_ENABLED)");
    expect(readiness).toContain('process.env.HEAVIX_ENV !== "production" || productionCheckoutExplicitlyEnabled');
    expect(readiness).toContain('process.env.HEAVIX_SUBSCRIPTION_CHECKOUT_PRODUCTION === "true"');
    expect(readiness).not.toContain("SUBSCRIPTION_CHECKOUT_ENABLED = true;");
    expect(gate).toBeGreaterThan(-1);
    expect(gate).toBeLessThan(source.indexOf("db.subscriptionPlan.findFirst"));
    expect(gate).toBeLessThan(source.indexOf("tx.payment.create"));
    expect(manual).toContain("if (!SUBSCRIPTION_CHECKOUT_ENABLED)");
  });

  it("activates only exact active IRT plan snapshots after provider verification", () => {
    const callback = read("src/app/api/payments/gateway/callback/route.ts");
    expect(callback).toContain('const expectedAmount = period === "YEARLY" ? plan?.priceYearly : plan?.priceMonthly;');
    expect(callback).toContain("!plan.active");
    expect(callback).toContain('plan.currency !== "IRT"');
    expect(callback).toContain("payment.amount !== expectedAmount");
    expect(callback).toContain('payment.currency !== "IRT"');
    expect(callback).toContain('verifyPayment({ authority, status, amount, currency: "IRT" })');
    expect(callback).not.toContain("SUBSCRIPTION_CHECKOUT_ENABLED");
  });

  it("does not expose legacy IRR plan rows as Toman", () => {
    const catalogue = read("src/app/api/subscription-plans/route.ts");
    expect(catalogue).toContain('where: { active: true, currency: "IRT" }');
    expect(catalogue).toContain("currency: plan.currency");
    expect(catalogue).not.toContain('currency: "IRT",');
  });
});
