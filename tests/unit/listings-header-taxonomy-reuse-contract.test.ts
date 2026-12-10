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
  it("builds the header tree from the catalog rows already loaded by listings", () => {
    expect(listingsSource).toContain("const headerNodes = new Map<string, HeaderCategoryNode>()");
    expect(listingsSource).toContain("const headerCatalogRoots = headerCategoryRoots");
    expect(listingsSource).toContain('root.slug === "machinery" && child.children.length > 0');
    expect(listingsSource).toContain("<Header catalogRoots={headerCatalogRoots} />");
  });

  it("skips the duplicate header taxonomy request when server data is supplied", () => {
    expect(headerSource).toContain("catalogRoots: providedCatalogRoots");
    expect(headerSource).toContain("if (providedCatalogRoots?.length || (deferNonessentialDataUntilInteraction && !headerDataRequested)) return;");
    expect(headerSource).toContain("}, [providedCatalogRoots, deferNonessentialDataUntilInteraction, headerDataRequested]);");
    expect(headerSource).toContain("providedCatalogRoots?.length");
  });

  it("retains the fallback endpoint for pages that do not provide taxonomy", () => {
    expect(headerSource).toContain('fetch("/api/taxonomy?scope=header"');
  });
});
