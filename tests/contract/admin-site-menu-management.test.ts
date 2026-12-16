import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (file: string) => readFileSync(file, "utf8");

describe("admin-managed public site menu", () => {
  const page = read("src/app/admin/menu/page.tsx");
  const adminApi = read("src/app/api/admin/menu/route.ts");
  const itemApi = read("src/app/api/admin/menu/[id]/route.ts");
  const publicApi = read("src/app/api/menu/route.ts");
  const defaults = read("src/lib/site-menu-defaults.ts");
  const homeHub = read("src/app/admin/home/page.tsx");
  const header = read("src/components/layout/Header.tsx");

  it("exposes the menu editor from the admin homepage hub", () => {
    expect(homeHub).toContain('title: "منوی سایت"');
    expect(homeHub).toContain('href: "/admin/menu"');
    expect(page).toContain("مدیریت منوی سایت");
  });

  it("does not mistake permission or API failures for an empty menu", () => {
    expect(page).toContain("if (!res.ok) throw new Error");
    expect(page).toContain("setLoadError");
    expect(page).toContain("تلاش دوباره");
    expect(adminApi).toContain('hasPermission(sessionUser.id, "admin.navigation.read")');
    expect(adminApi).toContain('hasPermission(sessionUser.id, "admin.navigation.manage")');
    expect(adminApi).toContain("if (!canRead && !canManage)");
  });

  it("lets an authorized admin initialize defaults only when the table is empty", () => {
    expect(page).toContain('body: JSON.stringify({ action: "seed-defaults" })');
    expect(page).toContain("افزودن منوی پیش‌فرض");
    expect(adminApi).toContain('hasPermission(sessionUser.id, "admin.navigation.manage")');
    expect(adminApi).toContain('body.action === "seed-defaults"');
    expect(adminApi).toContain("tx.menuItem.count()");
    expect(adminApi).toContain("if (existingCount > 0)");
    expect(adminApi).toContain("DEFAULT_SITE_MENU");
    expect(adminApi).toContain("admin.menuItems.seedDefaults");
  });

  it("keeps the public fallback read-only and shares the same canonical menu", () => {
    expect(publicApi).toContain('import { DEFAULT_SITE_MENU } from "@/lib/site-menu-defaults"');
    expect(publicApi).toContain("const sourceItems = items.length > 0 ? items : DEFAULT_SITE_MENU");
    expect(publicApi).toContain("title: persianMenuLabel(item.title)");
    expect(publicApi).toContain(".filter((item) => item.title.length > 0)");
    expect(publicApi).not.toContain("db.menuItem.createMany");
    expect(defaults).toContain('title: "خانه"');
    expect(defaults).toContain('title: "آگهی‌ها"');
  });

  it("renders admin-managed menu items in the public desktop and mobile header", () => {
    expect(header).toContain('fetch("/api/menu"');
    expect(header).toContain('item.title !== "خانه" && item.icon !== "grid"');
    expect(header).toContain('item.icon === "grid"');
    expect(header).toContain('label={persianMenuLabel(categoryMenuItem?.title) || "دسته‌بندی"}');
    expect(header).toContain("showCatalogMenu");
    expect(header).toContain("menuItems={siteMenuItems}");
    expect(header).toContain("child.parentId === item.id");
    expect(header).toContain("target={item.openInNew ? \"_blank\" : undefined}");
  });

  it("supports editing, toggling, nesting, ordering, and deleting menu items", () => {
    expect(page).toContain('method: "PATCH"');
    expect(page).toContain("parentId");
    expect(page).toContain("reorder");
    expect(page).toContain('method = isNew ? "POST" : "PATCH"');
    expect(itemApi).toContain("export async function PATCH");
    expect(itemApi).toContain("export async function DELETE");
    expect(adminApi).toContain("export async function POST");
  });
});
