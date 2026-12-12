import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const listingsSource = readFileSync(
  path.join(process.cwd(), "src/app/listings/page.tsx"),
  "utf8",
);
const headerSource = readFileSync(
  path.join(process.cwd(), "src/components/layout/Header.tsx"),
  "utf8",
);

describe("listings header taxonomy reuse contract", () => {
  it("defers the nonessential header catalog tree until user interaction", () => {
    expect(listingsSource).toContain('<Header categories={[]} deferNonessentialDataUntilInteraction />');
    expect(listingsSource).not.toContain("headerNodes");
    expect(listingsSource).not.toContain("headerCatalogRoots");
  });

  it("skips the duplicate header taxonomy request when server data is supplied or loading is deferred", () => {
    expect(headerSource).toContain("catalogRoots: providedCatalogRoots");
    expect(headerSource).toContain("if (providedCatalogRoots?.length || (deferNonessentialDataUntilInteraction && !headerDataRequested)) return;");
    expect(headerSource).toContain("}, [providedCatalogRoots, deferNonessentialDataUntilInteraction, headerDataRequested]);");
    expect(headerSource).toContain("providedCatalogRoots?.length");
  });

  it("retains the fallback endpoint for pages that do not provide taxonomy", () => {
    expect(headerSource).toContain('fetch("/api/taxonomy?scope=header"');
  });
});
