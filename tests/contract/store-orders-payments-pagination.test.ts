import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), "utf8");

const orderApi = read("src/app/api/admin/store/orders/route.ts");
const paymentApi = read("src/app/api/admin/store/payments/route.ts");
const orderPage = read("src/app/admin/store/orders/page.tsx");
const paymentPage = read("src/app/admin/store/payments/page.tsx");

describe("Store orders and payments pagination contract", () => {
  it.each([
    ["orders", orderApi],
    ["payments", paymentApi],
  ])("%s API bounds limit and applies offset in the database", (_name, source) => {
    expect(source).toMatch(/Math\.min\(200, Math\.max\(1, Math\.floor\(requestedLimit\)\)\)/);
    expect(source).toMatch(/Math\.max\(0, Math\.floor\(requestedOffset\)\)/);
    expect(source).toMatch(/skip:\s*offset/);
    expect(source).toMatch(/take:\s*limit/);
    expect(source).toMatch(/orderBy:\s*\[\{\s*createdAt:\s*["']desc["']\s*\},\s*\{\s*id:\s*["']desc["']\s*\}\]/);
    expect(source).toMatch(/offset,/);
    expect(source).toMatch(/limit,/);
  });

  it.each([
    ["orders", orderPage],
    ["payments", paymentPage],
  ])("%s UI requests the selected page and exposes page navigation", (_name, source) => {
    expect(source).toMatch(/params\.set\(["']limit["'],\s*String\(pageSize\)\)/);
    expect(source).toMatch(/params\.set\(["']offset["'],\s*String\(page\s*\*\s*pageSize\)\)/);
    expect(source).toMatch(/setTotal\(Number\.isFinite\(json\.total\)\s*\?\s*json\.total\s*:\s*0\)/);
    expect(source).toMatch(/totalPages/);
    expect(source).toMatch(/setPage\(\(current\)\s*=>\s*Math\.min\(totalPages\s*-\s*1,\s*current\s*\+\s*1\)\)/);
    expect(source).toMatch(/page, pageSize\]\)/);
  });

  it("keeps pagination at the first page when search or filters change", () => {
    expect(orderPage).toMatch(/setQ\(e\.target\.value\);\s*setPage\(0\)/);
    expect(orderPage).toMatch(/setStatusFilter\(e\.target\.value\);\s*setPage\(0\)/);
    expect(orderPage).toMatch(/setPayFilter\(e\.target\.value\);\s*setPage\(0\)/);
    expect(paymentPage).toMatch(/setQ\(e\.target\.value\);\s*setPage\(0\)/);
    expect(paymentPage).toMatch(/setStatusFilter\(e\.target\.value\);\s*setPage\(0\)/);
    expect(paymentPage).toMatch(/setMethodFilter\(e\.target\.value\);\s*setPage\(0\)/);
  });
});
