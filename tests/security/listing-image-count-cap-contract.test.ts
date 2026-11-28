/**
 * HEAVIX — listing image count limit contract
 * Keeps seller/admin image mutation capped at 10 assets per listing.
 */
import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";

const route = fs.readFileSync(
  path.join(process.cwd(), "src/app/api/listings/[id]/route.ts"),
  "utf8",
);
const mutations = fs.readFileSync(
  path.join(process.cwd(), "src/lib/listing-image-mutations.ts"),
  "utf8",
);

describe("listing image count cap", () => {
  it("prevalidates the image count before listing-field updates", () => {
    expect(route).toContain("existingImageCount - removeCount + body.addImages.length > 10");
    expect(route).toContain('error: "A listing may have at most 10 images"');
  });

  it("enforces the cap again inside the image mutation transaction", () => {
    expect(mutations).toContain("const finalCount = existingCount - removeIds.length + body.addImages.length;");
    expect(mutations).toContain("if (finalCount > 10)");
    expect(mutations).toContain('new Error("A listing may have at most 10 images")');
  });
});
