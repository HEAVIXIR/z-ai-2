import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

describe("Issue #534 admin dashboard quick access", () => {
  it("places the permission-filtered Transactions group before standalone quick links", () => {
    const source = readFileSync(join(process.cwd(), "src/components/admin/AdminQuickAccess.tsx"), "utf8");
    expect(source.indexOf('nav?.groups.find((item) => item.key === "transactions")')).toBeLessThan(
      source.indexOf("{quickLinks.map((item) =>"),
    );
    expect(source).toContain('aria-label="دسترسی سریع"');
  });

  it("exposes Sell in 7 Days as a separate dashboard quick link", () => {
    const source = readFileSync(join(process.cwd(), "src/app/admin/dashboard/page.tsx"), "utf8");
    expect(source).toContain('{ title: "فروش در ۷ روز", href: "/admin/sell-in-7-days",');
  });
});
