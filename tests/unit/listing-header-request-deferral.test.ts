import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (relativePath: string) =>
  readFileSync(path.join(process.cwd(), relativePath), "utf8");

describe("listing wizard header request deferral", () => {
  it("does not fetch header taxonomy or public settings until the user opens a header menu", () => {
    const header = read("src/components/layout/Header.tsx");
    const wizard = read("src/app/listings/new/NewListingWizard.tsx");
    expect(header).toContain("deferNonessentialDataUntilInteraction = false");
    expect(header).toContain("if (megaOpen === \"catalog\" || mobileOpen) setHeaderDataRequested(true)");
    expect(header).toContain("deferNonessentialDataUntilInteraction && !headerDataRequested");
    expect(header).toContain('fetch("/api/taxonomy?scope=header"');
    expect(header).toContain('fetch("/api/settings"');
    expect(wizard).toContain("<Header categories={[]} deferNonessentialDataUntilInteraction staticPosition />");
    expect(header).toContain('staticPosition ? "relative z-[200]" : "fixed inset-x-0 top-0 z-[200]"');
  });

  it("preserves eager header loading on pages that do not opt into deferral", () => {
    const header = read("src/components/layout/Header.tsx");
    expect(header).toContain("deferNonessentialDataUntilInteraction = false");
    expect(header).toContain("if (providedCatalogRoots?.length || (deferNonessentialDataUntilInteraction && !headerDataRequested)) return;");
    expect(header).toContain("if (siteSettings || (deferNonessentialDataUntilInteraction && !headerDataRequested)) return;");
  });
});
