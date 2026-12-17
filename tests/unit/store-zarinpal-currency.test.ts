import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("ZarinPal currency units", () => {
  it("converts subscription Toman to Rial at the provider boundary and preserves explicit Rial store amounts", async () => {
    vi.stubEnv("ZARINPAL_MERCHANT_ID", "test-merchant");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("HEAVIX_ENV", "preview");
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
    expect(tomanRequest).toMatchObject({ amount: 5_000_000, currency: "IRR" });
    expect(rialRequest).toMatchObject({ amount: 5_000_000, currency: "IRR" });

    const verification = await verifyPayment({
      authority: "A-IRT",
      status: "OK",
      amount: 500_000,
      currency: "IRT",
    });
    expect(verification.success).toBe(true);
    const verifyRequest = JSON.parse(String(fetchMock.mock.calls[2][1]?.body));
    expect(verifyRequest).toMatchObject({ amount: 5_000_000, authority: "A-IRT" });
  });
});
