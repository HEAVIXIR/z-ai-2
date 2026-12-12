import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  brandCount: vi.fn(),
  brandFindMany: vi.fn(),
  brandUpdateMany: vi.fn(),
  requireAdmin: vi.fn(),
  can: vi.fn(),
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
vi.mock("@/lib/authorization", () => ({
  can: mocks.can,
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

import { POST } from "@/app/api/admin/taxonomy/brands/bulk-feature/route";

function makeRequest(body: unknown) {
  return new Request("https://preview.heavix.ir/api/admin/taxonomy/brands/bulk-feature", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://preview.heavix.ir",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/admin/taxonomy/brands/bulk-feature", () => {
  const tx = {
    brand: {
      count: mocks.brandCount,
      findMany: mocks.brandFindMany,
      updateMany: mocks.brandUpdateMany,
    },
  };

  beforeEach(() => {
    vi.resetAllMocks();
    mocks.requireAdmin.mockResolvedValue([{ id: "admin-1" }, null]);
    mocks.can.mockResolvedValue(true);
    mocks.checkCsrf.mockReturnValue(true);
    mocks.auditMutation.mockImplementation(async (_context, operation) => ({
      result: await operation(),
    }));
    mocks.transaction.mockImplementation(async (operation) => operation(tx));
    mocks.brandCount.mockResolvedValue(4);
    mocks.brandFindMany.mockResolvedValue([{ id: "b1" }, { id: "b2" }]);
    mocks.brandUpdateMany.mockResolvedValue({ count: 2 });
  });

  it("applies all mode only to rows whose featured state changes", async () => {
    mocks.brandCount
      .mockResolvedValueOnce(4)
      .mockResolvedValueOnce(1);
    mocks.brandUpdateMany.mockResolvedValueOnce({ count: 3 });

    const response = await POST(makeRequest({ mode: "all", featured: true }));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.data).toMatchObject({
      mode: "all",
      featured: true,
      catalogCount: 4,
      changed: 3,
      featuredCount: 4,
    });
    expect(mocks.brandUpdateMany).toHaveBeenCalledWith({
      where: { active: true, status: "ACTIVE", featured: false },
      data: { featured: true },
    });
    expect(mocks.revalidateTag).toHaveBeenCalledWith("home:brands", "default");
  });

  it("sets the exact final featured count in count mode", async () => {
    mocks.brandCount
      .mockResolvedValueOnce(5) // catalog
      .mockResolvedValueOnce(2) // current featured
      .mockResolvedValueOnce(1); // selected already featured
    mocks.brandFindMany.mockResolvedValue([
      { id: "b1" },
      { id: "b2" },
      { id: "b3" },
    ]);

    const response = await POST(
      makeRequest({ mode: "count", count: 3, featured: true }),
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.data).toMatchObject({
      mode: "count",
      featured: true,
      catalogCount: 5,
      requested: 3,
      changed: 3,
      featuredCount: 3,
    });
    expect(mocks.brandFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { active: true, status: "ACTIVE" }, take: 3 }),
    );
    expect(mocks.brandCount).toHaveBeenCalledWith({ where: { active: true, status: "ACTIVE" } });
    expect(mocks.brandUpdateMany).toHaveBeenNthCalledWith(1, {
      where: { active: true, status: "ACTIVE", featured: true },
      data: { featured: false },
    });
    expect(mocks.brandUpdateMany).toHaveBeenNthCalledWith(2, {
      where: { id: { in: ["b1", "b2", "b3"] }, active: true, status: "ACTIVE" },
      data: { featured: true },
    });
  });

  it("removes exactly the requested number of currently featured brands", async () => {
    mocks.brandCount
      .mockResolvedValueOnce(5) // catalog
      .mockResolvedValueOnce(4); // currently featured
    mocks.brandFindMany.mockResolvedValue([{ id: "b1" }, { id: "b2" }]);

    const response = await POST(
      makeRequest({ mode: "count", count: 2, featured: false }),
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.data).toMatchObject({
      requested: 2,
      changed: 2,
      featuredCount: 2,
    });
    expect(mocks.brandFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { active: true, status: "ACTIVE", featured: true }, take: 2 }),
    );
    expect(mocks.brandUpdateMany).toHaveBeenCalledWith({
      where: { id: { in: ["b1", "b2"] }, active: true, status: "ACTIVE", featured: true },
      data: { featured: false },
    });
  });

  it("updates only selected brand ids", async () => {
    mocks.brandCount
      .mockResolvedValueOnce(4) // catalog
      .mockResolvedValueOnce(2) // all selected ids exist
      .mockResolvedValueOnce(3); // final featured count

    const response = await POST(
      makeRequest({
        mode: "selected",
        ids: ["b1", "b2", "b1"],
        featured: true,
      }),
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.data.changed).toBe(2);
    expect(mocks.brandUpdateMany).toHaveBeenCalledWith({
      where: { id: { in: ["b1", "b2"] }, active: true, status: "ACTIVE", featured: false },
      data: { featured: true },
    });
  });

  it("rejects malformed or oversized selected brand IDs before opening a transaction", async () => {
    const response = await POST(
      makeRequest({ mode: "selected", ids: ["x".repeat(65)], featured: true }),
    );
    expect(response.status).toBe(422);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("rejects a count greater than the catalog size", async () => {
    mocks.brandCount.mockResolvedValueOnce(2);
    const response = await POST(
      makeRequest({ mode: "count", count: 3, featured: true }),
    );
    const payload = await response.json();

    expect(response.status).toBe(422);
    expect(payload.available).toBe(2);
    expect(mocks.brandUpdateMany).not.toHaveBeenCalled();
  });

  it("rejects mutations when CSRF validation fails", async () => {
    mocks.checkCsrf.mockReturnValue(false);
    const response = await POST(makeRequest({ mode: "all", featured: true }));

    expect(response.status).toBe(403);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("requires brand.update permission", async () => {
    await POST(makeRequest({ mode: "all", featured: true }));
    expect(mocks.requireAdmin).toHaveBeenCalledWith("brand.update");
    expect(mocks.can).toHaveBeenCalledWith("admin-1", "brand.update");
  });
});
