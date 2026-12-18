import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
const root = process.cwd();
const homepage = readFileSync(path.join(root, "src/app/page.tsx"), "utf8");
const renderer = readFileSync(path.join(root, "src/components/page-renderer/page-renderer.tsx"), "utf8");
describe("PageBuilder public rendering compatibility", () => {
  it("uses a published HOME AdminPage only as an explicit opt-in override", () => {
    expect(homepage).toContain('pageType: "HOME", status: "PUBLISHED"');
    expect(homepage).toContain("publishedVersionId");
    expect(homepage).toContain("validateLayout(layout).valid");
    expect(homepage).toContain("<PageRenderer layout={layout} userId={null} />");
    expect(homepage).toContain("createHomepageStageTimer");
    expect(homepage).toContain("getCachedPublishedHomePageLayout");
    expect(homepage).toContain("unstable_cache(");
    expect(homepage).toContain("[homepage-page-builder-fallback]");
  });
  it("uses the deployment-aware canonical origin rather than a Vercel-only or localhost fallback", () => {
    expect(renderer).toContain('import { SITE_BASE_URL } from "@/lib/site-config"');
    expect(renderer).toContain("SITE_BASE_URL + apiPath");
    expect(renderer).not.toContain("NEXT_PUBLIC_BASE_URL");
    expect(renderer).toContain("normalizePublicWidgetCollection(json)");
  });
});
