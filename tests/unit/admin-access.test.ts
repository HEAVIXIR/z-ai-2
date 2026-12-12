import { describe, expect, it } from "vitest";
import { deriveAdminAccess } from "@/lib/admin-access";

describe("deriveAdminAccess", () => {
  it("recognizes ADMIN membership and deduplicates permission keys", () => {
    const access = deriveAdminAccess([
      {
        role: {
          key: "ADMIN",
          permissions: [
            { permission: { key: "admin.navigation.read" } },
            { permission: { key: "listing.read" } },
          ],
        },
      },
      {
        role: {
          key: "MODERATOR",
          permissions: [
            { permission: { key: "listing.read" } },
            { permission: { key: "listing.moderate" } },
          ],
        },
      },
    ]);

    expect(access.isAdmin).toBe(true);
    expect(access.permissions).toEqual([
      "admin.navigation.read",
      "listing.read",
      "listing.moderate",
    ]);
  });

  it("does not grant admin access to non-admin roles", () => {
    const access = deriveAdminAccess([
      {
        role: {
          key: "MODERATOR",
          permissions: [{ permission: { key: "listing.read" } }],
        },
      },
    ]);

    expect(access.isAdmin).toBe(false);
    expect(access.permissions).toEqual(["listing.read"]);
  });

  it("fails closed for an empty role set", () => {
    expect(deriveAdminAccess([])).toEqual({ isAdmin: false, permissions: [] });
  });
});
