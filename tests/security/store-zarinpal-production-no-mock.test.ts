import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({
  db: {
    siteSettings: {
      findUnique: vi.fn().mockResolvedValue(null),
    },
  },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("Store Zarinpal mock gateway environment boundary", () => {
  it("fails closed in production when owner and environment merchant configuration are absent", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("HEAVIX_ENV", "production");
    vi.stubEnv("ZARINPAL_MERCHANT_ID", "");

    const gateway = await import("@/lib/store-zarinpal");

    await expect(gateway.requestPayment({
      amount: 100_000,
      description: "test",
      callbackUrl: "https://heavix.ir/callback",
    })).rejects.toThrow(/پیکربندی نشده/);
    await expect(gateway.verifyPayment({
      authority: "MOCK-forged",
      status: "OK",
      amount: 100_000,
    })).resolves.toEqual({ refId: null, success: false });
  });

  it("keeps mock mode available only outside production and uses an opaque random authority", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("HEAVIX_ENV", "");
    vi.stubEnv("ZARINPAL_MERCHANT_ID", "");

    const gateway = await import("@/lib/store-zarinpal");
    const result = await gateway.requestPayment({
      amount: 100_000,
      description: "test",
      callbackUrl: "http://localhost:3000/callback",
    });

    expect(result.authority).toMatch(/^MOCK-[0-9]+-[a-f0-9]{32}$/);
    expect(result.method).toBe("MOCK");
  });

  it("does not use Math.random for payment authorities", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const source = fs.readFileSync(
      path.resolve(process.cwd(), "src/lib/store-zarinpal.ts"),
      "utf8",
    );
    expect(source).toContain('import { randomBytes } from "node:crypto"');
    expect(source).not.toContain("Math.random");
  });
});
