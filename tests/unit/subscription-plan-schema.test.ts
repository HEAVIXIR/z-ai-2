import { describe, expect, it } from "vitest";
import { isSubscriptionPlanSchemaUnavailable } from "@/lib/admin/subscription-plan-schema";

describe("subscription plan schema readiness", () => {
  it("recognizes the missing monthly quota column", () => {
    expect(isSubscriptionPlanSchemaUnavailable({
      code: "P2022",
      message: "The column `SubscriptionPlan.monthlyOrdinaryListings` does not exist in the current database.",
      meta: { column: "monthlyOrdinaryListings", modelName: "SubscriptionPlan" },
    })).toBe(true);
  });

  it("recognizes PostgreSQL undefined-column errors for the plan quota", () => {
    expect(isSubscriptionPlanSchemaUnavailable({
      code: "42703",
      message: 'column "monthlyOrdinaryListings" does not exist',
      meta: { column: "monthlyOrdinaryListings", table: "SubscriptionPlan" },
    })).toBe(true);
  });

  it("does not hide unrelated database failures", () => {
    expect(isSubscriptionPlanSchemaUnavailable({
      code: "P2022",
      message: "The column User.email does not exist.",
      meta: { column: "email", modelName: "User" },
    })).toBe(false);
    expect(isSubscriptionPlanSchemaUnavailable(new Error("Connection timeout"))).toBe(false);
  });
});
