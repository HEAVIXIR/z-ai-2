import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const dashboard = readFileSync(
  path.resolve(root, "src/app/admin/dashboard/page.tsx"),
  "utf8",
);
const quickAccess = readFileSync(
  path.resolve(root, "src/components/admin/AdminQuickAccess.tsx"),
  "utf8",
);
const navigationHook = readFileSync(
  path.resolve(root, "src/hooks/admin/use-navigation.ts"),
  "utf8",
);

describe("admin dashboard quick access", () => {
  it("renders a permission-filtered Transactions group with Sell in 7 Days inside it", () => {
    expect(dashboard).toContain("<AdminQuickAccess quickLinks={quickLinks} />");
    expect(quickAccess).toContain("useAdminNavigation()");
    expect(navigationHook).toContain('fetch("/api/admin/navigation"');
    expect(quickAccess).toContain('item.key === "transactions"');
    expect(quickAccess).toContain("<details");
    expect(quickAccess).toContain('"/admin/sell-in-7-days": Activity');
    expect(dashboard).not.toContain('href: "/admin/resources/deals"');
    expect(dashboard).not.toContain('href: "/admin/sell-in-7-days"');
  });
});
