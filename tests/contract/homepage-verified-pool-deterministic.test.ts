import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const pageSource = readFileSync(path.join(root, "src/app/page.tsx"), "utf8");
const helperSource = readFileSync(
  path.join(root, "src/lib/homepage/verified-selection.ts"),
  "utf8",
);
const listingBundleSource = readFileSync(
  path.join(root, "src/lib/homepage-listing-bundle.ts"),
  "utf8",
);

describe("homepage verified-section — deterministic pool contract", () => {
  it("uses bounded SQL CTEs for strict and inclusive candidate pools", () => {
    const strictCte = listingBundleSource.split("verified_strict AS (")[1]?.split("verified_inclusive AS (")[0] ?? "";
    const inclusiveCte = listingBundleSource.split("verified_inclusive AS (")[1]?.split("latest AS (")[0] ?? "";

    expect(strictCte).toContain('l."verified" = TRUE');
    expect(strictCte).toContain("LIMIT 8");
    expect(inclusiveCte).not.toContain('l."verified" = TRUE');
    expect(inclusiveCte).toContain("LIMIT 8");
    expect(listingBundleSource).toContain('withHomepageQueryDiagnostics("listing.bundle"');
    expect(listingBundleSource).toContain('ORDER BY l."publishedAt" DESC NULLS LAST');
  });

  it("does not retain the old fixed 20-row pool query", () => {
    expect(pageSource).not.toContain("listing.verified-pool");
    expect(pageSource).not.toContain("verifiedCandidateRows");
    // The JS filter+slice that created the pool-of-20 limitation is gone
    expect(pageSource).not.toMatch(/verifiedCandidateRows\.filter/);
    expect(pageSource).not.toMatch(/verifiedRows\.slice\(0,\s*8\)/);
  });

  it("delegates selection to the pure selectVerifiedListings helper", () => {
    expect(pageSource).toContain("selectVerifiedListings");
    expect(pageSource).toContain("from \"@/lib/homepage/verified-selection\"");
  });

  it("preserves the admin setting read with safe null-default", () => {
    // The flag must default to true (verified-only) when the setting is absent
    expect(pageSource).toContain("verifiedSectionVerifiedOnly ?? true");
  });

  it("loads the live Listing bundle after cached hero configuration is resolved", () => {
    const heroConfigIndex = pageSource.indexOf('withHomepageQueryDiagnostics("homepage.hero-config"');
    const bundleIndex = pageSource.indexOf("await getHomepageListingBundle(heroCardListingIds)");

    expect(heroConfigIndex).toBeGreaterThanOrEqual(0);
    expect(bundleIndex).toBeGreaterThan(heroConfigIndex);
    expect(pageSource).toContain("verifiedStrictRows");
    expect(pageSource).toContain("verifiedInclusiveRows");
  });

  it("helper defaults to strict (verified-only) for null/undefined flag", () => {
    expect(helperSource).toContain("verifiedOnlyFlag ?? true");
    expect(helperSource).toContain("useStrict");
  });
});
