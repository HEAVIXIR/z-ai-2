import { afterEach, describe, expect, it, vi } from "vitest";
import { isSmsIrConfigured, normalizeSmsIrMobile, sendSmsIrVerification } from "@/lib/smsir";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("SMS.ir provider adapter", () => {
  it("normalizes Iranian mobile numbers, including Persian digits and country prefixes", () => {
    expect(normalizeSmsIrMobile("۰۹۱۲۳۴۵۶۷۸۹")).toBe("09123456789");
    expect(normalizeSmsIrMobile("+989123456789")).toBe("09123456789");
    expect(normalizeSmsIrMobile("00989123456789")).toBe("09123456789");
    expect(normalizeSmsIrMobile("9123456789")).toBe("09123456789");
    expect(normalizeSmsIrMobile("02112345678")).toBeNull();
    expect(normalizeSmsIrMobile("12345")).toBeNull();
  });

  it("remains disabled until API key and positive template ID are configured", () => {
    vi.stubEnv("SMSIR_API_KEY", "");
    vi.stubEnv("SMSIR_OTP_TEMPLATE_ID", "123");
    expect(isSmsIrConfigured()).toBe(false);
    vi.stubEnv("SMSIR_API_KEY", "test-key");
    vi.stubEnv("SMSIR_OTP_TEMPLATE_ID", "0");
    expect(isSmsIrConfigured()).toBe(false);
    vi.stubEnv("SMSIR_OTP_TEMPLATE_ID", "123456");
    expect(isSmsIrConfigured()).toBe(true);
  });

  it("sends a templated Verify request and checks provider application status", async () => {
    vi.stubEnv("SMSIR_API_KEY", "test-api-key");
    vi.stubEnv("SMSIR_OTP_TEMPLATE_ID", "123456");
    vi.stubEnv("SMSIR_OTP_PARAMETER_NAME", "OTP");
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: 1, message: "ok" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await sendSmsIrVerification("09123456789", "123456");
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.sms.ir/v1/send/verify");
    expect(new Headers(init.headers).get("x-api-key")).toBe("test-api-key");
    expect(init.redirect).toBe("error");
    expect(JSON.parse(String(init.body))).toEqual({
      mobile: "09123456789",
      templateId: 123456,
      parameters: [{ name: "OTP", value: "123456" }],
    });
  });

  it("rejects HTTP 200 when SMS.ir reports an application-level failure", async () => {
    vi.stubEnv("SMSIR_API_KEY", "test-api-key");
    vi.stubEnv("SMSIR_OTP_TEMPLATE_ID", "123456");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: 0, message: "rejected" }), { status: 200 }),
    ));
    await expect(sendSmsIrVerification("09123456789", "123456")).rejects.toThrow();
  });
});
