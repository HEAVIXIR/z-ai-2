import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  queryRaw: vi.fn(),
  executeRaw: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: { $transaction: mocks.transaction },
}));

import { checkSmsSendAbuse } from "@/lib/sms-abuse-controls";

const input = {
  mobile: "09123456789",
  ip: "192.0.2.10",
  userId: "user-1",
  turnstileToken: "turnstile-token",
};

function validTurnstileResponse() {
  return new Response(JSON.stringify({
    success: true,
    hostname: "heavix-preview.heavixir.workers.dev",
    action: "sms_send",
  }), { status: 200 });
}

beforeEach(() => {
  vi.stubEnv("SMSIR_SEND_ENABLED", "true");
  vi.stubEnv("HEAVIX_ENV", "preview");
  vi.stubEnv("SMS_ABUSE_HMAC_SECRET", "test-hmac-secret-at-least-32-characters-long");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "test-turnstile-secret");
  vi.stubEnv("TURNSTILE_EXPECTED_HOSTNAMES", "heavix-preview.heavixir.workers.dev");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(validTurnstileResponse()));
  mocks.queryRaw.mockReset().mockResolvedValue([{
    count: 1,
    resetAt: new Date(Date.now() + 60_000),
  }]);
  mocks.executeRaw.mockReset().mockResolvedValue(0);
  mocks.transaction.mockReset().mockImplementation(
    (callback: (tx: unknown) => unknown) => callback({
      $queryRaw: mocks.queryRaw,
      $executeRaw: mocks.executeRaw,
    }),
  );
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("SMS abuse controls", () => {
  it("fails closed when the explicit Preview send switch is off", async () => {
    vi.stubEnv("SMSIR_SEND_ENABLED", "false");
    await expect(checkSmsSendAbuse(input)).resolves.toMatchObject({
      ok: false, status: 503, reason: "disabled",
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects invalid Turnstile without touching the shared counters", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      success: false,
    }), { status: 200 })));
    await expect(checkSmsSendAbuse(input)).resolves.toMatchObject({
      ok: false, status: 403, reason: "turnstile",
    });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("uses six identity buckets and one global bucket on a successful send decision", async () => {
    await expect(checkSmsSendAbuse(input)).resolves.toEqual({ ok: true });
    expect(mocks.transaction).toHaveBeenCalledOnce();
    expect(mocks.queryRaw).toHaveBeenCalledTimes(7);
    expect(mocks.executeRaw).toHaveBeenCalledOnce();
  });

  it("blocks a phone quota breach without consuming the Preview-wide daily budget", async () => {
    mocks.queryRaw.mockImplementationOnce(async () => [{
      count: 2,
      resetAt: new Date(Date.now() + 120_000),
    }]);
    await expect(checkSmsSendAbuse(input)).resolves.toMatchObject({
      ok: false, status: 429, reason: "rate_limited",
    });
    expect(mocks.queryRaw).toHaveBeenCalledTimes(6);
  });

  it("enforces the Preview-wide daily cap atomically", async () => {
    mocks.queryRaw.mockImplementation(async () => [{
      count: mocks.queryRaw.mock.calls.length === 7 ? 21 : 1,
      resetAt: new Date(Date.now() + 60_000),
    }]);
    await expect(checkSmsSendAbuse(input)).resolves.toMatchObject({
      ok: false, status: 429, reason: "rate_limited",
    });
    expect(mocks.queryRaw).toHaveBeenCalledTimes(7);
  });
});
