import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  checkCsrf: vi.fn(() => true),
  enforceRateLimit: vi.fn(() => ({ ok: true })),
  getListingImagePolicy: vi.fn(),
  uploadAsset: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/csrf", () => ({ checkCsrf: mocks.checkCsrf }));
vi.mock("@/lib/rate-limit-check", () => ({ enforceRateLimit: mocks.enforceRateLimit }));
vi.mock("@/lib/listing-image-policy", () => ({
  getListingImagePolicy: mocks.getListingImagePolicy,
}));
vi.mock("@/lib/media-service", () => ({ uploadAsset: mocks.uploadAsset }));

import { POST } from "@/app/api/media/staging/route";

function createMultipartRequest(fileSize: number) {
  const form = new FormData();
  form.append(
    "file",
    new File([new Uint8Array(fileSize)], "listing.webp", { type: "image/webp" }),
  );
  form.append("entityType", "Listing");
  return new Request("https://example.test/api/media/staging", {
    method: "POST",
    body: form,
  });
}

describe("POST /api/media/staging", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getCurrentUser.mockResolvedValue({ id: "seller-1" });
    mocks.checkCsrf.mockReturnValue(true);
    mocks.enforceRateLimit.mockReturnValue({ ok: true });
    mocks.getListingImagePolicy.mockResolvedValue({
      plan: "BASIC",
      maxImageBytes: 500_000,
      maxImages: 4,
    });
    mocks.uploadAsset.mockResolvedValue({
      ok: true,
      asset: { id: "asset-1", url: "https://media.example/asset-1", size: 3 },
    });
  });

  it("calls the real POST handler and passes the authenticated plan cap to media storage", async () => {
    const response = await POST(createMultipartRequest(3));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(mocks.getListingImagePolicy).toHaveBeenCalledWith("seller-1");
    expect(mocks.uploadAsset).toHaveBeenCalledWith(
      expect.objectContaining({
        uploadedBy: "seller-1",
        entityType: "Listing",
        visibility: "PRIVATE",
        maxOutputBytes: 500_000,
      }),
    );
  });

  it("rejects a file above the FREE cap before allocating an upload buffer", async () => {
    const response = await POST(createMultipartRequest(500_001));

    expect(response.status).toBe(413);
    expect(mocks.uploadAsset).not.toHaveBeenCalled();
  });

  it("allows a PRO-sized normalized file under the one-megabyte cap", async () => {
    mocks.getListingImagePolicy.mockResolvedValue({
      plan: "PRO",
      maxImageBytes: 1_000_000,
      maxImages: 6,
    });

    const response = await POST(createMultipartRequest(750_000));

    expect(response.status).toBe(200);
    expect(mocks.uploadAsset).toHaveBeenCalledWith(
      expect.objectContaining({ maxOutputBytes: 1_000_000 }),
    );
  });

  it("rejects an oversized streamed body without Content-Length before FormData parsing", async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(1_300_000));
      },
    });
    const request = new Request("https://example.test/api/media/staging", {
      method: "POST",
      body: stream,
      duplex: "half",
    } as RequestInit & { duplex: "half" });

    expect(request.headers.get("content-length")).toBeNull();
    const response = await POST(request);

    expect(response.status).toBe(413);
    expect(mocks.uploadAsset).not.toHaveBeenCalled();
  });
});
