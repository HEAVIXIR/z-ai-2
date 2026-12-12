import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  updateMany: vi.fn(),
  checkCsrf: vi.fn(() => true),
  rateLimit: vi.fn(() => ({ ok: true, resetAt: Date.now() + 1_000 })),
  retryAfterSeconds: vi.fn(() => 1),
  getClientIp: vi.fn(() => "127.0.0.1"),
  rateLimitKey: vi.fn(() => "sell7-upload-test"),
  getAsset: vi.fn(),
  uploadAsset: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    sellIn7DaysUploadGrant: {
      findUnique: mocks.findUnique,
      updateMany: mocks.updateMany,
    },
  },
}));
vi.mock("@/lib/csrf", () => ({ checkCsrf: mocks.checkCsrf }));
vi.mock("@/lib/rate-limit", () => ({
  rateLimit: mocks.rateLimit,
  retryAfterSeconds: mocks.retryAfterSeconds,
}));
vi.mock("@/lib/request-context", () => ({
  getClientIp: mocks.getClientIp,
  rateLimitKey: mocks.rateLimitKey,
}));
vi.mock("@/lib/media-service", () => ({
  getAsset: mocks.getAsset,
  uploadAsset: mocks.uploadAsset,
}));
vi.mock("@/lib/b2-media-storage", () => ({
  headB2MediaObject: vi.fn(async () => true),
}));

import { POST } from "@/app/api/sell-in-7-days/uploads/route";
import { createSell7UploadCapability } from "@/lib/sell7-upload-grant";
import type { NextRequest } from "next/server";

const ASSET_ID = "0123456789abcdef01234567";

function createMultipartRequest(token: string, assetId = ASSET_ID) {
  const form = new FormData();
  form.append("assetId", assetId);
  form.append("file", new File([new Uint8Array([1, 2, 3])], "sample.jpg", { type: "image/jpeg" }));
  return new Request("https://example.test/api/sell-in-7-days/uploads", {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    body: form,
  }) as NextRequest;
}

describe("POST /api/sell-in-7-days/uploads", () => {
  let token: string;

  beforeEach(() => {
    vi.resetAllMocks();
    const capability = createSell7UploadCapability();
    token = capability.token;
    mocks.findUnique.mockResolvedValue({
      id: "grant-1",
      tokenHash: capability.tokenHash,
      expiresAt: new Date(Date.now() + 60_000),
      maxUploads: 8,
      uploadCount: 0,
      consumedAt: null,
      applicationId: null,
    });
    mocks.updateMany.mockResolvedValue({ count: 1 });
    mocks.getAsset.mockResolvedValue(null);
    mocks.uploadAsset.mockImplementation(async (input: { assetId?: string }) => ({
      ok: true,
      asset: { id: input.assetId, size: 3 },
    }));
  });

  it("calls the real POST handler and reserves one slot for a new private asset", async () => {
    const response = await POST(createMultipartRequest(token));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ ok: true, assetId: ASSET_ID, size: 3 });
    expect(mocks.findUnique).toHaveBeenCalledTimes(1);
    expect(mocks.updateMany).toHaveBeenCalledTimes(1);
    expect(mocks.uploadAsset).toHaveBeenCalledWith(
      expect.objectContaining({
        assetId: ASSET_ID,
        uploadedBy: "grant-1",
        entityType: "SellIn7DaysUploadGrant",
        entityId: "grant-1",
        visibility: "PRIVATE",
        maxOutputBytes: 500_000,
      }),
    );
  });

  it("returns an existing grant-owned asset after a lost response without reserving twice", async () => {
    mocks.getAsset.mockResolvedValue({
      id: ASSET_ID,
      status: "STAGED",
      visibility: "PRIVATE",
      uploadedBy: "grant-1",
      entityType: "SellIn7DaysUploadGrant",
      entityId: "grant-1",
      size: 3,
      relativePath: "heavix-media/staging/grant-1/sample.webp",
    });

    const response = await POST(createMultipartRequest(token));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ ok: true, assetId: ASSET_ID, size: 3, idempotent: true });
    expect(mocks.getAsset).toHaveBeenCalledWith(ASSET_ID);
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(mocks.uploadAsset).not.toHaveBeenCalled();
  });

  it("rejects an oversized streamed body when Content-Length is absent before reserving a slot", async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(800_000));
      },
    });
    const request = new Request("https://example.test/api/sell-in-7-days/uploads", {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: stream,
      duplex: "half",
    } as RequestInit & { duplex: "half" }) as NextRequest;

    expect(request.headers.get("content-length")).toBeNull();
    const response = await POST(request);

    expect(response.status).toBe(413);
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(mocks.uploadAsset).not.toHaveBeenCalled();
  });
});
