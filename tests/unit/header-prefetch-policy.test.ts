import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Header navigation prefetch policy", () => {
  it("disables speculative Next.js prefetch for all dynamic header destinations", () => {
    const header = readFileSync(
      resolve(process.cwd(), "src/components/layout/Header.tsx"),
      "utf8",
    );
    const openingLinks = header.match(/<Link\b[^>]*>/gs) ?? [];
    expect(openingLinks.length).toBeGreaterThan(0);
    const prefetchDisabledLinks = openingLinks.filter((tag) => tag.includes("prefetch={false}"));
    expect(prefetchDisabledLinks.length).toBeGreaterThanOrEqual(22);

    for (const href of ["/rentals", "/auctions", "/companies", "/store", "/login", "/listings/new"]) {
      const linkTag = openingLinks.find((tag) => tag.includes(`href="${href}"`));
      expect(linkTag).toBeDefined();
      expect(linkTag).toContain("prefetch={false}");
    }
  });
});
