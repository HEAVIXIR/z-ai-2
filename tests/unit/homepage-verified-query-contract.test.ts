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

  it("preserves the default verified-only policy and the eight-row cap", () => {
    expect(source).toContain("const verifiedOnlyFlag = siteSettings?.verifiedSectionVerifiedOnly ?? true");
    expect(source).toContain("getCachedVerifiedHomepageRows(verifiedOnlyFlag)");
    expect(source).toContain("async (verifiedOnly: boolean)");
    expect(source).toContain("...(verifiedOnly ? { verified: true } : {})");
    expect(source).toContain("take: 8");
  });
});
