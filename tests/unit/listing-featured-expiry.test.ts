import { describe, expect, it } from "vitest";
import { addOneCalendarMonth } from "@/lib/listing-featured-expiry";

describe("addOneCalendarMonth", () => {
  it("clamps January 31 to the final day of February", () => {
    expect(addOneCalendarMonth(new Date("2026-01-31T12:34:56.000Z")).toISOString())
      .toBe("2026-02-28T12:34:56.000Z");
  });

  it("preserves leap day when the next month supports it", () => {
    expect(addOneCalendarMonth(new Date("2024-01-31T08:00:00.000Z")).toISOString())
      .toBe("2024-02-29T08:00:00.000Z");
  });

  it("clamps 31-day months to a 30-day target month", () => {
    expect(addOneCalendarMonth(new Date("2026-08-31T00:00:00.000Z")).toISOString())
      .toBe("2026-09-30T00:00:00.000Z");
  });
});
