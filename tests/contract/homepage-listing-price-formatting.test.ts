import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (file: string) => readFileSync(file, "utf8");

describe("homepage listing price rendering", () => {
  it("uses the shared price-type-aware formatter in every homepage listing card", () => {
    for (const file of [
      "src/components/home/Hero.tsx",
      "src/components/home/FeaturedMachineCard.tsx",
      "src/components/home/LatestAdsSection.tsx",
      "src/components/home/VerifiedMachinesCarousel.tsx",
    ]) {
      const source = read(file);
      expect(source).toContain("formatListingPrice");
    }
  });

  it("does not format a raw numeric price without considering priceType", () => {
    expect(read("src/components/home/FeaturedMachineCard.tsx")).not.toContain("formatCompactPrice(l.price)");
    expect(read("src/components/home/LatestAdsSection.tsx")).not.toContain("formatCompactPrice(ad.price)");
    expect(read("src/components/home/VerifiedMachinesCarousel.tsx")).not.toContain("formatCompactPrice(l.price)");
  });
});
