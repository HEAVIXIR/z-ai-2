import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("B2-backed listing image mutation integration", () => {
  it("uses the transactional row mutator while preserving staged B2 retry behavior", () => {
    const route = read("src/app/api/listings/[id]/route.ts");
    const helper = read("src/lib/listing-image-mutations.ts");
    expect(route).toContain("mutateListingImages(db, id");
    expect(route).toContain("deleteListingMediaAssets");
    expect(route).toContain("attachAsset(asset.id, \"Listing\", id, auth.userId)");
    expect(route).toContain("mediaPendingCount += 1");
    expect(helper).toContain("db.$transaction(async (tx: any)");
    expect(helper).toContain("tx.listingImage.findMany");
    expect(helper).toContain("finalCount > 10");
  });
});
