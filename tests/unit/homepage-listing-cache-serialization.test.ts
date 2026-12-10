import { describe, expect, it } from "vitest";
import { serializeHomepageListingForCache } from "@/lib/homepage-listing-cache-serialization";

describe("homepage listing cache serialization", () => {
  it("converts BigInt prices to JSON-safe decimal strings", () => {
    const source = {
      id: "listing-1",
      price: 987654321012345678n,
      publishedAt: new Date("2026-12-10T10:00:00.000Z"),
      images: [{ url: "https://cdn.example.test/listing.webp", alt: "machine" }],
    };

    const serialized = serializeHomepageListingForCache(source);

    expect(serialized.price).toBe("987654321012345678");
    expect(serialized.publishedAt).toBe(source.publishedAt);
    expect(() => JSON.stringify(serialized)).not.toThrow();
    expect(JSON.parse(JSON.stringify(serialized)).price).toBe("987654321012345678");
    expect(source.price).toBe(987654321012345678n);
  });

  it("preserves null prices", () => {
    const serialized = serializeHomepageListingForCache({ id: "listing-2", price: null });
    expect(serialized.price).toBeNull();
    expect(() => JSON.stringify(serialized)).not.toThrow();
  });

  it("does not convert zero into null", () => {
    const serialized = serializeHomepageListingForCache({ id: "listing-3", price: 0n });
    expect(serialized.price).toBe("0");
  });
});
