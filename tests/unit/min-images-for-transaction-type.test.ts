import { describe, it, expect } from "vitest";
import { minImagesForTransactionType } from "@/lib/transaction-type-routing";

describe("minImagesForTransactionType", () => {
  it("preserves the established one-image minimum for SALE", () => {
    expect(minImagesForTransactionType("SALE")).toBe(1);
  });

  it("requires 1 image for RENT", () => {
    expect(minImagesForTransactionType("RENT")).toBe(1);
  });

  it("requires 1 image for AUCTION", () => {
    expect(minImagesForTransactionType("AUCTION")).toBe(1);
  });

  it("requires 0 images for WANTED (demand type, no ListingImage)", () => {
    expect(minImagesForTransactionType("WANTED")).toBe(0);
  });

  it("requires 0 images for QUOTE", () => {
    expect(minImagesForTransactionType("QUOTE")).toBe(0);
  });

  it("requires 0 images for SERVICE_REQUEST", () => {
    expect(minImagesForTransactionType("SERVICE_REQUEST")).toBe(0);
  });

  it("requires 0 images for SERVICE_OFFER", () => {
    expect(minImagesForTransactionType("SERVICE_OFFER")).toBe(0);
  });

  it("handles lowercase input case-insensitively", () => {
    expect(minImagesForTransactionType("sale")).toBe(1);
    expect(minImagesForTransactionType("rent")).toBe(1);
    expect(minImagesForTransactionType("auction")).toBe(1);
  });

  it("handles null/undefined input safely", () => {
    expect(minImagesForTransactionType(null as unknown as string)).toBe(0);
    expect(minImagesForTransactionType(undefined as unknown as string)).toBe(0);
  });

  it("handles empty string", () => {
    expect(minImagesForTransactionType("")).toBe(0);
  });

  it("handles unknown transaction types with 0", () => {
    expect(minImagesForTransactionType("UNKNOWN")).toBe(0);
    expect(minImagesForTransactionType("FOO")).toBe(0);
  });
});
