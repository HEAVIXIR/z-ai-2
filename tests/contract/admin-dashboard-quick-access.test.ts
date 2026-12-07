import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const source = readFileSync(
  path.resolve(process.cwd(), "src/app/admin/dashboard/page.tsx"),
  "utf8",
);
const quickLinksStart = source.indexOf("const quickLinks = [");
const quickLinksEnd = source.indexOf("\n];", quickLinksStart);
const quickLinksSource = source.slice(quickLinksStart, quickLinksEnd);

describe("admin dashboard quick access", () => {
  it("places Transactions first and exposes Sell in 7 Days", () => {
    expect(quickLinksStart).toBeGreaterThanOrEqual(0);
    expect(quickLinksEnd).toBeGreaterThan(quickLinksStart);
    expect(quickLinksSource.indexOf('title: "معاملات"')).toBe(quickLinksSource.indexOf("const quickLinks = [") + "const quickLinks = [\n  ".length);
    expect(quickLinksSource).toContain('href: "/admin/resources/deals"');
    expect(quickLinksSource).toContain('title: "فروش در ۷ روز"');
    expect(quickLinksSource).toContain('href: "/admin/sell-in-7-days"');
  });
});
