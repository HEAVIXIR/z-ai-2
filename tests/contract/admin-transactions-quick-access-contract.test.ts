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
const navigationProvider = readFileSync(
  path.resolve(root, "src/components/admin/AdminNavigationProvider.tsx"),
  "utf8",
);
const navigation = readFileSync(
  path.resolve(root, "src/lib/admin/navigation-defaults.ts"),
  "utf8",
);

describe("admin transactions quick access contract", () => {
  it("renders transactions as a grouped menu from the permission-filtered navigation API", () => {
    expect(dashboard).toMatch(/<AdminQuickAccess\s+quickLinks=\{quickLinks\}\s*\/>/);
    expect(quickAccess).toContain("useAdminNavigation()");
    expect(navigationProvider).toContain('fetch("/api/admin/navigation"');
    expect(quickAccess).toMatch(/item\.key === "transactions"/);
    expect(quickAccess).toMatch(/<details/);
  });

  it("keeps all canonical transaction destinations inside the transactions group", () => {
    for (const href of [
      "/admin/deal-rooms",
      "/admin/inspections",
      "/admin/transport",
      "/admin/offers",
      "/admin/requests",
      "/admin/rfq",
      "/admin/auctions",
      "/admin/sell-in-7-days",
      "/admin/rejections",
    ]) {
      expect(navigation).toContain(href);
    }
    expect(dashboard).not.toContain('href: "/admin/resources/deals"');
    expect(dashboard).not.toContain('href: "/admin/requests"');
    expect(dashboard).not.toContain('href: "/admin/offers"');
    expect(dashboard).not.toContain('href: "/admin/rfq"');
    expect(dashboard).not.toContain('href: "/admin/auctions"');
    expect(dashboard).toContain('{ title: "فروش در ۷ روز", href: "/admin/sell-in-7-days",');
    expect(quickAccess.indexOf('href="/admin/resources/deals"')).toBeLessThan(
      quickAccess.indexOf("(loadingTransactions || navigationError || transactionItems.length > 0)"),
    );
    expect(quickAccess).toContain('aria-label="دسترسی سریع"');
  });
});
