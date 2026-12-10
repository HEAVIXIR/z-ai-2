import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const client = readFileSync("src/app/admin/subscriptions/PlansAdminClient.tsx", "utf8");
const parser = readFileSync("src/lib/admin/subscription-plan-input.ts", "utf8");
const api = readFileSync("src/app/api/admin/subscription-plans/route.ts", "utf8");
const apiDetail = readFileSync("src/app/api/admin/subscription-plans/[id]/route.ts", "utf8");

describe("admin subscription ordinary listing quota control", () => {
  it("keeps the ordinary monthly quota independent from featured credits", () => {
    expect(client).toContain("monthlyOrdinaryListings: number");
    expect(client).toContain("monthlyOrdinaryListings: Number(form.monthlyOrdinaryListings) || 0");
    expect(client).toContain("آگهی عادی ماهانه");
    expect(client).toContain("آگهی ویژه ماهانه");
    expect(client).toContain('set("monthlyOrdinaryListings", e.target.value)');
  });

  it("validates and persists the new quota through the existing admin API", () => {
    expect(parser).toContain("monthlyOrdinaryListings");
    expect(api).toContain("parseSubscriptionPlanInput");
    expect(api).toContain("...plan");
  });

  it("returns a clear 503 until the Preview monthly quota column exists", () => {
    expect(api).toContain("isSubscriptionPlanSchemaUnavailable");
    expect(api).toContain("SUBSCRIPTION_PLAN_SCHEMA_UNAVAILABLE");
    expect(api).toContain("status: 503");
    expect(apiDetail).toContain("isSubscriptionPlanSchemaUnavailable");
    expect(apiDetail).toContain("SUBSCRIPTION_PLAN_SCHEMA_UNAVAILABLE");
  });

  it("does not replace existing plan features or settings", () => {
    for (const field of ["featuredCredits", "analyticsAccess", "aiAssistantAccess", "priorityLeads", "companyPage", "maxListings", "maxImages", "verifiedBadge", "supportLevel", "featuresJson"]) {
      expect(client).toContain(field);
    }
  });
});
