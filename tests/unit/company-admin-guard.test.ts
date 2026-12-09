import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  userRoleFindFirst: vi.fn(),
  can: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  getCurrentUser: mocks.getCurrentUser,
}));
vi.mock("@/lib/db", () => ({
  db: { userRole: { findFirst: mocks.userRoleFindFirst } },
}));
vi.mock("@/lib/authorization", () => ({
  can: mocks.can,
}));

import { requireCompanyStaffPermission } from "@/lib/company-admin-guard";

describe("requireCompanyStaffPermission", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getCurrentUser.mockResolvedValue({ id: "staff-1" });
    mocks.userRoleFindFirst.mockResolvedValue({ id: "user-role-1" });
    mocks.can.mockResolvedValue(true);
  });

  it("returns 401 when there is no authenticated user", async () => {
    mocks.getCurrentUser.mockResolvedValue(null);
    const [user, error] = await requireCompanyStaffPermission("company.read");

    expect(user).toBeNull();
    expect(error?.status).toBe(401);
    expect(mocks.userRoleFindFirst).not.toHaveBeenCalled();
  });

  it("rejects a seller even when company.update is granted", async () => {
    mocks.getCurrentUser.mockResolvedValue({ id: "seller-1" });
    mocks.userRoleFindFirst.mockResolvedValue(null);
    mocks.can.mockResolvedValue(true);

    const [user, error] = await requireCompanyStaffPermission("company.update");

    expect(user).toBeNull();
    expect(error?.status).toBe(403);
    expect(mocks.userRoleFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: "seller-1",
          role: { key: { in: ["ADMIN", "SUPPORT", "MODERATOR"] } },
        }),
      }),
    );
    expect(mocks.can).not.toHaveBeenCalled();
  });

  it("rejects a buyer even when company.read is granted", async () => {
    mocks.getCurrentUser.mockResolvedValue({ id: "buyer-1" });
    mocks.userRoleFindFirst.mockResolvedValue(null);
    mocks.can.mockResolvedValue(true);

    const [user, error] = await requireCompanyStaffPermission("company.read");

    expect(user).toBeNull();
    expect(error?.status).toBe(403);
    expect(mocks.can).not.toHaveBeenCalled();
  });

  it("allows SUPPORT to read global companies when company.read is granted", async () => {
    mocks.getCurrentUser.mockResolvedValue({ id: "support-1" });
    mocks.userRoleFindFirst.mockResolvedValue({ id: "support-role" });
    mocks.can.mockResolvedValue(true);

    const [user, error] = await requireCompanyStaffPermission("company.read");

    expect(error).toBeNull();
    expect(user).toEqual({ id: "support-1" });
    expect(mocks.can).toHaveBeenCalledWith("support-1", "company.read");
  });

  it("does not allow SUPPORT to mutate companies without company.update", async () => {
    mocks.getCurrentUser.mockResolvedValue({ id: "support-1" });
    mocks.userRoleFindFirst.mockResolvedValue({ id: "support-role" });
    mocks.can.mockResolvedValue(false);

    const [user, error] = await requireCompanyStaffPermission("company.update");

    expect(user).toBeNull();
    expect(error?.status).toBe(403);
    expect(mocks.can).toHaveBeenCalledWith("support-1", "company.update");
  });

  it("allows ADMIN when the requested company permission is granted", async () => {
    mocks.getCurrentUser.mockResolvedValue({ id: "admin-1" });
    mocks.userRoleFindFirst.mockResolvedValue({ id: "admin-role" });
    mocks.can.mockResolvedValue(true);

    const [user, error] = await requireCompanyStaffPermission("company.delete");

    expect(error).toBeNull();
    expect(user).toEqual({ id: "admin-1" });
  });
});
