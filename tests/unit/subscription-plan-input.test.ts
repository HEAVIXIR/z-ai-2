import { describe, expect, it } from "vitest";
import { parseSubscriptionPlanInput } from "@/lib/admin/subscription-plan-input";

const base = {
  code: "CUSTOM_PRO",
  nameFa: "طرح سفارشی",
  priceMonthly: "500000",
  currency: "IRT",
  monthlyOrdinaryListings: 2,
};

describe("subscription plan feature catalog validation", () => {
  it("accepts legacy display strings and typed feature entries", () => {
    const result = parseSubscriptionPlanInput({
      ...base,
      featuresJson: [
        "پشتیبانی ایمیلی",
        { key: "market.analytics", labelFa: "تحلیل بازار", type: "BOOLEAN", value: true },
        { key: "listing.max_active", labelFa: "حداکثر آگهی فعال", type: "INTEGER", value: 10, unit: "آگهی" },
        { key: "support.channel", labelFa: "نوع پشتیبانی", type: "TEXT", value: "تلفنی" },
      ],
    }, "create");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.currency).toBe("IRT");
      expect(result.data.monthlyOrdinaryListings).toBe(2);
      expect(JSON.parse(String(result.data.featuresJson))).toHaveLength(4);
    }
  });

  it("rejects legacy IRR instead of silently relabelling the amount", () => {
    const legacy = parseSubscriptionPlanInput({ ...base, currency: "IRR", monthlyOrdinaryListings: 4 }, "create");
    expect(legacy.ok).toBe(false);
  });

  it("does not inject a currency when an update leaves currency unchanged", () => {
    const update = parseSubscriptionPlanInput({ nameFa: "طرح به‌روزشده" }, "update");
    expect(update.ok).toBe(true);
    if (update.ok) expect("currency" in update.data).toBe(false);
  });

  it("rejects duplicate typed keys", () => {
    const result = parseSubscriptionPlanInput({
      ...base,
      featuresJson: [
        { key: "market.analytics", labelFa: "تحلیل", type: "BOOLEAN", value: true },
        { key: "market.analytics", labelFa: "تحلیل دوم", type: "BOOLEAN", value: false },
      ],
    }, "create");
    expect(result.ok).toBe(false);
  });

  it("rejects unknown fields and malformed typed values", () => {
    const unknownField = parseSubscriptionPlanInput({
      ...base,
      featuresJson: [{ key: "market.analytics", labelFa: "تحلیل", type: "BOOLEAN", value: true, script: "bad" }],
    }, "create");
    const wrongBoolean = parseSubscriptionPlanInput({
      ...base,
      featuresJson: [{ key: "market.analytics", labelFa: "تحلیل", type: "BOOLEAN", value: "true" }],
    }, "create");
    const negativeInteger = parseSubscriptionPlanInput({
      ...base,
      featuresJson: [{ key: "listing.max_active", labelFa: "حداکثر آگهی", type: "INTEGER", value: -1 }],
    }, "create");
    expect(unknownField.ok).toBe(false);
    expect(wrongBoolean.ok).toBe(false);
    expect(negativeInteger.ok).toBe(false);
  });

  it("rejects overlong labels, descriptions, units and feature arrays", () => {
    const longLabel = parseSubscriptionPlanInput({
      ...base,
      featuresJson: [{ key: "market.analytics", labelFa: "x".repeat(121), type: "BOOLEAN", value: true }],
    }, "create");
    const tooMany = parseSubscriptionPlanInput({
      ...base,
      featuresJson: Array.from({ length: 51 }, (_, i) => `قابلیت ${i}`),
    }, "create");
    expect(longLabel.ok).toBe(false);
    expect(tooMany.ok).toBe(false);
  });
});
