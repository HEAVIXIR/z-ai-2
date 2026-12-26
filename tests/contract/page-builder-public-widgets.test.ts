import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getDataSource, getWidget } from "@/lib/admin/page-builder/widget-registry";

const read = (file: string) => readFileSync(path.join(process.cwd(), file), "utf8");

describe("public PageBuilder widgets", () => {
  it("keeps public and permission-gated data sources separate", () => {
    expect(getDataSource("listing.latest.public")?.permissions).toEqual([]);
    expect(getDataSource("brand.popular.public")?.apiPath).toBe("/api/taxonomy/brands/public?sort=featured&limit=12");
    expect(getDataSource("article.latest.public")?.permissions).toEqual([]);
    expect(getDataSource("service.all.public")?.permissions).toEqual([]);
    expect(getDataSource("listing.latest")?.permissions).toContain("listing.read");
    expect(getDataSource("brand.popular")?.permissions).toContain("brand.read");
    expect(getDataSource("article.latest")?.permissions).toContain("content.read");
    expect(getDataSource("service.all")?.permissions).toContain("content.read");
  });

  it("registers public widgets without changing the current homepage", () => {
    expect(getWidget("brand-grid")?.defaultDataSource).toBe("brand.popular.public");
    expect(getWidget("service-grid")?.defaultDataSource).toBe("service.all.public");
    expect(getWidget("article-list")?.defaultDataSource).toBe("article.latest.public");
    const renderer = read("src/components/page-renderer/page-renderer.tsx");
    expect(renderer).toContain("normalizePublicWidgetCollection(json)");
    expect(renderer).toContain("'brand-grid': BrandGridWidget");
    expect(renderer).toContain("'service-grid': ServiceGridWidget");
    const homepage = read("src/app/page.tsx");
    expect(homepage).toContain("getCachedHomePageSections");
    expect(homepage).not.toContain('key: "brand-grid"');
  });

  it("fails closed for permission-gated widgets and sources on public renders", () => {
    const renderer = read("src/components/page-renderer/page-renderer.tsx");
    expect(renderer).toContain("if (widgetDef.permissions?.length)");
    expect(renderer).toContain("if (ds?.permissions?.length)");
    expect(renderer).toContain("Authentication is required for this data source.");
  });
});
