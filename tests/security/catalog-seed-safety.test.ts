import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "../..");
const read = (relative: string) => readFileSync(path.join(root, relative), "utf8");

describe("catalog seed write-safety contracts", () => {
  it("requires the exact Preview guard before canonical catalog database reads", () => {
    const source = read("prisma/seed-catalog.ts");
    expect(source.indexOf("assertPreviewSeedTarget(db")).toBeGreaterThan(-1);
    expect(source.indexOf("assertPreviewSeedTarget(db")).toBeLessThan(source.indexOf("db.brand.findMany"));
    expect(source).not.toMatch(/db\.compatibilityEdge\.(create|upsert)\s*\(/);
  });

  it("requires the exact Preview guard before Phase 2 reads and prevents inferred links or verification", () => {
    const source = read("prisma/seed-phase2-catalog-core.ts");
    expect(source.indexOf("assertPreviewSeedTarget(db")).toBeGreaterThan(-1);
    expect(source.indexOf("assertPreviewSeedTarget(db")).toBeLessThan(source.indexOf("db.brand.findFirst"));
    expect(source).not.toContain("db.listing.update");
    expect(source).not.toContain('verifiedBy: "admin"');
  });

  it("requires the exact Preview guard and prevents inferred compatibility or RBAC writes in Phase 3", () => {
    const source = read("prisma/seed-phase3-catalog.ts");
    expect(source.indexOf("assertPreviewSeedTarget(db")).toBeGreaterThan(-1);
    expect(source.indexOf("assertPreviewSeedTarget(db")).toBeLessThan(source.indexOf("db.country.findFirst"));
    expect(source).not.toMatch(/db\.compatibilityEdge\.(create|upsert)\s*\(/);
    expect(source).not.toMatch(/db\.userRole\.(create|upsert)\s*\(/);
  });

  it("keeps the shared seed guard fail-closed on apply, environment, approval and exact DB identity", () => {
    const source = read("prisma/seed-preview-guard.ts");
    for (const required of [
      '--apply',
      'HEAVIX_ENV !== "preview"',
      'process.env[approvalVariable] !== "YES"',
      "HEAVIX_EXPECTED_PREVIEW_DATABASE_OID",
      "HEAVIX_EXPECTED_PREVIEW_SYSTEM_IDENTIFIER",
      "pg_control_system()",
    ]) expect(source).toContain(required);
  });
});
