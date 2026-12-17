import { describe, expect, it } from "vitest";
import fs from "node:fs";

const read = (path: string) => fs.readFileSync(path, "utf8");

describe("Admin dashboard Worker budget contract", () => {
  it("queries only the bounded fields rendered by the dashboard", () => {
    const snapshot = read("src/lib/admin/dashboard-snapshot.ts");
    expect(snapshot).toContain('LIMIT 6');
    expect(snapshot).toContain('LIMIT 5');
    expect(snapshot).toContain("unstable_cache");
    expect(snapshot).toContain("{ revalidate: 30, tags: [\"admin:dashboard-snapshot\"] }");
    expect(snapshot).not.toContain('"AIGatewayLog"');
    expect(snapshot).not.toContain('"ListingOffer"');
    expect(snapshot).not.toContain('"FeatureFlag"');
    expect(snapshot).not.toContain('"RFQ"');
  });

  it("shares one cached navigation query between sidebar and quick access", () => {
    const provider = read("src/components/admin/AdminNavigationProvider.tsx");
    const sidebar = read("src/components/admin/AdminSidebarNav.tsx");
    const quickAccess = read("src/components/admin/AdminQuickAccess.tsx");
    const dashboardPage = read("src/app/admin/dashboard/page.tsx");
    const navigationRoute = read("src/app/api/admin/navigation/route.ts");

    expect(navigationRoute).toContain("getCurrentUserWithAdminAccess()");
    expect(navigationRoute).toContain("new Set(access.permissions)");
    expect(navigationRoute).not.toContain("getUserPermissions");
    expect(navigationRoute).toContain("unstable_cache");
    expect(navigationRoute).toContain('["admin-navigation-source-v1"]');
    expect(navigationRoute).not.toContain("requirePermissionAndGetPermissions");
    expect(dashboardPage).toContain('icon: "megaphone"');
    expect(dashboardPage).toContain('icon: "settings"');
    expect(dashboardPage).not.toContain("icon: Megaphone");
    expect(dashboardPage).not.toContain('from "lucide-react"');
    expect(dashboardPage).not.toContain("iconKey:");
    expect(quickAccess).toContain("QUICK_LINK_ICONS[item.icon]");
    expect(quickAccess).not.toContain("<item.icon");
    expect(provider).toContain('fetch("/api/admin/navigation"');
    expect(provider).toContain("cache: \"no-store\"");
    expect(sidebar).toContain("useAdminNavigation()");
    expect(quickAccess).toContain("useAdminNavigation()");
    expect(sidebar).not.toContain('fetch("/api/admin/navigation"');
    expect(quickAccess).not.toContain('fetch("/api/admin/navigation"');
  });
});
