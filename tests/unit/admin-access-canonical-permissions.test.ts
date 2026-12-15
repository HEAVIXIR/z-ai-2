import { describe, expect, it } from "vitest";
import { deriveAdminAccess } from "@/lib/admin-access";
import { PERMISSIONS } from "@/lib/authorization/permissions";

describe("canonical ADMIN permission contract", () => {
  it("grants the complete canonical permission matrix to an active ADMIN assignment", () => {
    const access = deriveAdminAccess([
      {
        role: {
          key: "ADMIN",
          // Simulate a stale/incomplete RolePermission join in the database.
          permissions: [{ permission: { key: "admin.dashboard.read" } }],
        },
      },
    ]);

    expect(access.isAdmin).toBe(true);
    expect(new Set(access.permissions)).toEqual(new Set(PERMISSIONS));
  });

  it("does not elevate non-admin roles beyond their explicit grants", () => {
    const access = deriveAdminAccess([
      {
        role: {
          key: "MODERATOR",
          permissions: [{ permission: { key: "listing.moderate" } }],
        },
      },
    ]);

    expect(access.isAdmin).toBe(false);
    expect(access.permissions).toEqual(["listing.moderate"]);
  });
});
