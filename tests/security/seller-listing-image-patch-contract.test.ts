/**
 * HEAVIX — seller PATCH listing image ownership contract
 *
 * Prevents seller listing edits from bypassing the authenticated media-upload
 * ownership checks that protect listing creation. Admin paste-URL workflows
 * remain intentionally separate.
 */
import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

const route = fs.readFileSync(
  path.join(process.cwd(), "src/app/api/listings/[id]/route.ts"),
  "utf8",
);

describe("seller listing PATCH image ownership contract", () => {
  it("loads only the current seller's Generic upload assets for image attachment", () => {
    expect(route).toContain('import { listAssets } from "@/lib/media-service";');
    expect(route).toContain('listAssets({ entityType: "Generic", entityId: userId, limit: 1000 })');
    expect(route).toContain("const ownedUrls = new Set(sellerAssets.map((asset) => asset.url));");
  });

  it("rejects image URLs not present in the seller-owned upload inventory", () => {
    expect(route).toContain("const requestedUrls = body.addImages.map");
    expect(route).toContain("!ownedUrls.has(url)");
    expect(route).toContain("Seller image URLs must reference the seller’s own uploaded assets");
    expect(route).toContain("status: 403");
  });

  it("keeps the admin upload/paste-URL path out of seller-only validation", () => {
    expect(route).toContain("if (!isAdmin && Array.isArray(body.addImages)");
  });
});
