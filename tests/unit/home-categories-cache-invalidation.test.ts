import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  requirePermission: vi.fn(),
  logAudit: vi.fn(),
  revalidateTag: vi.fn(),
  configFindUnique: vi.fn(),
  configCreate: vi.fn(),
  configUpsert: vi.fn(),
  categoryFindFirst: vi.fn(),
  categoryFindMany: vi.fn(),
  categoryFindUnique: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/authorization", () => ({
  requirePermission: mocks.requirePermission,
}));
vi.mock("@/lib/audit", () => ({ logAudit: mocks.logAudit }));
vi.mock("next/cache", () => ({ revalidateTag: mocks.revalidateTag }));
vi.mock("@/lib/db", () => ({
  db: {
    homeCategoryConfig: {
      findUnique: mocks.configFindUnique,
      create: mocks.configCreate,
      upsert: mocks.configUpsert,
    },
    category: {
      findFirst: mocks.categoryFindFirst,
      findMany: mocks.categoryFindMany,
      findUnique: mocks.categoryFindUnique,
    },
  },
}));

import { GET, PUT } from "@/app/api/admin/home/categories/route";

function putRequest(body: Record<string, unknown>) {
  return new Request("http://localhost/api/admin/home/categories", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("/api/admin/home/categories cache invalidation", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getCurrentUser.mockResolvedValue({ id: "admin-1" });
    mocks.requirePermission.mockResolvedValue(undefined);
    mocks.logAudit.mockResolvedValue(undefined);
    mocks.revalidateTag.mockReturnValue(undefined);
    mocks.configFindUnique.mockResolvedValue(null);
    mocks.configCreate.mockResolvedValue({ id: "main" });
    mocks.categoryFindFirst.mockResolvedValue(null);
    mocks.categoryFindMany.mockResolvedValue([]);
    mocks.categoryFindUnique.mockResolvedValue({ id: "parent-1" });
    mocks.configUpsert.mockResolvedValue({
      id: "main",
      homeCategoryGeneration: 1,
      homeCategoryParentId: null,
    });
  });

  it("keeps GET read-only when the singleton config is absent", async () => {
    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      config: { generation: 1, parentId: null },
      l1Children: [],
    });
    expect(mocks.configFindUnique).toHaveBeenCalledWith({ where: { id: "main" } });
    expect(mocks.configCreate).not.toHaveBeenCalled();
    expect(mocks.revalidateTag).not.toHaveBeenCalled();
  });

  it("returns persisted config from GET without invalidating the homepage cache", async () => {
    mocks.configFindUnique.mockResolvedValue({
      id: "main",
      homeCategoryGeneration: 2,
      homeCategoryParentId: "parent-1",
    });

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      config: { generation: 2, parentId: "parent-1" },
      l1Children: [],
    });
    expect(mocks.configCreate).not.toHaveBeenCalled();
    expect(mocks.revalidateTag).not.toHaveBeenCalled();
  });

  it("invalidates the category-config tag after a successful PUT", async () => {
    const response = await PUT(putRequest({ generation: 1 }));

    expect(response.status).toBe(200);
    expect(mocks.configUpsert).toHaveBeenCalledTimes(1);
    expect(mocks.revalidateTag).toHaveBeenCalledTimes(1);
    expect(mocks.revalidateTag).toHaveBeenCalledWith("home:cat-config", "default");
    expect(mocks.logAudit).toHaveBeenCalledTimes(1);
  });

  it("does not invalidate when parent validation rejects a PUT", async () => {
    mocks.categoryFindUnique.mockResolvedValue(null);

    const response = await PUT(putRequest({ generation: 2, parentId: "missing" }));

    expect(response.status).toBe(400);
    expect(mocks.configUpsert).not.toHaveBeenCalled();
    expect(mocks.revalidateTag).not.toHaveBeenCalled();
  });

  it("does not invalidate when the config write fails", async () => {
    mocks.configUpsert.mockRejectedValue(new Error("database unavailable"));

    const response = await PUT(putRequest({ generation: 1 }));

    expect(response.status).toBe(500);
    expect(mocks.revalidateTag).not.toHaveBeenCalled();
    expect(mocks.logAudit).not.toHaveBeenCalled();
  });
});
