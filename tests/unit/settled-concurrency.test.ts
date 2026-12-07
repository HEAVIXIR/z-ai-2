import { describe, expect, it } from "vitest";
import { settleWithConcurrency } from "@/lib/settled-concurrency";

const delay = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

describe("settleWithConcurrency", () => {
  it("caps active tasks and preserves the original item order", async () => {
    let active = 0;
    let peak = 0;
    const values = [30, 5, 20, 1];

    const results = await settleWithConcurrency(values, 2, async (value) => {
      active += 1;
      peak = Math.max(peak, active);
      await delay(value);
      active -= 1;
      return value;
    });

    expect(peak).toBe(2);
    expect(results.map((result) => result.status === "fulfilled" ? result.value : null)).toEqual(values);
  });

  it("captures a rejected task and continues processing the remaining items", async () => {
    const results = await settleWithConcurrency([1, 2, 3], 2, async (value) => {
      if (value === 2) throw new Error("upload failed");
      return value * 2;
    });

    expect(results[0]).toMatchObject({ status: "fulfilled", value: 2 });
    expect(results[1]).toMatchObject({ status: "rejected" });
    expect(results[2]).toMatchObject({ status: "fulfilled", value: 6 });
  });

  it("handles empty input and normalizes a non-positive concurrency limit", async () => {
    await expect(settleWithConcurrency([], 2, async (value: number) => value)).resolves.toEqual([]);
    await expect(settleWithConcurrency([1, 2], 0, async (value) => value)).resolves.toEqual([
      { status: "fulfilled", value: 1 },
      { status: "fulfilled", value: 2 },
    ]);
  });
});
