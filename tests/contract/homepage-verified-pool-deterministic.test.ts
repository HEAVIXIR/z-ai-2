import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const pageSource = readFileSync(path.join(root, "src/app/page.tsx"), "utf8");
const helperSource = readFileSync(
  path.join(root, "src/lib/homepage/verified-selection.ts"),
  "utf8",
);

describe("homepage verified-section — configured query contract", () => {
  it("uses one configured verified-section query in the dependent batch", () => {
    expect(pageSource).toContain('withHomepageQueryDiagnostics("listing.verified-section"');
    expect(pageSource).toContain("const [machineCategoryCards, trustedBrandRows, activeStats, heroCardListingRows, verifiedRows] = await Promise.all([");
    expect(pageSource).not.toContain("verifiedStrictRows");
    expect(pageSource).not.toContain("verifiedInclusiveRows");
    expect(pageSource).not.toContain("listing.verified-pool");
  });

  it("applies the verified-only admin setting with a safe true default", () => {
    expect(pageSource).toContain("const verifiedOnlyFlag = siteSettings?.verifiedSectionVerifiedOnly ?? true");
    expect(pageSource).toContain("getCachedVerifiedHomepageRows(verifiedOnlyFlag)");
    expect(pageSource).toContain("async (verifiedOnly: boolean)");
    expect(pageSource).toContain("...(verifiedOnly ? { verified: true } : {})");
    expect(pageSource).toContain("take: 8");
  });

  it("retains the configured listing type and deterministic publication ordering", () => {
    expect(pageSource).toContain('listingType: { in: [...SUPPLY_LISTING_TYPES] }');
    expect(pageSource).toContain('orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }]');
  });

  it("keeps the existing pure selection helper default strict for its callers", () => {
    expect(helperSource).toContain("verifiedOnlyFlag ?? true");
    expect(helperSource).toContain("useStrict");
  });
});
