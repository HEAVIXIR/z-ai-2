import { describe, expect, it } from "vitest";
import { addSubscriptionPeriod } from "@/lib/subscription-period";

describe("calendar subscription periods", () => {
  it("clamps monthly billing at the end of short months", () => {
    expect(addSubscriptionPeriod(new Date("2026-01-31T12:00:00.000Z"), "MONTHLY").toISOString())
      .toBe("2026-02-28T12:00:00.000Z");
    expect(addSubscriptionPeriod(new Date("2024-01-31T12:00:00.000Z"), "MONTHLY").toISOString())
      .toBe("2024-02-29T12:00:00.000Z");
  });

  it("preserves the original month-end anchor across monthly renewals", () => {
    const febExpiry = addSubscriptionPeriod(new Date("2026-01-31T12:00:00.000Z"), "MONTHLY", 31);
    expect(febExpiry.toISOString()).toBe("2026-02-28T12:00:00.000Z");
    expect(addSubscriptionPeriod(febExpiry, "MONTHLY", 31).toISOString()).toBe("2026-03-31T12:00:00.000Z");
  });

  it("clamps leap-day annual renewals to the final day of February", () => {
    expect(addSubscriptionPeriod(new Date("2024-02-29T09:30:00.000Z"), "YEARLY").toISOString())
      .toBe("2025-02-28T09:30:00.000Z");
  });

  it("preserves the UTC time and advances across year boundaries", () => {
    expect(addSubscriptionPeriod(new Date("2026-12-08T17:45:00.000Z"), "MONTHLY").toISOString())
      .toBe("2027-01-08T17:45:00.000Z");
  });
});
