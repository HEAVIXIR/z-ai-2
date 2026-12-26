import { describe, expect, it } from "vitest";
import { formatCompactPrice, formatListingPrice } from "@/lib/format";

describe("formatListingPrice", () => {
  it("uses the declared non-fixed price type even when a placeholder amount exists", () => {
    expect(formatListingPrice(1n, "CALL_FOR_PRICE")).toBe("تماس بگیرید");
    expect(formatListingPrice(1n, "NEGOTIABLE")).toBe("توافقی");
    expect(formatListingPrice(1n, "AUCTION")).toBe("مزایده");
  });

  it("does not present a one-Toman sentinel as a fixed asking price", () => {
    expect(formatListingPrice(1n, "FIXED")).toBe("تماس بگیرید");
    expect(formatListingPrice(0n, "FIXED")).toBe("تماس بگیرید");
  });

  it("preserves valid fixed prices", () => {
    expect(formatListingPrice(1_600_000_000n, "FIXED")).toBe(formatCompactPrice(1_600_000_000n));
  });
});
