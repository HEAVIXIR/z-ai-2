import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const source = readFileSync(
  path.join(process.cwd(), "src/app/listings/page.tsx"),
  "utf8",
);
const filterData = readFileSync(
  path.join(process.cwd(), "src/lib/listing-page-filters.ts"),
  "utf8",
);

describe("listings page query parallelism contract", () => {
  it("limits the initial category payload to the catalog layer", () => {
    expect(filterData).toContain('where: { active: true, layer: "CATALOG" }');
    expect(source).toContain("getListingPageFilterData()");
  });

  it("loads the selected province and its cities in the initial Promise.all", () => {
    expect(source).toContain("const [filterData, industryCategoryRows, selectedProvince, brandMatches] = await Promise.all([");
    expect(source).toContain("sp.province\n      ? db.province.findUnique(");
    expect(source).toContain("const cities = selectedProvince?.cities ?? []");
    expect(source).not.toContain("const province = await db.province.findUnique(");
  });

  it("loads category filter metadata concurrently with the listing rows", () => {
    expect(source).toContain("const filterableAttrsPromise: Promise<FilterableAttr[]>");
    expect(source).toContain("const [fetchedRows, filterableAttrs] = await Promise.all([");
    expect(source).toContain("filterableAttrsPromise,");
  });
});
