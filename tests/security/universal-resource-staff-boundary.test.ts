import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..", "..");
const RESOURCE_ROUTES = [
  "src/app/api/admin/resources/[resource]/route.ts",
  "src/app/api/admin/resources/[resource]/[id]/route.ts",
  "src/app/api/admin/resources/[resource]/bulk/route.ts",
  "src/app/api/admin/resources/[resource]/export/route.ts",
  "src/app/api/admin/resources/[resource]/[id]/action/route.ts",
];

describe("Universal Resource staff-only enforcement", () => {
  it.each(RESOURCE_ROUTES)(
    "%s checks staffOnly resources after permission authorization",
    (relativePath) => {
      const source = fs.readFileSync(path.join(ROOT, relativePath), "utf8");
      expect(source).toContain("config.staffOnly");
      expect(source).toContain("hasInternalStaffRole");
    },
  );

  it("marks global companies and orders resources as staff-only", () => {
    const source = fs.readFileSync(
      path.join(ROOT, "src/lib/admin/resources/store-resources.ts"),
      "utf8",
    );
    const companyStart = source.indexOf("export const companyConfig:");
    const orderStart = source.indexOf("export const orderConfig:");
    const nextConfigAfterCompany = source.indexOf("\nexport const ", companyStart + 10);
    const nextConfigAfterOrder = source.indexOf("\nexport const ", orderStart + 10);
    const companyBlock = source.slice(companyStart, nextConfigAfterCompany);
    const orderBlock = source.slice(orderStart, nextConfigAfterOrder);

    expect(companyBlock).toContain("staffOnly: true");
    expect(orderBlock).toContain("staffOnly: true");
  });
});
