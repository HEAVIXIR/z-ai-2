import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("Preview crawler protection", () => {
  it("short-circuits crawler requests to the noindex brand directory only in Preview", () => {
    const middleware = readFileSync(
      resolve(process.cwd(), "src/middleware.ts"),
      "utf8",
    );
    expect(middleware).toContain('process.env.HEAVIX_ENV === "preview"');
    expect(middleware).toContain("meta-externalagent");
    expect(middleware).toContain("if (isBrandDirectory && isPreviewCrawler)");
    expect(middleware).toContain('"X-Robots-Tag": "noindex, nofollow"');
    expect(middleware).toContain('"/brands/:path*"');
  });
});
