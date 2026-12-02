import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const pageSource = readFileSync(
  path.join(process.cwd(), "src/app/page.tsx"),
  "utf8",
);

describe("homepage general brand directory", () => {
  it("renders the general brand directory separately from curated trusted brands", () => {
    expect(pageSource).toContain('import BrandsSection from "@/components/home/BrandsSection";');
    expect(pageSource).toContain("const tickerBrands: TickerBrand[] = allBrands.map");
    expect(pageSource).toContain('case "brands":');
    expect(pageSource).toContain("<BrandsSection brands={tickerBrands} totalBrands={brandCount} cmsConfig={cms} />");
    expect(pageSource).toContain('case "trusted-brands":');
    expect(pageSource).toContain("<TrustedBrandsSection");
    expect(pageSource).not.toContain("Legacy duplicate brands section is intentionally suppressed");
  });
});
