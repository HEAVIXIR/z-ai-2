import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("HEAVIX monetization seed pricing", () => {
  const seed = readFileSync("prisma/seed-phase6-7-automation-monetization.ts", "utf8");

  it("uses the owner-approved monthly Pro and Premium prices in toman", () => {
    expect(seed).toContain("priceMonthly: 500000n");
    expect(seed).toContain("priceMonthly: 1000000n");
  });

  it("sets annual prices to the documented 10 percent commitment discount", () => {
    expect(seed).toContain("priceYearly: 5400000n");
    expect(seed).toContain("priceYearly: 10800000n");
  });

  it("does not bundle featured listings into subscriptions", () => {
    expect(seed).toContain("featuredCredits: 0");
    expect(seed).not.toContain("۲ آگهی ویژه ماهانه");
    expect(seed).not.toContain("۵ آگهی ویژه ماهانه");
  });
});
