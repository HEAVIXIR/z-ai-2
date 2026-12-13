import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const dashboard = readFileSync(path.resolve(root, "src/app/admin/dashboard/page.tsx"), "utf8");
const quickAccess = readFileSync(path.resolve(root, "src/components/admin/AdminQuickAccess.tsx"), "utf8");
const sidebar = readFileSync(path.resolve(root, "src/components/admin/AdminSidebarNav.tsx"), "utf8");
const provider = readFileSync(path.resolve(root, "src/components/admin/AdminNavigationProvider.tsx"), "utf8");
const layout = readFileSync(path.resolve(root, "src/app/admin/layout.tsx"), "utf8");

describe("admin dashboard quick access", () => {
  it("renders the permission-filtered Transactions group", () => {
    expect(dashboard).toContain("<AdminQuickAccess quickLinks={quickLinks} />");
    expect(dashboard).toContain('icon: "megaphone"');
    expect(dashboard).toContain('icon: "settings"');
    expect(dashboard).not.toContain("icon: Megaphone");
    expect(dashboard).not.toContain("iconKey:");
    expect(quickAccess).toContain("useAdminNavigation()");
    expect(quickAccess).toContain('item.key === "transactions"');
    expect(quickAccess).toContain("<details");
    expect(quickAccess).toContain("QUICK_LINK_ICONS[item.icon]");
    expect(quickAccess).toContain('"/admin/sell-in-7-days": Activity');
  });

  it("shares server-provided navigation and one background request between sidebar and quick access", () => {
    expect(sidebar).toContain("useAdminNavigation()");
    expect(provider).toContain('fetch("/api/admin/navigation"');
    expect(sidebar).not.toContain('fetch("/api/admin/navigation"');
    expect(quickAccess).not.toContain('fetch("/api/admin/navigation"');
    expect(layout).toContain("<AdminNavigationProvider initialNav={initialNav} initialError={initialNavError}>");
    expect(provider).toContain("if (initialError)");
    expect(layout).toContain("</AdminNavigationProvider>");
    expect(layout).toContain("buildCanonicalAdminNavigation(access.permissions)");
  });
});
