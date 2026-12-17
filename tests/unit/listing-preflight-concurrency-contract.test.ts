import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const source = readFileSync(
  path.join(process.cwd(), "src/app/api/listings/route.ts"),
  "utf8",
);
const postHandler = source.slice(source.indexOf("export async function POST"));

describe("listing creation preflight concurrency contract", () => {
  it("loads service type and category together while preserving ordered validation", () => {
    expect(postHandler).toContain("const [serviceTypeResult, categoryResult] = await Promise.allSettled([");
    expect(postHandler).toContain("if (serviceTypeResult.status === \"rejected\") throw serviceTypeResult.reason");
    expect(postHandler).toContain("if (categoryResult.status === \"rejected\") throw categoryResult.reason");
    expect(postHandler).toContain("body.categoryId");
    expect(postHandler).toContain("if (body.categoryId && !category)");
  });

  it("loads brand, model, image policy, and active-listing count together", () => {
    expect(postHandler).toContain("const [brandResult, modelResult, imagePolicyResult, activeCountResult, ordinaryQuotaCountResult, featuredQuotaCountResult, purchasedFeaturedCreditsResult] = await Promise.allSettled([");
    expect(postHandler).toContain("getListingImagePolicy(user.id)");
    expect(postHandler).toContain("db.listing.count({ where: activeListingWhere })");
  });

  it("loads city and province together and validates them in the original order", () => {
    expect(postHandler).toContain("const [cityResult, provinceResult] = await Promise.allSettled([");
    expect(postHandler).toContain("if (cityResult.status === \"rejected\") throw cityResult.reason");
    expect(postHandler).toContain("if (provinceResult.status === \"rejected\") throw provinceResult.reason");
  });

  it("loads country, company membership, and dynamic attributes together", () => {
    expect(postHandler).toContain("const [countryResult, membershipResult, attributeValidationResult] = await Promise.allSettled([");
    expect(postHandler).toContain("validateListingAttributeValues(");
  });

  it("keeps the in-transaction attribute revalidation that protects against races", () => {
    expect(postHandler).toContain("const currentAttributeValidation = await validateListingAttributeValues(");
    expect(postHandler).toContain("      tx,");
  });
});
