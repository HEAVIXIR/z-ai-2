import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) =>
  readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("admin dashboard loading and error states", () => {
  it("renders a bounded skeleton while the database snapshot is loading", () => {
    const loading = read("src/app/admin/dashboard/loading.tsx");
    expect(loading).toContain('aria-busy="true"');
    expect(loading).toContain('aria-label="در حال بارگذاری مرکز فرماندهی"');
    expect(loading).toContain("animate-pulse");
    expect(loading).toContain("آمار سامانه");
  });

  it("exposes a retry action without leaking database error details", () => {
    const error = read("src/app/admin/dashboard/error.tsx");
    expect(error).toContain('"use client"');
    expect(error).toContain('role="alert"');
    expect(error).toContain("onClick={reset}");
    expect(error).toContain("console.error");
    expect(error).not.toContain("{error.message}");
    expect(error).toContain("تلاش مجدد");
  });
});
