import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const API = fs.readFileSync(
  path.join(process.cwd(), "src/app/api/seller/leads/route.ts"),
  "utf8",
);
const CLIENT = fs.readFileSync(
  path.join(process.cwd(), "src/app/seller/leads/SellerLeadsClient.tsx"),
  "utf8",
);

describe("Seller CRM pagination, statistics, and mutation security", () => {
  it("requires CSRF validation for lead mutations", () => {
    expect(API).toMatch(/import \{ checkCsrf \} from ["']@\/lib\/csrf["']/);
    expect(API).toMatch(/export async function PATCH[\s\S]*?checkCsrf\(req\)/);
  });

  it("applies bounded offset pagination with stable ordering", () => {
    expect(API).toMatch(/Math\.min\(100, Math\.max\(1, Math\.floor\(requestedLimit\)\)\)/);
    expect(API).toMatch(/Math\.max\(0, Math\.floor\(requestedOffset\)\)/);
    expect(API).toMatch(/orderBy:\s*\[\{\s*createdAt:\s*["']desc["']\s*\},\s*\{\s*id:\s*["']desc["']\s*\}\]/);
    expect(API).toMatch(/skip:\s*offset/);
    expect(API).toMatch(/take:\s*limit/);
    expect(API).toMatch(/total,\s*offset,\s*limit,/);
  });

  it("calculates seller-wide KPI counts independently of the selected status filter", () => {
    expect(API).toMatch(/const sellerWhere = \{ listingId: \{ in: listingIds \} \}/);
    expect(API).toMatch(/db\.lead\.count\(\{ where: sellerWhere \}\)/);
    expect(API).toMatch(/db\\.lead\\.groupBy\\(\\{[\\s\\S]*?by: \\[["']status["']\\][\\s\\S]*?where: sellerWhere/);
    expect(API).toMatch(/db\\.lead\\.groupBy\\(\\{[\\s\\S]*?by: \\[["']leadType["']\\][\\s\\S]*?where: sellerWhere/);
    expect(API).toMatch(/const stats = \{[\s\S]*?total: allLeads,[\s\S]*?byStatus:/);
    expect(API).toMatch(/db\.lead\.count\(\{ where: filteredWhere \}\)/);
  });

  it("requests pages in the UI and keeps status KPI counts global", () => {
    expect(CLIENT).toMatch(/params\.set\(["']limit["'],\s*String\(pageSize\)\)/);
    expect(CLIENT).toMatch(/params\.set\(["']offset["'],\s*String\(pageNumber\s*\*\s*pageSize\)\)/);
    expect(CLIENT).toMatch(/loadLeads\(statusFilter, page\)/);
    expect(CLIENT).toMatch(/setPage\(0\)/);
    expect(CLIENT).toMatch(/data\.stats\.byStatus\[key\]/);
    expect(CLIENT).toMatch(/data\.total/);
  });
});
