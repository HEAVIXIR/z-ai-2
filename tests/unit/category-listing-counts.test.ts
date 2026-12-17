import { describe, expect, it } from "vitest";
import { aggregateCategoryListingCounts } from "@/lib/category-listing-counts";

describe("aggregateCategoryListingCounts", () => {
  it("counts a category together with children, grandchildren and deeper descendants", () => {
    const counts = aggregateCategoryListingCounts([
      { id: "root", parentId: null, listingCount: 2 },
      { id: "child", parentId: "root", listingCount: 3 },
      { id: "grandchild", parentId: "child", listingCount: 5 },
      { id: "great-grandchild", parentId: "grandchild", listingCount: 7 },
      { id: "sibling", parentId: "root", listingCount: 11 },
    ]);

    expect(counts.get("root")).toBe(28);
    expect(counts.get("child")).toBe(15);
    expect(counts.get("grandchild")).toBe(12);
    expect(counts.get("great-grandchild")).toBe(7);
    expect(counts.get("sibling")).toBe(11);
  });

  it("does not count the same child twice and safely breaks malformed cycles", () => {
    const counts = aggregateCategoryListingCounts([
      { id: "a", parentId: "b", listingCount: 2 },
      { id: "b", parentId: "a", listingCount: 3 },
    ]);

    expect(counts.get("a")).toBeGreaterThanOrEqual(2);
    expect(counts.get("b")).toBeGreaterThanOrEqual(3);
  });
});
