import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const source = readFileSync(
  path.join(process.cwd(), "src/app/page.tsx"),
  "utf8",
);

describe("homepage verified listing query contract", () => {
  it("uses one configured verified-section query rather than two candidate reads", () => {
    expect(source).toContain('withHomepageQueryDiagnostics("listing.verified-section"');
    expect(source).not.toContain("verifiedStrictRows");
    expect(source).not.toContain("verifiedInclusiveRows");
    expect(source).not.toContain("selectVerifiedListings(");
  });

  it("preserves the default verified-only policy and the eight-row cap in the cached query", () => {
    expect(source).toContain("const verifiedOnlyFlag = siteSettings?.verifiedSectionVerifiedOnly ?? true");
    // The verified-only filter and take:8 now live in getCachedVerifiedListings
    // in homepage-cached-queries.ts, invoked with the verifiedOnlyFlag argument.
    expect(source).toContain("getCachedVerifiedListings(verifiedOnlyFlag)");
    const cacheSource = readFileSync(
      path.join(process.cwd(), "src/lib/homepage-cached-queries.ts"),
      "utf8",
    );
    expect(cacheSource).toContain("...(verifiedOnly ? { verified: true } : {})");
    expect(cacheSource).toContain("take: 8");
  });
});
