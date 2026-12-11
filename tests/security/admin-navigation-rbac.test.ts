import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getCurrentUserWithAdminAccess,
  findGroups,
  findStandalone,
} = vi.hoisted(() => ({
  getCurrentUserWithAdminAccess: vi.fn(),
  findGroups: vi.fn(),
  findStandalone: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getCurrentUserWithAdminAccess }));
vi.mock("next/cache", () => ({ unstable_cache: (callback: (...args: never[]) => Promise<unknown>) => callback, revalidateTag: vi.fn() }));
vi.mock("@/lib/db", () => ({
  db: {
    adminNavigationGroup: { findMany: findGroups },
    adminNavigationItem: { findMany: findStandalone },
  },
}));

import { GET } from "@/app/api/admin/navigation/route";

describe("GET /api/admin/navigation — canonical RBAC", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCurrentUserWithAdminAccess.mockResolvedValue({
      user: { id: "admin-1" },
      isAdmin: true,
      permissions: ["admin.navigation.read", "order.read"],
    });
    findGroups.mockResolvedValue([
      {
        key: "store",
        active: true,
        titleFa: "فروشگاه",
        titleEn: "Store",
        icon: "store",
        sortOrder: 1,
        items: [
          { key: "store__admin_store_orders", active: true, titleFa: "سفارش‌ها", titleEn: "Orders", href: "/admin/store/orders", icon: null, permissionKey: "order.read" },
          { key: "store__admin_resources_procurement", active: true, titleFa: "تأمین", titleEn: "Procurement", href: "/admin/resources/procurement", icon: null, permissionKey: "procurement.read" },
          { key: "general", active: true, titleFa: "عمومی", titleEn: "General", href: "/admin/general", icon: null, permissionKey: null },
        ],
      },
      {
        key: "system",
        active: true,
        titleFa: "سیستم",
        titleEn: "System",
        icon: "settings",
        sortOrder: 2,
        items: [
          { key: "danger", active: true, titleFa: "سیستم", titleEn: "System", href: "/admin/system", icon: null, permissionKey: "system.manage" },
        ],
      },
    ]);
    findStandalone.mockResolvedValue([
      { key: "audit", active: true, titleFa: "گزارش ممیزی", titleEn: "Audit", href: "/admin/audit", icon: null, permissionKey: "audit.read" },
      { key: "help", active: true, titleFa: "راهنما", titleEn: "Help", href: "/admin/help", icon: null, permissionKey: null },
    ]);
  });

  it("rejects unauthenticated requests before querying navigation", async () => {
    getCurrentUserWithAdminAccess.mockResolvedValue(null);

    const response = await GET();

    expect(response.status).toBe(401);
    expect(findGroups).not.toHaveBeenCalled();
    expect(findStandalone).not.toHaveBeenCalled();
  });

  it("requires admin.navigation.read", async () => {
    getCurrentUserWithAdminAccess.mockResolvedValue({
      user: { id: "admin-1" },
      isAdmin: true,
      permissions: ["order.read"],
    });

    const response = await GET();

    expect(response.status).toBe(403);
    expect(findGroups).not.toHaveBeenCalled();
  });

  it("denies users with no permissions", async () => {
    getCurrentUserWithAdminAccess.mockResolvedValue({
      user: { id: "admin-1" },
      isAdmin: true,
      permissions: [],
    });

    const response = await GET();

    expect(response.status).toBe(403);
    expect(findGroups).not.toHaveBeenCalled();
  });

  it("filters grouped and standalone items by exact permissions with no legacy bypass", async () => {
    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(getCurrentUserWithAdminAccess).toHaveBeenCalledTimes(1);
    expect(body.data.mode).toBe("rbac");
    expect(body.data.groups).toHaveLength(1);
    expect(body.data.groups[0].items.map((item: { key: string }) => item.key)).toEqual(["store__admin_store_orders", "general"]);
    expect(body.data.standalone.map((item: { key: string }) => item.key)).toEqual(["help"]);
  });
});
