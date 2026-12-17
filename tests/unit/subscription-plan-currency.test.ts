import { describe, expect, it } from "vitest";
import { parseSubscriptionPlanInput } from "@/lib/admin/subscription-plan-input";

describe("subscription plan currency", () => {
  it("defaults new plans to Toman (IRT)", () => {
    const result = parseSubscriptionPlanInput({ code: "PRO", nameFa: "حرفه‌ای" }, "create");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.currency).toBe("IRT");
  });

  it("normalizes the legacy IRR marker to IRT for existing Toman-priced plans", () => {
    const result = parseSubscriptionPlanInput({ currency: "IRR" }, "update");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.currency).toBe("IRT");
  });

  it("rejects currencies that the approved subscription catalogue does not support", () => {
    const result = parseSubscriptionPlanInput({ currency: "USD" }, "update");
    expect(result.ok).toBe(false);
  });
});
