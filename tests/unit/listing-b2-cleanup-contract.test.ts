import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (relativePath: string) =>
  readFileSync(path.join(process.cwd(), relativePath), "utf8");

describe("listing B2 orphan cleanup contract", () => {
  it("uses a canonical 24-hex parser and listing-scoped deletion policies", () => {
    const service = read("src/lib/media-service.ts");
    expect(service).toContain("listingMediaAssetIdFromUrl");
    expect(service).toContain('/^\\/api\\/media\\/([a-f0-9]{24})$/');
    expect(service).toContain('"LISTING_OWNER" | "LISTING_ADMIN"');
    expect(service).toContain('asset.entityType !== "Listing"');
    expect(service).toContain("asset.entityId !== options.expectedEntityId");
    expect(service).toContain('asset.uploadedBy !== userId');
    expect(service).toContain("deleteListingMediaAssets");
  });

  it("cleans B2 assets before seller image rows or listings are removed", () => {
    const route = read("src/app/api/listings/[id]/route.ts");
    expect(route).toContain("deleteListingMediaAssets");
    expect(route).toContain("ownerId: auth.isAdmin ? undefined : auth.userId");
    expect(route).toContain('status: 503');
    expect(route).toContain("mutateListingImages(db, id");
    expect(route).toContain("deleteListingMediaAssets");
    const deleteHandler = route.slice(route.indexOf("export async function DELETE"));
    expect(deleteHandler.indexOf("await deleteListingMediaAssets")).toBeLessThan(deleteHandler.indexOf("await db.listing.delete({ where: { id } })"));
    expect(deleteHandler).not.toContain("db.listing.delete(") || expect(deleteHandler).toContain("await db.listing.delete({ where: { id } })");
  });

  it("scopes admin image removal to the target listing and cleans single/bulk deletes", () => {
    const itemRoute = read("src/app/api/admin/listings/[id]/route.ts");
    const bulkRoute = read("src/app/api/admin/listings/route.ts");
    expect(itemRoute).toContain("where: { listingId: id, id: { in: removeImageIds } }");
    expect(itemRoute).toContain("deleteListingMediaAssets");
    expect(itemRoute).toContain('attachAsset(assetId, "Listing", id, user?.id ?? null, "ADMIN")');
    expect(itemRoute).toContain("actorType: \"ADMIN\"");
    expect(bulkRoute).toContain("deleteListingMediaAssets");
    expect(bulkRoute).toContain("uniqueIds.length > 100");
    expect(bulkRoute).toContain("marketplace.listing.bulk_deleteMany");
    expect(bulkRoute).toContain("await db.listing.deleteMany({ where: { id: { in: uniqueIds } } })");
  });

  it("deletes staged B2 media when the uploader's remove control is used", () => {
    const uploader = read("src/components/listings/ListingImageUploader.tsx");
    expect(uploader).toContain('fetch(`/api/media/${match[1]}`, { method: "DELETE" })');
    expect(uploader).toContain("uploadedAssetsRef.current = uploadedAssetsRef.current.filter");
    expect(uploader).toContain("onClick={() => void removeImage(imageUrl, index)}");
  });
});
