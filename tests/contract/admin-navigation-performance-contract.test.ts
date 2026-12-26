import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const readSource = (path: string) =>
  readFileSync(join(process.cwd(), path), "utf8");

describe("admin navigation performance contract", () => {
  const auth = readSource("src/lib/auth.ts");
  const layout = readSource("src/app/admin/layout.tsx");
  const route = readSource("src/app/api/admin/navigation/route.ts");

  it("loads the session, ADMIN role, and permissions through one access helper", () => {
    expect(auth).toContain("getCurrentUserWithAdminAccess");
    expect(auth).toContain("userRoles");
    expect(auth).toContain("deriveAdminAccess(userRoles)");
    expect(layout).toContain("getCurrentUserWithAdminAccess");
    expect(layout).toContain("access.isAdmin");
    expect(layout).not.toContain("await isAdmin(user.id)");
  });

  it("does not perform a second permission query in the navigation API", () => {
    expect(route).toContain("getCurrentUserWithAdminAccess");
    expect(route).toContain("new Set(access.permissions)");
    expect(route).not.toContain("getUserPermissions");
  });

  it("caches only shared navigation metadata, not user-filtered responses", () => {
    expect(route).toContain("unstable_cache");
    expect(route).toContain('["admin-navigation-source-v1"]');
    expect(route).toContain("revalidate: 60");
    expect(route).toContain('"Cache-Control": "private, no-store"');
  });
});
