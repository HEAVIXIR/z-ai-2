import { describe, expect, it } from "vitest";
import {
  resolveListingCategoryPath,
  type ListingTaxonomyPayload,
} from "@/lib/listing-taxonomy";

const taxonomy: ListingTaxonomyPayload = {
  catalogRoots: [
    {
      id: "catalog-root",
      name: "ماشین‌آلات",
      nameEn: null,
      slug: "machines",
      icon: null,
      imageUrl: null,
      children: [
        {
          id: "catalog-child",
          name: "ماشین‌آلات عمرانی",
          nameEn: null,
          slug: "construction",
          icon: null,
          children: [
            {
              id: "catalog-leaf",
              name: "بیل مکانیکی",
              nameEn: null,
              slug: "excavators",
              icon: null,
            },
          ],
        },
      ],
    },
  ],
  serviceRoots: [
    {
      id: "service-root",
      name: "خدمات فنی",
      nameEn: null,
      slug: "technical-services",
      icon: null,
      imageUrl: null,
      children: [
        {
          id: "service-leaf",
          name: "تعمیرات",
          nameEn: null,
          slug: "repairs",
          icon: null,
        },
      ],
    },
  ],
  serviceTypes: [],
};

describe("cached listing taxonomy path resolution", () => {
  it("restores a valid root-to-leaf path without another database lookup", () => {
    const result = resolveListingCategoryPath(
      taxonomy,
      ["catalog-root", "catalog-child", "catalog-leaf"],
      "CATALOG",
    );

    expect(result.path.map((node) => node.id)).toEqual([
      "catalog-root",
      "catalog-child",
      "catalog-leaf",
    ]);
    expect(result.categoryId).toBe("catalog-leaf");
  });

  it("does not unlock a parent category that still has children", () => {
    const result = resolveListingCategoryPath(taxonomy, ["catalog-root"], "CATALOG");
    expect(result.path).toHaveLength(1);
    expect(result.categoryId).toBe("");
  });

  it("rejects cross-layer, non-contiguous, duplicate, and oversized paths", () => {
    expect(resolveListingCategoryPath(taxonomy, ["service-root"], "CATALOG")).toEqual({
      path: [],
      categoryId: "",
    });
    expect(resolveListingCategoryPath(taxonomy, ["catalog-root", "catalog-leaf"], "CATALOG")).toEqual({
      path: [],
      categoryId: "",
    });
    expect(resolveListingCategoryPath(taxonomy, ["catalog-root", "catalog-root"], "CATALOG")).toEqual({
      path: [],
      categoryId: "",
    });
    expect(resolveListingCategoryPath(taxonomy, Array(7).fill("catalog-root"), "CATALOG")).toEqual({
      path: [],
      categoryId: "",
    });
  });
});
