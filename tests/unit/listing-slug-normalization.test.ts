import { describe, expect, it } from "vitest";
import { normalizeListingSlug } from "@/lib/listing-slug";

describe("normalizeListingSlug", () => {
  const expected = "فروش-ویژه-کامیون-و-کشنده";

  it("decodes a percent-encoded Persian route segment", () => {
    expect(normalizeListingSlug(
      "%D9%81%D8%B1%D9%88%D8%B4-%D9%88%DB%8C%DA%98%D9%87-%DA%A9%D8%A7%D9%85%DB%8C%D9%88%D9%86-%D9%88-%DA%A9%D8%B4%D9%86%D8%AF%D9%87",
    )).toBe(expected);
  });

  it("preserves an already-decoded route segment", () => {
    expect(normalizeListingSlug(expected)).toBe(expected);
  });

  it("normalizes Unicode to NFC", () => {
    expect(normalizeListingSlug(expected.normalize("NFD"))).toBe(expected.normalize("NFC"));
  });
});
