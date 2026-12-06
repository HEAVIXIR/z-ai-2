import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  brandCount: vi.fn(),
  brandFindMany: vi.fn(),
  brandUpdateMany: vi.fn(),
  requireAdmin: vi.fn(),
  checkCsrf: vi.fn(),
  auditMutation: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: { $transaction: mocks.transaction },
}));
vi.mock("@/lib/admin-guard", () => ({
  requireAdmin: mocks.requireAdmin,
}));
vi.mock("@/lib/csrf", () => ({
  checkCsrf: mocks.checkCsrf,
}));
vi.mock("@/lib/audit-foundation", () => ({
  auditMutation: mocks.auditMutation,
}));
vi.mock("next/cache", () => ({
  revalidateTag: mocks.revalidateTag,
}));

import { POST } from "@/app/api/admin/taxonomy/brands/bulk-featured/route";

function makeRequest(body: unknown) {
  return new Request("https://preview.heavix.ir/api/admin/taxonomy/brands/bulk-featured", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://preview.heavix.ir",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/admin/taxonomy/brands/bulk-featured", () => {
  const tx = {
    brand: {
      count: mocks.brandCount,
      findMany: mocks.brandFindMany,
      updateMany: mocks.brandUpdateMany,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue([{ id: "admin-1" }, null]);
    mocks.checkCsrf.mockReturnValue(true);
    mocks.auditMutation.mockImplementation(async (_context, operation) => ({
      result: await operation(),
    }));
    mocks.transaction.mockImplementation(async (operation) => operation(tx));
    mocks.brandCount.mockResolvedValue(4);
    mocks.brandFindMany.mockResolvedValue([{ id: "b1" }, { id: "b2" }]);
    mocks.brandUpdateMany.mockResolvedValue({ count: 4 });
  });

  it("features every eligible brand when mode=all", async () => {
    const response = await POST(makeRequest({ mode: "all" }));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.data).toMatchObject({
      mode: "all",
      eligibleCount: 4,
      featuredCount: 4,
    });
    expect(mocks.brandUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { featured: true } }),
    );
    expect(mocks.brandFindMany).not.toHaveBeenCalled();
    expect(mocks.revalidateTag).toHaveBeenCalledWith("home:brands", "default");
  });

  it("sets the exact final featured count and clears other eligible brands", async () => {
    mocks.brandUpdateMany
      .mockResolvedValueOnce({ count: 4 })
      .mockResolvedValueOnce({ count: 2 });

    const response = await POST(makeRequest({ mode: "count", count: 2 }));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.data).toMatchObject({
      mode: "count",
      eligibleCount: 4,
      featuredCount: 2,
    });
    expect(mocks.brandFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ take: 2 }),
    );
    expect(mocks.brandUpdateMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ data: { featured: false } }),
    );
    expect(mocks.brandUpdateMany).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: { id: { in: ["b1", "b2"] } },
        data: { featured: true },
      }),
    );
  });

  it("supports zero featured brands", async () => {
    const response = await POST(makeRequest({ mode: "count", count: 0 }));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.data.featuredCount).toBe(0);
    expect(mocks.brandFindMany).not.toHaveBeenCalled();
    expect(mocks.brandUpdateMany).toHaveBeenCalledTimes(1);
    expect(mocks.brandUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { featured: false } }),
    );
  });

  it("rejects a count larger than the eligible catalog without committing", async () => {
    const response = await POST(makeRequest({ mode: "count", count: 5 }));
    const payload = await response.json();

    expect(response.status).toBe(422);
    expect(payload.eligibleCount).toBe(4);
    expect(mocks.brandUpdateMany).not.toHaveBeenCalled();
  });

  it("rejects mutation when CSRF validation fails", async () => {
    mocks.checkCsrf.mockReturnValue(false);
    const response = await POST(makeRequest({ mode: "all" }));

    expect(response.status).toBe(403);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("requires the brand.update permission", async () => {
    await POST(makeRequest({ mode: "all" }));
    expect(mocks.requireAdmin).toHaveBeenCalledWith("brand.update");
  });
});
