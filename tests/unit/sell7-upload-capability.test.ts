import { describe, expect, it } from "vitest";
import { FREE_LISTING_IMAGE_POLICY } from "@/lib/listing-image-policy-shared";
import {
  createSell7UploadCapability,
  hashSell7UploadCapabilityToken,
  isSell7UploadCapabilityToken,
  SELL7_UPLOAD_GRANT_TTL_MS,
  SELL7_UPLOAD_MAX_IMAGES,
  SELL7_UPLOAD_MAX_IMAGE_BYTES,
} from "@/lib/sell7-upload-grant";

describe("Sell7 private upload capability", () => {
  it("creates an unguessable base64url token and stores only its SHA-256 hash", () => {
    const first = createSell7UploadCapability();
    const second = createSell7UploadCapability();
    expect(isSell7UploadCapabilityToken(first.token)).toBe(true);
    expect(first.token).toHaveLength(43);
    expect(first.token).not.toBe(second.token);
    expect(first.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(first.tokenHash).toBe(hashSell7UploadCapabilityToken(first.token));
    expect(first.tokenHash).not.toBe(first.token);
  });

  it("rejects malformed or undersized bearer tokens", () => {
    expect(isSell7UploadCapabilityToken("")).toBe(false);
    expect(isSell7UploadCapabilityToken("short")).toBe(false);
    expect(isSell7UploadCapabilityToken("x".repeat(44))).toBe(false);
    expect(isSell7UploadCapabilityToken(null)).toBe(false);
    expect(isSell7UploadCapabilityToken(123)).toBe(false);
  });

  it("keeps the grant lifetime and anonymous image limits bounded", () => {
    expect(SELL7_UPLOAD_GRANT_TTL_MS).toBe(30 * 60 * 1000);
    expect(SELL7_UPLOAD_MAX_IMAGES).toBe(8);
    expect(SELL7_UPLOAD_MAX_IMAGE_BYTES).toBe(500_000);
    expect(SELL7_UPLOAD_MAX_IMAGE_BYTES).toBe(FREE_LISTING_IMAGE_POLICY.maxImageBytes);
  });
});
