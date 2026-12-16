import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { persianMenuLabel } from "../../src/lib/persian-menu-label";

const read = (path: string) => readFileSync(path, "utf8");

describe("Persian-only navigation labels", () => {
  const adminApi = read("src/app/api/admin/navigation/route.ts");
  const adminProvider = read("src/components/admin/AdminNavigationProvider.tsx");
  const adminSidebar = read("src/components/admin/AdminSidebarNav.tsx");
  const resourcePage = read("src/app/admin/resources/[resource]/page.tsx");
  const warehousePage = read("src/app/admin/store/warehouses/page.tsx");
  const defaults = read("src/lib/admin/navigation-defaults.ts");
  const seed = read("prisma/seed-admin-navigation.ts");
  const publicHeader = read("src/components/layout/Header.tsx");
  const publicMenuApi = read("src/app/api/menu/route.ts");
  const adminMenuPage = read("src/app/admin/menu/page.tsx");
  const helper = read("src/lib/persian-menu-label.ts");

  it("does not return English technical paths or keys as admin navigation labels", () => {
    expect(adminApi).not.toContain("titleEn");
    expect(adminProvider).not.toContain("titleEn");
    expect(adminSidebar).toContain("persianMenuLabel(item.titleFa)");
    expect(adminSidebar).toContain("persianMenuLabel(group.titleFa)");
    expect(adminSidebar).not.toContain("Mode:");
  });

  it("does not render English resource aliases beneath Persian page titles", () => {
    expect(resourcePage).toContain("{config.titleFa}");
    expect(resourcePage).not.toContain("{config.titleEn}");
    expect(warehousePage).toContain("{config.titleFa}");
    expect(warehousePage).not.toContain("{config.titleEn}");
  });

  it("keeps all canonical admin menu labels Persian", () => {
    expect(defaults).toContain("سیگنال‌های تقاضا (هوش مصنوعی)");
    expect(defaults).not.toContain("titleEn:");
    expect(defaults).toContain("درخواست قیمت و تأمین");
    expect(defaults).toContain("بودجه هوش مصنوعی");
    expect(defaults).toContain("تأمین سازمانی");
    expect(defaults).not.toContain("'RFQ (B2B)'");
    expect(defaults).not.toContain("'بودجه AI'");
    expect(defaults).not.toContain("'تأمین B2B'");
    expect(seed).not.toContain("titleEn:");
  });

  it("keeps the public mega-menu footer in Persian and uses Persian category names", () => {
    expect(publicMenuApi).toContain("title: persianMenuLabel(item.title)");
    expect(adminMenuPage).toContain("persianMenuLabel(item.title)");
    expect(publicHeader).toContain("<span>بازار هوشمند صنعت</span>");
    expect(publicHeader).not.toContain("<span>HEAVIX INDUSTRIAL</span>");
    expect(publicHeader).toContain("persianMenuLabel(machinery.name)");
    expect(publicHeader).not.toContain("{machinery.nameEn}");
    expect(publicHeader).toContain("persianMenuLabel(cat.name)");
    expect(publicHeader).not.toContain("{cat.nameEn}");
    expect(helper).toContain("value.replace(/[A-Za-z]");
  });

  it("strips English aliases without changing the Persian menu label", () => {
    expect(persianMenuLabel("ماشین‌آلات Machinery")).toBe("ماشین‌آلات");
    expect(persianMenuLabel("درخواست خرید (RFQ)")).toBe("درخواست خرید");
    expect(persianMenuLabel("Home")).toBe("");
  });
});
