import { describe, expect, it } from "vitest";
import fs from "node:fs";

const read = (path: string) => fs.readFileSync(path, "utf8");

describe("Admin dashboard Worker budget contract", () => {
  it("queries only the bounded fields rendered by the dashboard", () => {
    const snapshot = read("src/lib/admin/dashboard-snapshot.ts");
    expect(snapshot).toContain('LIMIT 6');
    expect(snapshot).toContain('LIMIT 5');
    expect(snapshot).not.toContain('"AIGatewayLog"');
    expect(snapshot).not.toContain('"ListingOffer"');
    expect(snapshot).not.toContain('"FeatureFlag"');
    expect(snapshot).not.toContain('"RFQ"');
  });

  it("shares one cached navigation query between sidebar and quick access", () => {
    const hook = read("src/hooks/admin/use-navigation.ts");
    const sidebar = read("src/components/admin/AdminSidebarNav.tsx");
    const quickAccess = read("src/components/admin/AdminQuickAccess.tsx");
    const dashboardPage = read("src/app/admin/dashboard/page.tsx");
    const navigationRoute = read("src/app/api/admin/navigation/route.ts");

    expect(navigationRoute).toContain('requirePermissionAndGetPermissions(user.id, "admin.navigation.read")');
    expect(navigationRoute).not.toContain("getUserPermissions(user.id)");
    expect(dashboardPage).toContain('iconKey: "Megaphone"');
    expect(dashboardPage).not.toContain("from \"lucide-react\"");
    expect(dashboardPage).not.toContain("icon: Megaphone");
    expect(quickAccess).toContain("QUICK_LINK_ICONS[item.iconKey]");
    expect(hook).toContain('queryKey: ["admin-navigation"]');
    expect(hook).toContain("staleTime: 30_000");
    expect(hook).toContain("retry: false");
    expect(sidebar).toContain("useAdminNavigation");
    expect(quickAccess).toContain("useAdminNavigation");
    expect(sidebar).not.toContain('fetch("/api/admin/navigation"');
    expect(quickAccess).not.toContain('fetch("/api/admin/navigation"');
  });
});
