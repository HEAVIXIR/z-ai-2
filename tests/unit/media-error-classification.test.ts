import { describe, expect, it } from "vitest";
import {
  classifyB2StorageError,
  classifyImageProcessingError,
  getMediaUploadHttpStatus,
} from "@/lib/media-error-classification";

describe("media upload failure classification", () => {
  it("does not mislabel missing Worker WASM/Node codec initialization as an invalid image", () => {
    const failure = classifyImageProcessingError(new Error("Cloudflare WASM codec modules are not initialized"));
    expect(failure.code).toBe("MEDIA_IMAGE_PROCESSING_FAILED");
    expect(failure.error).toContain("پردازش تصویر در سرور");
    expect(getMediaUploadHttpStatus(failure.code)).toBe(500);
  });

  it("keeps actual malformed and oversized image failures actionable", () => {
    const failure = classifyImageProcessingError(new Error("Image dimensions exceed the supported limit"));
    expect(failure.code).toBe("MEDIA_IMAGE_INVALID");
    expect(failure.error).toContain("ابعاد");
    expect(getMediaUploadHttpStatus(failure.code)).toBe(422);
  });

  it("identifies missing or out-of-scope B2 configuration without exposing credentials", () => {
    const missing = classifyB2StorageError(new Error("B2 media storage is not configured."));
    expect(missing.code).toBe("B2_MEDIA_CONFIG_MISSING");
    expect(missing.error).toContain("تنظیمات B2");
    expect(getMediaUploadHttpStatus(missing.code)).toBe(503);

    const invalid = classifyB2StorageError(new Error("B2 media storage configuration is outside the approved scope."));
    expect(invalid.code).toBe("B2_MEDIA_CONFIG_INVALID");
    expect(getMediaUploadHttpStatus(invalid.code)).toBe(503);
  });

  it("maps provider write and audit failures to server-side statuses", () => {
    const storage = classifyB2StorageError(new Error("B2 object operation failed (HTTP 403; code AccessDenied)."));
    expect(storage.code).toBe("B2_MEDIA_WRITE_FAILED");
    expect(getMediaUploadHttpStatus(storage.code)).toBe(502);
    expect(getMediaUploadHttpStatus("MEDIA_AUDIT_FAILED")).toBe(500);
    expect(getMediaUploadHttpStatus("MEDIA_FILE_INVALID")).toBe(422);
  });
});
