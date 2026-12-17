import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const API = fs.readFileSync(
  path.join(ROOT, "src/app/api/admin/users/route.ts"),
  "utf8",
);
const CLIENT = fs.readFileSync(
  path.join(ROOT, "src/app/admin/users/AdminUsersClient.tsx"),
  "utf8",
);

describe("Admin users — pagination and global statistics contract", () => {
  it("uses bounded offset pagination on the API query", () => {
    expect(API).toMatch(/skip:\s*offset/);
    expect(API).toMatch(/take:\s*limit/);
    expect(API).toMatch(/offset,\s*limit,/);
  });

  it("sorts listing counts in the database without a fixed 1,000-user cap", () => {
    expect(API).toMatch(/listings:\s*\{\s*_count:\s*["']desc["']/);
    expect(API).not.toMatch(/take:\s*1000/);
    expect(API).toMatch(/skip:\s*offset/);
  });

  it("returns global aggregate stats independently of the table filters", () => {
    expect(API).toMatch(/db\.user\.count\(\{\s*where:\s*\{\s*status:\s*["']ACTIVE["']/);
    expect(API).toMatch(/db\.user\.count\(\{\s*where:\s*\{\s*status:\s*["']PENDING["']/);
    expect(API).toMatch(/db\.user\.count\(\{\s*where:\s*\{\s*emailVerified:\s*true/);
    expect(API).toMatch(/db\.user\.count\(\{\s*where:\s*\{\s*mobileVerified:\s*true/);
    expect(API).toMatch(/db\.user\.count\(\{\s*where:\s*\{\s*userType:\s*["']SELLER["']/);
    expect(API).toMatch(/stats,/);
  });

  it("requests the selected page and exposes navigable pagination controls", () => {
    expect(CLIENT).toMatch(/params\.set\(["']limit["'],\s*String\(pageSize\)\)/);
    expect(CLIENT).toMatch(/params\.set\(["']offset["'],\s*String\(page\s*\*\s*pageSize\)\)/);
    expect(CLIENT).toMatch(/setPage\(\(current\)\s*=>\s*Math\.min\(totalPages\s*-\s*1,\s*current\s*\+\s*1\)\)/);
    expect(CLIENT).toMatch(/setPage\(0\)/);
  });

  it("does not present page-scoped counts as global stats", () => {
    expect(CLIENT).toMatch(/if\s*\(json\.stats\)\s*setStats\(json\.stats\)/);
    expect(CLIENT).not.toMatch(/active:\s*users\.filter/);
    expect(CLIENT).not.toMatch(/pending:\s*users\.filter/);
    expect(CLIENT).toMatch(/stats\.total\.toLocaleString/);
  });

  it("surfaces API and network failures for list and delete operations", () => {
    expect(CLIENT).toMatch(/if\s*\(!res\.ok\s*\|\|\s*!json\?\.success\)/);
    expect(CLIENT).toMatch(/setLoadError\(/);
    expect(CLIENT).toMatch(/role=["']alert["']/);
    expect(CLIENT).toMatch(/تلاش مجدد/);
  });
});
