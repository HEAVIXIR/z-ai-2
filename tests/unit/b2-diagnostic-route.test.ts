import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const runtimeEnv = vi.hoisted(() => ({} as Record<string, unknown>));

const b2 = vi.hoisted(() => ({
  put: vi.fn(),
  get: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@opennextjs/cloudflare", () => ({
  getCloudflareContext: () => ({ env: runtimeEnv }),
}));

vi.mock("@/lib/b2-media-storage", () => ({
  B2_MEDIA_SCOPE: { bucket: "heavix-dev-assets", prefix: "heavix-media/" },
  putB2MediaObject: b2.put,
  getB2MediaObject: b2.get,
  deleteB2MediaObject: b2.remove,
}));

import { POST } from "@/app/api/internal/diagnostics/b2-roundtrip/route";

const TOKEN_NAME = ["HEAVIX", "B2", "DIAGNOSTIC", "TOKEN"].join("_");
const TOKEN = "test-only-b2-probe-token";
const previousToken = process.env[TOKEN_NAME];

function request(token = TOKEN) {
  return new Request("https://preview.example/api/internal/diagnostics/b2-roundtrip", {
    method: "POST",
    headers: { "x-heavix-b2-token": token },
  });
}

describe("temporary Integration B2 round-trip probe", () => {
  beforeEach(() => {
    process.env[TOKEN_NAME] = TOKEN;
    runtimeEnv[TOKEN_NAME] = TOKEN;
    vi.clearAllMocks();
    b2.put.mockResolvedValue(undefined);
    b2.remove.mockResolvedValue(undefined);
    const bytes = new TextEncoder().encode("HEAVIX Integration B2 round-trip probe v1");
    b2.get
      .mockResolvedValueOnce(bytes)
      .mockRejectedValueOnce(new Error("B2 object operation failed (HTTP 404; code NoSuchKey)."));
  });

  afterEach(() => {
    if (previousToken === undefined) delete process.env[TOKEN_NAME];
    else process.env[TOKEN_NAME] = previousToken;
    delete runtimeEnv[TOKEN_NAME];
  });

  it("uses the runtime secret, verifies bytes, deletes the object, and confirms absence", async () => {
    const response = await POST(request());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({
      ok: true,
      bucket: "heavix-dev-assets",
      prefix: "heavix-media/diagnostics/integration/",
      put: "success",
      get: "success",
      bytesVerified: true,
      delete: "success",
      absenceVerified: true,
    });
    expect(b2.remove).toHaveBeenCalledTimes(1); // actual delete only; fresh UUID keys are not pre-deleted
    expect(b2.put).toHaveBeenCalledTimes(1);
    expect(b2.get).toHaveBeenCalledTimes(2);
  });

  it("fails closed without the runtime secret or with an incorrect token", async () => {
    const wrongToken = await POST(request("wrong-token"));
    expect(wrongToken.status).toBe(404);
    expect(b2.put).not.toHaveBeenCalled();

    delete process.env[TOKEN_NAME];
    delete runtimeEnv[TOKEN_NAME];
    const missingSecret = await POST(request());
    expect(missingSecret.status).toBe(503);
    expect(b2.put).not.toHaveBeenCalled();
  });

  it("attempts cleanup when B2 delete fails after upload", async () => {
    b2.remove.mockRejectedValueOnce(new Error("B2 object operation failed (HTTP 403; code AccessDenied)."));

    const response = await POST(request());

    expect(response.status).toBe(502);
    const body = await response.json();
    expect(body).toMatchObject({ ok: false, failedAt: "delete", delete: "not-confirmed" });
    expect(b2.remove).toHaveBeenCalledTimes(2); // failed delete, then best-effort cleanup
    expect(b2.put).toHaveBeenCalledTimes(1);
  });
});
