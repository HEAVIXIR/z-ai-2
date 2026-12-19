import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  decryptPaymentSecret: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: { siteSettings: { findUnique: mocks.findUnique } },
}));
vi.mock("@/lib/payment-gateway-secrets", () => ({
  decryptPaymentSecret: mocks.decryptPaymentSecret,
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
  vi.clearAllMocks();
});

beforeEach(() => {
  mocks.findUnique.mockResolvedValue(null);
  mocks.decryptPaymentSecret.mockImplementation(async (value: string) => value);
});

describe("ZarinPal environment isolation and currency units", () => {
  it("forces Preview to mock mode even when live merchant credentials are configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("HEAVIX_ENV", "preview");
    vi.stubEnv("ZARINPAL_MERCHANT_ID", "live-merchant-must-not-be-used");
    mocks.findUnique.mockResolvedValue({
      zarinpalEnabled: true,
      zarinpalMerchantIdEncrypted: "encrypted-live-merchant",
    });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { requestPayment, verifyPayment } = await import("@/lib/store-zarinpal");
    const request = await requestPayment({
      amount: 500_000,
      currency: "IRT",
      description: "Preview order",
      callbackUrl: "https://preview.example/api/store/callback",
      sandboxCallback: true,
    });
    const verification = await verifyPayment({
      authority: request.authority,
      status: "OK",
      amount: 500_000,
      currency: "IRT",
    });

    expect(request.method).toBe("MOCK");
    expect(request.authority).toMatch(/^MOCK-/);
    expect(request.gatewayUrl).toContain("payment=mock");
    expect(verification.success).toBe(true);
    expect(verification.refId).toMatch(/^MOCK-REF-/);
    expect(mocks.findUnique).not.toHaveBeenCalled();
    expect(mocks.decryptPaymentSecret).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps local development mock-only even when a merchant ID is present", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("HEAVIX_ENV", "development");
    vi.stubEnv("ZARINPAL_MERCHANT_ID", "live-merchant-must-not-be-used");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { requestPayment, verifyPayment } = await import("@/lib/store-zarinpal");
    const request = await requestPayment({
      amount: 500_000,
      currency: "IRT",
      description: "Local test",
      callbackUrl: "https://localhost/api/store/callback",
    });
    const verification = await verifyPayment({
      authority: request.authority,
      status: "NOK",
      amount: 500_000,
      currency: "IRT",
    });

    expect(request.method).toBe("MOCK");
    expect(verification.success).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("keeps production-like but non-Production environments mock-only", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("HEAVIX_ENV", "staging");
    vi.stubEnv("ZARINPAL_MERCHANT_ID", "live-merchant-must-not-be-used");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { requestPayment, verifyPayment } = await import("@/lib/store-zarinpal");
    const request = await requestPayment({
      amount: 500_000,
      currency: "IRT",
      description: "Staging test",
      callbackUrl: "https://staging.example/api/store/callback",
    });
    const verification = await verifyPayment({
      authority: request.authority,
      status: "OK",
      amount: 500_000,
      currency: "IRT",
    });

    expect(request.method).toBe("MOCK");
    expect(verification.success).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("uses configured merchant credentials only in Production and converts Toman to Rial at the provider boundary", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("HEAVIX_ENV", "production");
    vi.stubEnv("ZARINPAL_MERCHANT_ID", "production-merchant");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { authority: "A-IRT" } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { authority: "A-IRR" } }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: { code: 100, ref_id: 12345 } }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const { requestPayment, verifyPayment } = await import("@/lib/store-zarinpal");
    await requestPayment({
      amount: 500_000,
      currency: "IRT",
      description: "HEAVIX PRO monthly",
      callbackUrl: "https://heavix.example/api/payments/callback",
    });
    await requestPayment({
      amount: 5_000_000,
      currency: "IRR",
      description: "HEAVIX store order",
      callbackUrl: "https://heavix.example/api/store/callback",
    });

    const tomanRequest = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    const rialRequest = JSON.parse(String(fetchMock.mock.calls[1][1]?.body));
    expect(tomanRequest).toMatchObject({ amount: 5_000_000, currency: "IRR", merchant_id: "production-merchant" });
    expect(rialRequest).toMatchObject({ amount: 5_000_000, currency: "IRR", merchant_id: "production-merchant" });

    const verification = await verifyPayment({
      authority: "A-IRT",
      status: "OK",
      amount: 500_000,
      currency: "IRT",
    });
    expect(verification.success).toBe(true);
    const verifyRequest = JSON.parse(String(fetchMock.mock.calls[2][1]?.body));
    expect(verifyRequest).toMatchObject({ amount: 5_000_000, authority: "A-IRT", merchant_id: "production-merchant" });
  });

  it("fails closed in Production when no merchant configuration exists", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("HEAVIX_ENV", "production");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const { requestPayment, verifyPayment } = await import("@/lib/store-zarinpal");
    await expect(requestPayment({
      amount: 500_000,
      currency: "IRT",
      description: "No credentials",
      callbackUrl: "https://heavix.example/api/store/callback",
    })).rejects.toThrow("زرین‌پال هنوز توسط مدیر پیکربندی نشده است.");
    const verification = await verifyPayment({ authority: "AUTH", status: "OK", amount: 500_000, currency: "IRT" });
    expect(verification).toEqual({ refId: null, success: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
