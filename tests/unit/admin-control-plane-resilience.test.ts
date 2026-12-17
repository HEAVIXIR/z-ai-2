import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildCanonicalAdminNavigation } from "@/lib/admin/navigation-defaults";

const read = (path: string) => readFileSync(path, "utf8");

describe("admin control-plane resilience", () => {
  const navigationRoute = read("src/app/api/admin/navigation/route.ts");
  const navigationProvider = read("src/components/admin/AdminNavigationProvider.tsx");
  const sidebarNav = read("src/components/admin/AdminSidebarNav.tsx");
  const listingsRoute = read("src/app/api/admin/listings/route.ts");
  const listingsClient = read("src/app/admin/listings/AdminListingsClient.tsx");
  const listingsPage = read("src/app/admin/listings/page.tsx");
  const adminLayout = read("src/app/admin/layout.tsx");
  const navigationDefaults = read("src/lib/admin/navigation-defaults.ts");

  it("uses the ADMIN role as the navigation gate and filters destinations by canonical grants", () => {
    expect(navigationRoute).toContain("new Set(access.permissions)");
    expect(navigationRoute).toContain('userPermissions.has("admin.navigation.read")');
    expect(navigationRoute).toContain("filterItems");
    expect(navigationRoute).toContain("withNavigationReadTimeout(getCachedAdminNavigationRows(), 1_200)");
    expect(navigationRoute).toContain("canonical-defaults-");
  });

  it("does not leave the sidebar spinner running indefinitely", () => {
    expect(navigationProvider).toContain("new AbortController()");
    expect(navigationProvider).toContain("8_000");
    expect(navigationProvider).toContain("controller.abort()");
  });

  it("keeps the canonical server-rendered sidebar visible when DB navigation refresh fails", () => {
    expect(sidebarNav).toContain("if (error && !nav)");
    expect(sidebarNav).toContain("منوی پایه نمایش داده شده است");
    expect(sidebarNav).toContain('role="status"');
  });

  it("keeps successfully loaded listing rows independent of optional count/stat failures", () => {
    expect(listingsRoute).toContain("const listings = await db.listing.findMany");
    expect(listingsRoute).toContain("Promise.allSettled([");
    expect(listingsRoute).toContain("const stats = aggregate ? {");
    expect(listingsRoute).toContain("partial: totalResult.status !== \"fulfilled\"");
  });



  it("builds a minimal canonical menu from only granted permissions", () => {
    const permissions = ["admin.dashboard.read", "listing.read"];
    const nav = buildCanonicalAdminNavigation(permissions);
    expect(nav.standalone.map((item) => item.key)).toEqual(["dashboard", "listings"]);
    for (const group of nav.groups) {
      for (const item of group.items) {
        if (item.permissionKey) expect(permissions).toContain(item.permissionKey);
      }
    }
  });

  it("server-renders a permission-filtered canonical sidebar before client hydration", () => {
    expect(navigationDefaults).toContain("buildCanonicalAdminNavigation");
    expect(navigationDefaults).toContain("allowed.has(permissionKey)");
    expect(adminLayout).toContain("buildCanonicalAdminNavigation(access.permissions)");
    expect(adminLayout).toContain("<AdminNavigationProvider initialNav={initialNav} initialError={initialNavError}>");
    expect(navigationProvider).toContain("initialNav?: AdminNavResponse | null");
    expect(navigationProvider).toContain("useState<AdminNavResponse | null>(initialNav)");
    expect(navigationProvider).toContain("initialError?: string | null");
    expect(navigationProvider).toContain("if (initialError)");
    expect(adminLayout).toContain("initialError={initialNavError}");
  });

  it("server-renders the first bounded listing page and keeps client filtering available", () => {
    expect(listingsPage).toContain("db.listing.findMany");
    expect(listingsPage).toContain("take: PAGE_SIZE");
    expect(listingsPage).toContain("2_500");
    expect(listingsPage).toContain('access.permissions.includes("listing.read")');
    expect(listingsClient).toContain("skipInitialLoadRef");
    expect(listingsClient).toContain("initialData?.listings");
  });

  it("shows listing API failures instead of silently rendering an empty result", () => {
    expect(listingsClient).toContain("const [loadError, setLoadError]");
    expect(listingsClient).toContain("if (!res.ok)");
    expect(listingsClient).toContain("setLoadError(error instanceof Error");
    expect(listingsClient).toContain('role="alert"');
    expect(listingsClient).toContain("listings.length === 0 && !loadError");
  });
});
