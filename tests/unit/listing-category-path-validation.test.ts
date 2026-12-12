import { describe, expect, it } from "vitest";
import {
  resolveListingCategoryPath,
  type ListingTaxonomyPayload,
} from "@/lib/listing-taxonomy";

const taxonomy: ListingTaxonomyPayload = {
  catalogRoots: [{
    id: "machine-root",
    name: "ماشین‌آلات",
    nameEn: "Machinery",
    slug: "machinery",
    icon: null,
    imageUrl: null,
    children: [{
      id: "excavator",
      name: "بیل مکانیکی",
      nameEn: "Excavator",
      slug: "excavator",
      icon: null,
      children: [{
        id: "crawler",
        name: "بیل زنجیری",
        nameEn: "Crawler Excavator",
        slug: "crawler-excavator",
        icon: null,
      }],
    }],
  }],
  serviceRoots: [{
    id: "service-root",
    name: "خدمات",
    nameEn: "Services",
    slug: "services",
    icon: null,
    imageUrl: null,
    children: [{
      id: "repair",
      name: "تعمیر",
      nameEn: "Repair",
      slug: "repair",
      icon: null,
      children: [],
    }],
  }],
  serviceTypes: [],
};

describe("resolveListingCategoryPath", () => {
  it("restores a valid nested path from the already-loaded taxonomy tree", () => {
    const result = resolveListingCategoryPath(
      taxonomy,
      ["machine-root", "excavator", "crawler"],
      "CATALOG",
    );

    expect(result.path.map((item) => item.id)).toEqual(["machine-root", "excavator", "crawler"]);
    expect(result.categoryId).toBe("crawler");
  });

  it("rejects a path whose next id is not a child of the previous category", () => {
    const result = resolveListingCategoryPath(
      taxonomy,
      ["machine-root", "crawler"],
      "CATALOG",
    );

    expect(result).toEqual({ path: [], categoryId: "" });
  });

  it("resolves only within the requested taxonomy layer", () => {
    expect(resolveListingCategoryPath(taxonomy, ["service-root", "repair"], "SERVICE").categoryId).toBe("repair");
    expect(resolveListingCategoryPath(taxonomy, ["service-root"], "CATALOG")).toEqual({ path: [], categoryId: "" });
  });

  it("rejects duplicate and oversized paths", () => {
    expect(resolveListingCategoryPath(taxonomy, ["machine-root", "machine-root"], "CATALOG"))
      .toEqual({ path: [], categoryId: "" });
    expect(resolveListingCategoryPath(taxonomy, ["1", "2", "3", "4", "5", "6", "7"], "CATALOG"))
      .toEqual({ path: [], categoryId: "" });
  });
});
