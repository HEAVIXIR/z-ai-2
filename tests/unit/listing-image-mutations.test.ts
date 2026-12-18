import { describe, expect, it, vi } from "vitest";
import { mutateListingImages } from "@/lib/listing-image-mutations";

function setup(overrides: Record<string, any> = {}) {
  const tx = {
    listingImage: {
      findMany: vi.fn().mockResolvedValue([]),
      count: vi.fn().mockResolvedValue(0),
      createMany: vi.fn().mockResolvedValue({ count: 0 }),
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      findFirst: vi.fn().mockResolvedValue(null),
      ...overrides,
    },
  };
  const db = {
    $transaction: vi.fn(async (callback: (tx: typeof tx) => unknown) => callback(tx)),
  };
  return { db, tx };
}

describe("mutateListingImages", () => {
  it("clears the old primary inside the transaction before creating a new primary", async () => {
    const { db, tx } = setup({ count: vi.fn().mockResolvedValue(2) });
    await mutateListingImages(db, "listing-1", {
      addImages: [{ url: "/api/media/0123456789abcdef01234567", isPrimary: true }],
    });
    expect(tx.listingImage.updateMany).toHaveBeenCalledWith({
      where: { listingId: "listing-1" },
      data: { isPrimary: false },
    });
    expect(tx.listingImage.updateMany.mock.invocationCallOrder[0]).toBeLessThan(
      tx.listingImage.createMany.mock.invocationCallOrder[0],
    );
    expect(tx.listingImage.createMany).toHaveBeenCalledWith({
      data: [{
        listingId: "listing-1",
        url: "/api/media/0123456789abcdef01234567",
        alt: null,
        isPrimary: true,
        sortOrder: 2,
      }],
    });
  });

  it("counts removals and additions atomically against the ten-image cap", async () => {
    const { db, tx } = setup({
      findMany: vi.fn().mockResolvedValue([{ id: "remove-1" }]),
      count: vi.fn().mockResolvedValue(10),
      findFirst: vi.fn().mockResolvedValue({ id: "keep-1" }),
    });
    const result = await mutateListingImages(db, "listing-1", {
      addImages: [{ url: "/api/media/0123456789abcdef01234567" }],
      removeImages: ["remove-1"],
    });
    expect(result).toMatchObject({ added: true, removed: true });
    expect(tx.listingImage.createMany).toHaveBeenCalledTimes(1);
    expect(tx.listingImage.deleteMany).toHaveBeenCalledTimes(1);
  });

  it("rejects foreign image IDs inside the transaction before any mutation", async () => {
    const { db, tx } = setup({ findMany: vi.fn().mockResolvedValue([]) });
    await expect(mutateListingImages(db, "listing-1", {
      removeImages: ["foreign-image"],
    })).rejects.toThrow("no longer belong");
    expect(tx.listingImage.deleteMany).not.toHaveBeenCalled();
    expect(tx.listingImage.createMany).not.toHaveBeenCalled();
  });

  it("selects a fallback primary when the current primary is removed", async () => {
    const { db, tx } = setup({
      findMany: vi.fn().mockResolvedValue([{ id: "primary-1" }]),
      findFirst: vi.fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: "fallback-1" }),
    });
    await mutateListingImages(db, "listing-1", { removeImages: ["primary-1"] });
    expect(tx.listingImage.updateMany).toHaveBeenCalledWith({
      where: { listingId: "listing-1", id: "fallback-1" },
      data: { isPrimary: true },
    });
  });

  it("rejects duplicate or conflicting primary selections before opening a transaction", async () => {
    const { db } = setup();
    await expect(mutateListingImages(db, "listing-1", {
      addImages: [
        { url: "one", isPrimary: true },
        { url: "two", isPrimary: true },
      ],
    })).rejects.toThrow("Only one primary image");
    await expect(mutateListingImages(db, "listing-1", {
      removeImages: ["same", "same"],
    })).rejects.toThrow("Duplicate image IDs");
    expect(db.$transaction).not.toHaveBeenCalled();
  });
});
