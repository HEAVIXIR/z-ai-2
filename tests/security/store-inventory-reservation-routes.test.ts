import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  requirePermission: vi.fn(),
  checkCsrf: vi.fn(),
  reserveStock: vi.fn(),
  releaseStock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/authorization", () => ({ requirePermission: mocks.requirePermission }));
vi.mock("@/lib/csrf", () => ({ checkCsrf: mocks.checkCsrf }));
vi.mock("@/lib/store-inventory-service", () => ({
  reserveStock: mocks.reserveStock,
  releaseStock: mocks.releaseStock,
  InventoryServiceError: class InventoryServiceError extends Error {
    status: number;
    constructor(status: number, message: string) { super(message); this.status = status; }
  },
}));

import { POST as reservePOST } from "@/app/api/admin/store/inventory/reserve/route";
import { POST as releasePOST } from "@/app/api/admin/store/inventory/release/route";

function request(body: unknown, path = "reserve") {
  return new Request("https://heavix.test/api/admin/store/inventory/" + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("admin Store inventory reservation routes", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getCurrentUser.mockResolvedValue({ id: "admin-1" });
    mocks.requirePermission.mockResolvedValue(undefined);
    mocks.checkCsrf.mockReturnValue(true);
    mocks.reserveStock.mockResolvedValue({ partId: "part-1", warehouseId: "warehouse-1", quantity: 10, reserved: 3 });
    mocks.releaseStock.mockResolvedValue({ partId: "part-1", warehouseId: "warehouse-1", quantity: 10, reserved: 1 });
  });

  it("requires authentication, inventory.manage, and CSRF before reserving", async () => {
    mocks.getCurrentUser.mockResolvedValueOnce(null);
    expect((await reservePOST(request({}))).status).toBe(401);
    expect(mocks.requirePermission).not.toHaveBeenCalled();

    mocks.getCurrentUser.mockResolvedValueOnce({ id: "admin-1" });
    mocks.requirePermission.mockRejectedValueOnce(new Error("denied"));
    expect((await reservePOST(request({}))).status).toBe(403);

    mocks.requirePermission.mockResolvedValue(undefined);
    mocks.checkCsrf.mockReturnValueOnce(false);
    expect((await reservePOST(request({}))).status).toBe(403);
  });

  it("validates the bounded reservation payload and calls the warehouse-aware service", async () => {
    const response = await reservePOST(request({
      partId: " part-1 ", warehouseId: " warehouse-1 ", quantity: 3, reason: "hold for order",
    }));
    expect(response.status).toBe(200);
    expect(mocks.reserveStock).toHaveBeenCalledWith("part-1", "warehouse-1", 3, "admin-1", "hold for order");
    expect(await response.json()).toMatchObject({ success: true, data: { reserved: 3 } });
  });

  it("rejects unknown fields and unsafe quantities without calling the service", async () => {
    expect((await reservePOST(request({ partId: "p", warehouseId: "w", quantity: 1, extra: true }))).status).toBe(400);
    expect((await reservePOST(request({ partId: "p", warehouseId: "w", quantity: Number.MAX_SAFE_INTEGER + 1 }))).status).toBe(400);
    expect(mocks.reserveStock).not.toHaveBeenCalled();
  });

  it("releases a reservation through the same warehouse-aware service contract", async () => {
    const response = await releasePOST(request({ partId: "part-1", warehouseId: "warehouse-1", quantity: 2 }, "release"));
    expect(response.status).toBe(200);
    expect(mocks.releaseStock).toHaveBeenCalledWith("part-1", "warehouse-1", 2, "admin-1", undefined);
    expect(await response.json()).toMatchObject({ success: true, data: { reserved: 1 } });
  });

  it("rejects oversized request bodies before service execution", async () => {
    const oversized = new Request("https://heavix.test/api/admin/store/inventory/reserve", {
      method: "POST",
      headers: { "content-type": "application/json", "content-length": "9000" },
      body: JSON.stringify({ partId: "p", warehouseId: "w", quantity: 1 }),
    });
    expect((await reservePOST(oversized)).status).toBe(413);
    expect(mocks.reserveStock).not.toHaveBeenCalled();
  });
});
