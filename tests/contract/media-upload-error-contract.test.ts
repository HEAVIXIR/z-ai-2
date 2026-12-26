import { describe, expect, it } from "vitest";
import fs from "node:fs";

const read = (file: string) => fs.readFileSync(file, "utf8");

describe("media upload API failure contract", () => {
  it("returns classified codes and does not report codec failures as client image errors", () => {
    const service = read("src/lib/media-service.ts");
    const route = read("src/app/api/media/staging/route.ts");
    const classifier = read("src/lib/media-error-classification.ts");

    expect(service).toContain("classifyImageProcessingError(error)");
    expect(service).toContain("classifyB2StorageError(error)");
    expect(route).toContain("getMediaUploadHttpStatus(result.code)");
    expect(route).toContain("code: result.code ?? \"MEDIA_UPLOAD_INTERNAL_ERROR\"");
    expect(classifier).toContain("MEDIA_IMAGE_PROCESSING_FAILED");
    expect(classifier).toContain("B2_MEDIA_CONFIG_MISSING");
    expect(classifier).toContain("MEDIA_IMAGE_INVALID");
    expect(route).toContain("LISTING_IMAGE_POLICY_UNAVAILABLE");
    expect(route).toContain('uploadStage === "listing-image-policy"');
  });

  it("uses the same status contract for the Admin upload endpoint", () => {
    const route = read("src/app/api/admin/upload/route.ts");
    expect(route).toContain("getMediaUploadHttpStatus(result.code)");
    expect(route).toContain("code: result.code ?? \"MEDIA_UPLOAD_INTERNAL_ERROR\"");
  });
});
