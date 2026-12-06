import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..", "..");
const COMPANY_ADMIN_ROUTES = [
  "src/app/api/admin/companies/route.ts",
  "src/app/api/admin/companies/[id]/route.ts",
  "src/app/api/admin/companies/[id]/branches/route.ts",
  "src/app/api/admin/companies/[id]/branches/[branchId]/route.ts",
  "src/app/api/admin/companies/[id]/documents/route.ts",
  "src/app/api/admin/companies/[id]/documents/[docId]/route.ts",
  "src/app/api/admin/companies/[id]/verifications/route.ts",
  "src/app/api/admin/companies/[id]/verifications/[verId]/route.ts",
];

describe("Company admin API staff boundary", () => {
  it.each(COMPANY_ADMIN_ROUTES)(
    "%s uses the staff-only company API guard",
    (relativePath) => {
      const content = fs.readFileSync(path.join(ROOT, relativePath), "utf8");
      expect(content).toContain("requireCompanyStaffPermission");
      expect(content).not.toMatch(/hasPermission\(sessionUser\.id/);
    },
  );
});
