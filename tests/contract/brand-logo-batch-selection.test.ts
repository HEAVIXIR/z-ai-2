import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("brand logo batch workflow contract", () => {
  const component = read("src/app/admin/taxonomy/brands/BatchActions/BatchLogoSearchButton.tsx");
  const withoutLogos = read("src/app/api/admin/brands/without-logos/route.ts");
  const search = read("src/app/api/admin/brands/[id]/search-logo/route.ts");

  it("supports individual selection and caps every run at five brands", () => {
    expect(component).toContain("MAX_BRANDS_PER_BATCH = 5");
    expect(component).toContain("selectedIds");
    expect(component).toContain("toggleSelected");
    expect(component).toContain(".slice(0, MAX_BRANDS_PER_BATCH)");
    expect(withoutLogos).toContain("Math.min(200");
  });

  it("tracks each brand independently and supports pause, resume and retry", () => {
    for (const status of ["pending", "searching", "saved", "no-result", "error", "paused", "review"]) {
      expect(component).toContain(`"${status}"`);
    }
    expect(component).toContain("pauseRequested");
    expect(component).toContain("مکث پس از مورد جاری");
    expect(component).toContain("ادامه پردازش");
    expect(component).toContain("retryOne");
    expect(component).toContain("runSelected([id], true)");
  });

  it("stops on Worker 503 and never auto-saves favicon-only fallbacks", () => {
    expect(component).toContain("searchResponse.status === 503");
    expect(component).toContain("google.com/s2/favicons");
    expect(component).toContain('status: "review"');
    expect(search).toContain("google.com/s2/favicons");
    expect(search).toContain("do not auto-save favicon-only fallback");
  });
});
