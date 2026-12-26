import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (file: string) => readFileSync(file, "utf8");

describe("homepage CTA metrics", () => {
  const cta = read("src/components/home/CtaSection.tsx");
  const page = read("src/app/page.tsx");

  it("uses live homepage counts instead of hardcoded demo numbers", () => {
    expect(cta).toContain("trustIndicators.map");
    expect(cta).not.toContain("۶۲۹+");
    expect(cta).not.toContain("۲۹+");
    expect(page).toContain('{ value: toFa(brandCount), label: "برند فعال" }');
    expect(page).toContain('{ value: toFa(activeListings), label: "آگهی منتشرشده" }');
  });
});
