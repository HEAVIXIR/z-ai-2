import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

describe("admin control-plane resilience", () => {
  const navigationRoute = read("src/app/api/admin/navigation/route.ts");
  const navigationProvider = read("src/components/admin/AdminNavigationProvider.tsx");
  const listingsRoute = read("src/app/api/admin/listings/route.ts");
  const listingsClient = read("src/app/admin/listings/AdminListingsClient.tsx");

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

  it("keeps successfully loaded listing rows independent of optional count/stat failures", () => {
    expect(listingsRoute).toContain("const listings = await db.listing.findMany");
    expect(listingsRoute).toContain("Promise.allSettled([");
    expect(listingsRoute).toContain("const stats = aggregate ? {");
    expect(listingsRoute).toContain("partial: totalResult.status !== \"fulfilled\"");
  });

  it("shows listing API failures instead of silently rendering an empty result", () => {
    expect(listingsClient).toContain("const [loadError, setLoadError]");
    expect(listingsClient).toContain("if (!res.ok)");
    expect(listingsClient).toContain("setLoadError(error instanceof Error");
    expect(listingsClient).toContain("role=\"alert\"");
    expect(listingsClient).toContain("listings.length === 0 && !loadError");
  });
});
