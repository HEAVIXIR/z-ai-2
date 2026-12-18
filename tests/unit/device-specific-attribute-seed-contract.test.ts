import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const seed = readFileSync(join(process.cwd(), "prisma/seed-device-specific-attributes.ts"), "utf8");

describe("device-specific attribute catalog seed safety", () => {
  it("is read-only by default and requires an explicit apply flag", () => {
    expect(seed).toContain('process.argv.includes("--apply")');
    expect(seed).toContain("if (!APPLY_CHANGES)");
    expect(seed).toContain("No writes performed.");
    expect(seed).toContain("Refusing to apply device attribute seed in Production.");
  });

  it("verifies the exact App Preview database identity before any seed reads or writes", () => {
    expect(seed).toContain('process.env.HEAVIX_ENV !== "preview"');
    expect(seed).toContain('process.env.HEAVIX_SEED_TARGET !== "app-preview"');
    expect(seed).toContain("HEAVIX_APP_PREVIEW_DATABASE_OID");
    expect(seed).toContain("pg_control_system()");
    expect(seed).toContain("EXPECTED_SYSTEM_IDENTIFIER");
    expect(seed).toContain("await assertPreviewTarget();");
  });

  it("preserves existing attribute definitions, options and category policy", () => {
    expect(seed).toContain("Refusing an implicit type change.");
    expect(seed).toContain("if (!optionExists)");
    expect(seed).toContain("update: {},");
    expect(seed).not.toContain("db.attributeOption.update(");
  });

  it("uses canonical category slugs for mining, warehouse and industrial equipment", () => {
    expect(seed).toContain('"Mining Dump Truck": ["dump-truck", "mining-dump-truck"]');
    expect(seed).toContain('Stackers: ["stackers", "stacker"]');
    expect(seed).toContain("Generators: [\"generator\", \"generators\"]");
    expect(seed).toContain("Compressors: [\"compressor\", \"compressors\"]");
    expect(seed).toContain("Pumps: [\"industrial-pumps\", \"pumps\"]");
  });

  it("applies shared device families only to the intended taxonomy nodes", () => {
    expect(seed).toContain('Crane: ["cranes-lifting"]');
    expect(seed).toContain('"Drilling Machine": ["drilling", "mining-drilling"]');
    expect(seed).toContain('"Concrete Mixer": ["concrete-mixer", "transit-mixer"]');
    expect(seed).toContain('"mobile-mining-crusher"');
    expect(seed).not.toContain("level: 1");
  });
});
