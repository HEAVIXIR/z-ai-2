import { beforeEach, describe, expect, it, vi } from "vitest";

const { findMany } = vi.hoisted(() => ({
  findMany: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    category: {
      findMany,
    },
  },
}));

import { getListingCategoryPath } from "@/lib/listing-taxonomy";

describe("getListingCategoryPath", () => {
  beforeEach(() => {
    findMany.mockReset();
  });

  it("restores a valid active parent chain when legacy category levels are one-based", async () => {
    findMany.mockResolvedValue([
      {
        id: "machine-root",
        name: "ماشین‌آلات",
        nameEn: "Machinery",
        slug: "machinery",
        icon: null,
        level: 1,
        parentId: null,
        children: [{
          id: "excavator",
          name: "بیل مکانیکی",
          nameEn: "Excavator",
          slug: "excavator",
          icon: null,
        }],
      },
      {
        id: "excavator",
        name: "بیل مکانیکی",
        nameEn: "Excavator",
        slug: "excavator",
        icon: null,
        level: 2,
        parentId: "machine-root",
        children: [],
      },
    ]);

    const result = await getListingCategoryPath(["machine-root", "excavator"], "CATALOG");

    expect(result.path.map((item) => item.id)).toEqual(["machine-root", "excavator"]);
    expect(result.categoryId).toBe("excavator");
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        id: { in: ["machine-root", "excavator"] },
        active: true,
        layer: "CATALOG",
      }),
    }));
  });

  it("rejects a submitted path whose parent chain is invalid", async () => {
    findMany.mockResolvedValue([
      {
        id: "excavator",
        name: "بیل مکانیکی",
        nameEn: "Excavator",
        slug: "excavator",
        icon: null,
        level: 2,
        parentId: "another-root",
        children: [],
      },
    ]);

    const result = await getListingCategoryPath(["excavator"], "CATALOG");

    expect(result).toEqual({ path: [], categoryId: "" });
  });

  it("rejects duplicate or oversized paths before querying the database", async () => {
    expect(await getListingCategoryPath(["root", "root"], "CATALOG")).toEqual({ path: [], categoryId: "" });
    expect(await getListingCategoryPath(["1", "2", "3", "4", "5", "6", "7"], "CATALOG")).toEqual({ path: [], categoryId: "" });
    expect(findMany).not.toHaveBeenCalled();
  });
});
