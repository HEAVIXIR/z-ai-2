import { describe, expect, it } from "vitest";
import { serializeHomepageRequestForCache } from "@/lib/homepage-request-cache-serialization";

describe("homepage request cache serialization", () => {
  it("converts BigInt budgets and already-string dates into JSON-safe values", () => {
    const serialized = serializeHomepageRequestForCache({
      id: "request-1",
      budgetMin: 1250000000n,
      budgetMax: 2500000000n,
      deadline: "2026-12-31T12:00:00.000Z",
      publishedAt: new Date("2026-12-08T10:30:00.000Z"),
      title: "لودر",
    });

    expect(serialized).toMatchObject({
      id: "request-1",
      budgetMin: "1250000000",
      budgetMax: "2500000000",
      deadline: "2026-12-31T12:00:00.000Z",
      publishedAt: "2026-12-08T10:30:00.000Z",
      title: "لودر",
    });
    expect(() => JSON.stringify(serialized)).not.toThrow();
  });

  it("serializes Date deadlines and preserves already-string published dates", () => {
    const serialized = serializeHomepageRequestForCache({
      budgetMin: null,
      budgetMax: null,
      deadline: new Date("2026-12-31T12:00:00.000Z"),
      publishedAt: "2026-12-08T10:30:00.000Z",
    });
    expect(serialized.deadline).toBe("2026-12-31T12:00:00.000Z");
    expect(serialized.publishedAt).toBe("2026-12-08T10:30:00.000Z");
  });

  it("preserves null budget and date fields", () => {
    const serialized = serializeHomepageRequestForCache({
      id: "request-2",
      budgetMin: null,
      budgetMax: null,
      deadline: null,
      publishedAt: null,
    });

    expect(serialized).toMatchObject({
      budgetMin: null,
      budgetMax: null,
      deadline: null,
      publishedAt: null,
    });
    expect(JSON.parse(JSON.stringify(serialized))).toMatchObject({
      budgetMin: null,
      budgetMax: null,
      deadline: null,
      publishedAt: null,
    });
  });
});
