import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const source = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("brand logo AI controls", () => {
  it("renders the batch action only for users who can read and update brands", () => {
    const page = source("src/app/admin/taxonomy/brands/page.tsx");
    expect(page).toContain('canAll(sessionUser.id, ["brand.read", "brand.update"])');
    expect(page).toContain("{canManageBrandLogos && <BatchLogoSearchButton />}");
  });

  it("passes the same fail-closed permission decision to the brand detail client", () => {
    const page = source("src/app/admin/taxonomy/brands/[id]/page.tsx");
    const client = source("src/app/admin/taxonomy/brands/[id]/BrandControlCenter.tsx");
    expect(page).toContain('canAll(sessionUser.id, ["brand.read", "brand.update"])');
    expect(page).toContain("canManageBrandLogos={canManageBrandLogos}");
    expect(client).toContain("canManageBrandLogos = false");
    expect(client).toContain("{canManageBrandLogos && <div");
    expect(client).toContain("{canManageBrandLogos && aiModalOpen && (");
  });

  it("keeps the API-side read and update permission checks in place", () => {
    const searchRoute = source("src/app/api/admin/brands/[id]/search-logo/route.ts");
    const saveRoute = source("src/app/api/admin/brands/[id]/logo/route.ts");
    expect(searchRoute).toContain('hasPermission(sessionUser.id, "brand.read")');
    expect(saveRoute).toContain('hasPermission(sessionUser.id, "brand.update")');
  });
});
