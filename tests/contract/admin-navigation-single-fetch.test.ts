import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const api = readFileSync(
  path.resolve(root, "src/app/api/admin/navigation/route.ts"),
  "utf8",
);
const provider = readFileSync(
  path.resolve(root, "src/components/admin/AdminNavigationProvider.tsx"),
  "utf8",
);
const sidebar = readFileSync(
  path.resolve(root, "src/components/admin/AdminSidebarNav.tsx"),
  "utf8",
);
const quickAccess = readFileSync(
  path.resolve(root, "src/components/admin/AdminQuickAccess.tsx"),
  "utf8",
);

describe("admin navigation performance contract", () => {
  it("resolves navigation permission once and narrows database selects", () => {
    expect(api.match(/getCurrentUserWithAdminAccess\(\)/g)).toHaveLength(1);
    expect(api).not.toContain("getUserPermissions");
    expect(api).not.toContain("requirePermission");
    expect(api).toContain("new Set(access.permissions)");
    expect(api).toContain('userPermissions.has("admin.navigation.read")');
    expect(api).toContain("HEAVIX_ADMIN_NAV_SLOW");
    expect(api).toContain("navigationQueryMs");
    expect(api).toContain("select: {");
  });

  it("fetches navigation once and shares it between sidebar and quick access", () => {
    expect(provider.match(/fetch\("\/api\/admin\/navigation"/g)).toHaveLength(1);
    expect(sidebar).toContain("useAdminNavigation()");
    expect(quickAccess).toContain("useAdminNavigation()");
    expect(sidebar).not.toContain('fetch("/api/admin/navigation"');
    expect(quickAccess).not.toContain('fetch("/api/admin/navigation"');
  });
});
