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
    expect(openingLinks.every((tag) => tag.includes("prefetch={false}"))).toBe(true);
  });
});
