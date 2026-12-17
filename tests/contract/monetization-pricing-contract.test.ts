import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("HEAVIX monetization seed pricing and monthly quotas", () => {
  const seed = readFileSync("prisma/seed-phase6-7-automation-monetization.ts", "utf8");

  it("uses the approved monthly and annual catalogue prices in toman", () => {
    expect(seed).toContain("priceMonthly: 500000n");
    expect(seed).toContain("priceYearly: 5400000n");
    expect(seed).toContain("priceMonthly: 1000000n");
    expect(seed).toContain("priceYearly: 10800000n");
  });

  it("preserves the approved independent ordinary and featured monthly quotas", () => {
    expect(seed).toContain("monthlyOrdinaryListings: 2");
    expect(seed).toContain("monthlyOrdinaryListings: 4");
    expect(seed).toContain("featuredCredits: 4");
    expect(seed).toContain("featuredCredits: 8");
  });

  it("updates approved prices and quotas without overwriting other admin-managed entitlements", () => {
    expect(seed).toContain("priceMonthly: plan.priceMonthly");
    expect(seed).toContain("priceYearly: plan.priceYearly");
    expect(seed).toContain("monthlyOrdinaryListings: plan.monthlyOrdinaryListings");
    expect(seed).toContain("featuredCredits: plan.featuredCredits");
    expect(seed).not.toContain('where: { code: plan.code }, data: plan as any');
  });
});
