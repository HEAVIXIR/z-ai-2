import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const seed = readFileSync(
  resolve(process.cwd(), "prisma/seed-device-specific-attributes.ts"),
  "utf8",
);

describe("device-specific attribute seed safety", () => {
  it("fails closed unless the exact approved App Preview database is selected", () => {
    expect(seed).toContain('process.env.HEAVIX_ENV !== "preview"');
    expect(seed).toContain('process.env.HEAVIX_SEED_TARGET !== "app-preview"');
    expect(seed).toContain("HEAVIX_APP_PREVIEW_DATABASE_OID");
    expect(seed).toContain("pg_control_system()");
    expect(seed).toContain("EXPECTED_SYSTEM_IDENTIFIER");
  });

  it("is read-only by default and requires an explicit apply flag", () => {
    expect(seed).toContain('const APPLY = process.argv.includes("--apply")');
    expect(seed).toContain('if (!APPLY)');
    expect(seed).toContain("Dry run complete");
  });

  it("resolves all device families before any write and refuses partial taxonomy coverage", () => {
    const missingCheck = seed.indexOf("if (missing.length)");
    const applyGate = seed.indexOf("if (!APPLY)");
    const writeTransaction = seed.indexOf("await db.$transaction");
    expect(missingCheck).toBeGreaterThan(-1);
    expect(applyGate).toBeGreaterThan(missingCheck);
    expect(writeTransaction).toBeGreaterThan(applyGate);
    expect(seed).toContain("Taxonomy coverage is incomplete");
    expect(seed).toContain("for (const level of [2, 3])");
    expect(seed).not.toContain("for (const level of [2, 3, 1])");
  });

  it("creates missing definitions, options and category links without overwriting existing admin settings", () => {
    expect(seed).toContain("tx.attributeDefinition.findUnique");
    expect(seed).toContain("tx.attributeDefinition.create");
    expect(seed).toContain("tx.attributeOption.findFirst");
    expect(seed).toContain("tx.attributeOption.create");
    expect(seed).toContain("tx.categoryAttribute.findUnique");
    expect(seed).toContain("tx.categoryAttribute.create");
    expect(seed).not.toContain("attributeDefinition.upsert");
    expect(seed).not.toContain("attributeOption.update");
    expect(seed).not.toContain("categoryAttribute.upsert");
    expect(seed).not.toContain("deleteMany");
    expect(seed).not.toContain("delete({");
  });

  it("preserves the device families and domain mapping from the legacy capability", () => {
    for (const category of [
      "Excavator", "Mining Excavator", "Wheel Loader", "Skid Steer Loader",
      "Compactor", "Telehandler", "Backhoe Loader", "Bulldozer", "Motor Grader",
      "Crane", "Forklift", "Reach Truck", "Stackers", "Mining Dump Truck",
      "Rigid Dump Truck", "Articulated Dump Truck", "Drilling Machine",
      "Crusher", "Screening Machine", "Asphalt Paver", "Asphalt Plant",
      "Road Roller", "Stabilizer", "Cold Milling Machine", "Batching Plant",
      "Concrete Mixer", "Concrete Pump", "Generators", "Compressors", "Pumps",
      "Tractor", "Combine Harvester",
    ]) {
      expect(seed).toContain(`"${category}"`);
    }
    expect(seed).toContain('Generators: "INDUSTRIAL_EQUIPMENT"');
    expect(seed).toContain('Tractor: "AGRICULTURE"');
  });
});
