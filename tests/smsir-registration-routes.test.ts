import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  checkCsrf: vi.fn(),
  checkSmsSendAbuse: vi.fn(),
  rateLimit: vi.fn(),
  retryAfterSeconds: vi.fn(),
  getClientIp: vi.fn(),
  rateLimitKey: vi.fn(),
  userFindUnique: vi.fn(),
  verificationFindFirst: vi.fn(),
  verificationUpdateMany: vi.fn(),
  verificationCreate: vi.fn(),
  userUpdateMany: vi.fn(),
  transaction: vi.fn(),
  hashPassword: vi.fn(),
  verifyPassword: vi.fn(),
  isSmsIrConfigured: vi.fn(),
  normalizeSmsIrMobile: vi.fn(),
  sendSmsIrVerification: vi.fn(),
}));

vi.mock("@/lib/csrf", () => ({ checkCsrf: mocks.checkCsrf }));
vi.mock("@/lib/sms-abuse-controls", () => ({ checkSmsSendAbuse: mocks.checkSmsSendAbuse }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: mocks.rateLimit, retryAfterSeconds: mocks.retryAfterSeconds }));
vi.mock("@/lib/request-context", () => ({ getClientIp: mocks.getClientIp, rateLimitKey: mocks.rateLimitKey }));
vi.mock("@/lib/password", () => ({ hashPassword: mocks.hashPassword, verifyPassword: mocks.verifyPassword }));
vi.mock("@/lib/smsir", () => ({
  isSmsIrConfigured: mocks.isSmsIrConfigured,
  normalizeSmsIrMobile: mocks.normalizeSmsIrMobile,
  sendSmsIrVerification: mocks.sendSmsIrVerification,
}));
vi.mock("@/lib/db", () => ({
  db: {
    user: { findUnique: mocks.userFindUnique },
    verificationCode: {
      findFirst: mocks.verificationFindFirst,
      updateMany: mocks.verificationUpdateMany,
    },
    $transaction: mocks.transaction,
  },
}));

import { POST as sendMobileCode } from "@/app/api/auth/send-mobile-verification/route";
import { POST as verifyMobileCode } from "@/app/api/auth/verify-mobile/route";

function request(path: string, body: Record<string, unknown>) {
  return new Request("https://heavix.test" + path, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://heavix.test" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.checkCsrf.mockReturnValue(true);
  mocks.checkSmsSendAbuse.mockResolvedValue({ ok: true });
  mocks.rateLimit.mockReturnValue({ ok: true, remaining: 2, resetAt: Date.now() + 60_000 });
  mocks.retryAfterSeconds.mockReturnValue(60);
  mocks.getClientIp.mockReturnValue("192.0.2.10");
  mocks.rateLimitKey.mockImplementation((identity: string, label: string) => identity + ":" + label);
  mocks.userFindUnique.mockResolvedValue({
    id: "pending-user", mobile: "09123456789", status: "PENDING",
    mobileVerified: false, emailVerified: false,
  });
  mocks.verificationFindFirst.mockResolvedValue(null);
  mocks.verificationUpdateMany.mockResolvedValue({ count: 1 });
  mocks.verificationCreate.mockResolvedValue({ id: "sms-challenge-1" });
  mocks.userUpdateMany.mockResolvedValue({ count: 1 });
  mocks.transaction.mockImplementation(async (callback: (tx: unknown) => unknown) =>
    callback({
      verificationCode: { updateMany: mocks.verificationUpdateMany, create: mocks.verificationCreate },
      user: { updateMany: mocks.userUpdateMany },
    }),
  );
  mocks.hashPassword.mockResolvedValue("bcrypt-hash");
  mocks.verifyPassword.mockResolvedValue(true);
  mocks.isSmsIrConfigured.mockReturnValue(true);
  mocks.normalizeSmsIrMobile.mockReturnValue("09123456789");
  mocks.sendSmsIrVerification.mockResolvedValue(undefined);
});

describe("SMS.ir registration fallback routes", () => {
  it("sends only on explicit request and stores a hashed SMS challenge", async () => {
    const response = await sendMobileCode(request("/api/auth/send-mobile-verification", { userId: "pending-user", turnstileToken: "valid-turnstile-token" }));
    const payload = await response.json();
    expect(response.status).toBe(200);
    expect(mocks.sendSmsIrVerification).toHaveBeenCalledOnce();
    expect(mocks.checkSmsSendAbuse).toHaveBeenCalledWith({
      mobile: "09123456789", ip: "192.0.2.10", userId: "pending-user", turnstileToken: "valid-turnstile-token",
    });
    expect(mocks.verificationCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: "pending-user", type: "SMS", code: "bcrypt-hash", used: false }),
    });
    expect(payload).not.toHaveProperty("code");
    expect(payload.mobileLastFour).toBe("6789");
  });

  it("rejects an invalid Turnstile challenge before creating an OTP or sending SMS", async () => {
    mocks.checkSmsSendAbuse.mockResolvedValue({ ok: false, status: 403, reason: "turnstile" });
    const response = await sendMobileCode(request("/api/auth/send-mobile-verification", {
      userId: "pending-user", turnstileToken: "invalid-token",
    }));
    expect(response.status).toBe(403);
    expect(mocks.verificationCreate).not.toHaveBeenCalled();
    expect(mocks.sendSmsIrVerification).not.toHaveBeenCalled();
  });

  it("does not create a challenge or send when the provider is unconfigured", async () => {
    mocks.isSmsIrConfigured.mockReturnValue(false);
    const response = await sendMobileCode(request("/api/auth/send-mobile-verification", { userId: "pending-user" }));
    expect(response.status).toBe(503);
    expect(mocks.verificationCreate).not.toHaveBeenCalled();
    expect(mocks.sendSmsIrVerification).not.toHaveBeenCalled();
  });

  it("activates a pending account by mobile without marking email verified", async () => {
    mocks.verificationFindFirst.mockResolvedValue({
      id: "sms-challenge-1", code: "bcrypt-hash", used: false,
      expiresAt: new Date(Date.now() + 5 * 60_000),
    });
    const response = await verifyMobileCode(request("/api/auth/verify-mobile", {
      userId: "pending-user", code: "۱۲۳۴۵۶",
    }));
    const payload = await response.json();
    expect(response.status).toBe(200);
    expect(payload.activated).toBe(true);
    expect(mocks.userUpdateMany).toHaveBeenCalledWith({
      where: { id: "pending-user", status: "PENDING", mobileVerified: false },
      data: { mobileVerified: true, status: "ACTIVE", verificationDeadline: null },
    });
    expect(JSON.stringify(mocks.userUpdateMany.mock.calls)).not.toContain("emailVerified");
  });

  it("never activates a blocked account", async () => {
    mocks.userFindUnique.mockResolvedValue({ id: "blocked-user", status: "BLOCKED", mobileVerified: false });
    const response = await verifyMobileCode(request("/api/auth/verify-mobile", {
      userId: "blocked-user", code: "123456",
    }));
    expect(response.status).toBe(409);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});
