import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  can: vi.fn(),
  canBulkAction: vi.fn(),
  revalidateTag: vi.fn(),
  executeAction: vi.fn(),
  registryGet: vi.fn(),
  logAudit: vi.fn(),
  getPrismaModel: vi.fn(),
  filterExportableFieldsAsync: vi.fn(),
  buildExportPermissionMap: vi.fn(),
  buildTenantWhere: vi.fn(),
  mergeTenantWhere: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidateTag: mocks.revalidateTag }));
vi.mock("@/lib/authorization", () => ({
  can: mocks.can,
  canBulkAction: mocks.canBulkAction,
}));
vi.mock("@/lib/homepage-cache-tags", () => ({
  getHomepageCacheTags: (resourceKey: string) =>
    resourceKey === "listings" ? ["home:listings"] :
    resourceKey === "brands" ? ["home:brands"] : [],
}));
vi.mock("@/lib/admin/action-engine", () => ({ executeAction: mocks.executeAction }));
vi.mock("@/lib/admin/resource-registry", () => ({
  registry: { get: mocks.registryGet },
}));
vi.mock("@/lib/admin/data-adapter", () => ({ getPrismaModel: mocks.getPrismaModel }));
vi.mock("@/lib/audit", () => ({ logAudit: mocks.logAudit }));
vi.mock("@/lib/admin/field-policy", () => ({
  filterExportableFieldsAsync: mocks.filterExportableFieldsAsync,
  buildExportPermissionMap: mocks.buildExportPermissionMap,
}));
vi.mock("@/lib/admin/tenant-scope", () => ({
  buildTenantWhere: mocks.buildTenantWhere,
  mergeTenantWhere: mocks.mergeTenantWhere,
}));

import { executeBulkAction } from "@/lib/admin/bulk-export-engine";

describe("executeBulkAction homepage cache invalidation", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.registryGet.mockReturnValue({
      actions: [{ key: "publish", permission: "listings.publish", label: "Publish" }],
      audit: { entityType: "Listing" },
    });
    mocks.canBulkAction.mockResolvedValue(true);
    mocks.can.mockResolvedValue(true);
    mocks.logAudit.mockResolvedValue(undefined);
    mocks.revalidateTag.mockReturnValue(undefined);
    mocks.executeAction.mockImplementation(async (_resource, id) => ({
      success: true,
      action: "publish",
      entityId: id,
      message: "ok",
    }));
  });

  it("defers per-item invalidation and invalidates the listing tag once after a successful batch", async () => {
    const result = await executeBulkAction({
      resourceKey: "listings",
      actionKey: "publish",
      ids: ["a", "b", "c"],
      ctx: { userId: "admin-1" },
    });

    expect(result.succeeded).toBe(3);
    expect(mocks.executeAction).toHaveBeenCalledTimes(3);
    for (const call of mocks.executeAction.mock.calls) {
      expect(call[3]).toMatchObject({ userId: "admin-1", deferCacheInvalidation: true });
    }
    expect(mocks.revalidateTag).toHaveBeenCalledTimes(1);
    expect(mocks.revalidateTag).toHaveBeenCalledWith("home:listings", "default");
  });

  it("invalidates once after partial success", async () => {
    mocks.executeAction.mockImplementation(async (_resource, id) => ({
      success: id !== "bad",
      action: "publish",
      entityId: id,
      message: id === "bad" ? "failed" : "ok",
    }));

    const result = await executeBulkAction({
      resourceKey: "listings",
      actionKey: "publish",
      ids: ["good", "bad"],
      ctx: { userId: "admin-1" },
    });

    expect(result.succeeded).toBe(1);
    expect(result.failed).toBe(1);
    expect(mocks.revalidateTag).toHaveBeenCalledTimes(1);
    expect(mocks.revalidateTag).toHaveBeenCalledWith("home:listings", "default");
  });

  it("does not invalidate when every item fails", async () => {
    mocks.executeAction.mockResolvedValue({
      success: false,
      action: "publish",
      entityId: "bad",
      message: "rejected",
    });

    const result = await executeBulkAction({
      resourceKey: "listings",
      actionKey: "publish",
      ids: ["bad-1", "bad-2"],
      ctx: { userId: "admin-1" },
    });

    expect(result.succeeded).toBe(0);
    expect(result.failed).toBe(2);
    expect(mocks.revalidateTag).not.toHaveBeenCalled();
  });

  it("does not invalidate homepage tags for resources without homepage impact", async () => {
    const result = await executeBulkAction({
      resourceKey: "users",
      actionKey: "publish",
      ids: ["u1"],
      ctx: { userId: "admin-1" },
    });

    expect(result.succeeded).toBe(1);
    expect(mocks.revalidateTag).not.toHaveBeenCalled();
  });
});
