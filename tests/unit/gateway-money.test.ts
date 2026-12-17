import { describe, expect, it } from "vitest";
import { toGatewayRialAmount } from "@/lib/gateway-money";

describe("Toman to Rial gateway boundary", () => {
  it.each([[100_000, 1_000_000], [1_000, 10_000], [100, 1_000], [10, 100], [1, 10]])(
    "converts %i Toman to %i Rial exactly once",
    (toman, rial) => expect(toGatewayRialAmount(toman, "IRT")).toBe(rial),
  );

  it("leaves already-Rial amounts unchanged", () => {
    expect(toGatewayRialAmount(1_000_000, "IRR")).toBe(1_000_000);
  });

  it.each([0, -1, 1.5, Number.MAX_SAFE_INTEGER])("rejects unsafe or invalid amount %s", (amount) => {
    expect(() => toGatewayRialAmount(amount, "IRT")).toThrow();
  });
});
