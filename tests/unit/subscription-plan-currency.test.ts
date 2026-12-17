import { describe, expect, it } from "vitest";
import { parseSubscriptionPlanInput } from "@/lib/admin/subscription-plan-input";

describe("subscription plan currency", () => {
  it("defaults new plans to Toman (IRT)", () => {
    const result = parseSubscriptionPlanInput({ code: "PRO", nameFa: "حرفه‌ای" }, "create");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.currency).toBe("IRT");
  });

  it("rejects the legacy IRR marker until stored plan prices are reconciled", () => {
    const result = parseSubscriptionPlanInput({ currency: "IRR" }, "update");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("تطبیق واحد پول");
  });

  it("rejects currencies that the approved subscription catalogue does not support", () => {
    const result = parseSubscriptionPlanInput({ currency: "USD" }, "update");
    expect(result.ok).toBe(false);
  });
});
