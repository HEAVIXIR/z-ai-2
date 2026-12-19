import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (file: string) => readFileSync(file, "utf8");

describe("customer-facing subscription purchase path", () => {
  const page = read("src/app/plans/page.tsx");
  const client = read("src/app/plans/PlansPageClient.tsx");
  const navigation = read("src/components/dashboard/DashboardNav.tsx");
  const checkout = read("src/app/api/payments/create/route.ts");
  const callback = read("src/app/api/payments/gateway/callback/route.ts");

  it("publishes active plan data and the exact monthly quota fields", () => {
    expect(page).toContain('where: { active: true, currency: "IRT" }');
    expect(page).toContain("monthlyOrdinaryListings: true");
    expect(page).toContain("featuredCredits: true");
    expect(page).toContain("priceMonthly: plan.priceMonthly.toString()");
    expect(client).toContain("plan.monthlyOrdinaryListings");
    expect(client).toContain("plan.featuredCredits");
    expect(client).toContain("plan.maxListings");
    expect(client).toContain("authenticated && !quotaExempt && activePlanCode === plan.code");
    expect(client).toContain("حساب مالک / مدیر · دسترسی نامحدود");
    expect(page).toContain("const quotaExempt = user ? await isAdmin(user.id) : false;");
  });

  it("makes subscription plans discoverable from the account and listing wizard", () => {
    expect(navigation).toContain('{ href: "/plans", label: "طرح‌ها و اشتراک‌ها"');
    expect(read("src/app/listings/new/NewListingWizard.tsx")).toContain('href="/plans"');
  });

  it("uses the server-priced, idempotent subscription checkout endpoint", () => {
    expect(client).toContain('fetch("/api/payments/create"');
    expect(client).toContain('"Idempotency-Key": crypto.randomUUID()');
    expect(client).toContain("planCode: plan.code, billingPeriod: period");
    expect(checkout).toContain('db.subscriptionPlan.findFirst({ where: { code: planCode, active: true, currency: "IRT" } })');
    expect(checkout).toContain('type: "SUBSCRIPTION"');
    expect(checkout).toContain("amount,");
    expect(checkout).toContain("idempotencyKey,");
  });

  it("grants the purchased plan's configured featured credits only after verified payment", () => {
    expect(callback).toContain('verifyPayment({ authority, status, amount, currency: "IRT" })');
    expect(callback).toContain("payment.amount !== expectedAmount");
    expect(callback).toContain('payment.currency !== "IRT"');
    expect(callback).toContain("featuredCredits: plan.featuredCredits");
    expect(callback).toContain("analyticsAccess: plan.analyticsAccess");
    expect(callback).toContain("priorityLeads: plan.priorityLeads");
  });
});
