import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  APP_PREVIEW_EXPORT_EXCLUDED_FIELDS,
  APP_PREVIEW_EXPORT_EXCLUDED_MODELS,
  APP_PREVIEW_EXPORT_FORMAT,
  APP_PREVIEW_EXPORT_MANIFEST,
} from "@/lib/backup/app-preview-export-manifest";

type SchemaModel = {
  scalarFields: string[];
  primaryKey: string[];
};

function parseAppSchema(source: string): Map<string, SchemaModel> {
  const enumNames = new Set(
    [...source.matchAll(/^enum\s+(\w+)\s*\{/gm)].map((match) => match[1]),
  );
  const scalarTypes = new Set([
    "String", "Int", "BigInt", "Float", "Decimal", "Boolean", "DateTime", "Json", "Bytes",
    ...enumNames,
  ]);
  const models = new Map<string, SchemaModel>();

  for (const block of source.matchAll(/^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm)) {
    const [, modelName, body] = block;
    const scalarFields: string[] = [];
    const primaryKey: string[] = [];

    for (const rawLine of body.split("\n")) {
      const line = rawLine.trim();
      if (!line || line.startsWith("//") || line.startsWith("@@")) continue;
      const field = line.match(/^(\w+)\s+([A-Za-z_][A-Za-z0-9_]*)(?:\[\])?(?:\?)?\s*(.*)$/);
      if (!field) continue;
      const [, fieldName, fieldType, , attrs] = field;
      if (!scalarTypes.has(fieldType)) continue;
      scalarFields.push(fieldName);
      if (/@id\b/.test(attrs)) primaryKey.push(fieldName);
    }

    expect(models.has(modelName), `Duplicate Prisma model: ${modelName}`).toBe(false);
    models.set(modelName, { scalarFields, primaryKey });
  }

  return models;
}

describe("App Preview logical-export manifest", () => {
  const schema = parseAppSchema(
    readFileSync(path.join(process.cwd(), "prisma/schema.prisma"), "utf8"),
  );
  const manifest = APP_PREVIEW_EXPORT_MANIFEST as Record<
    string,
    { delegate: string; primaryKey: readonly string[]; fields: readonly string[] }
  >;
  const excludedModels = APP_PREVIEW_EXPORT_EXCLUDED_MODELS as Record<string, string>;
  const excludedFields = APP_PREVIEW_EXPORT_EXCLUDED_FIELDS as Record<
    string,
    Record<string, string>
  >;

  it("accounts for every App Prisma model exactly once", () => {
    const accountedFor = [...Object.keys(manifest), ...Object.keys(excludedModels)];
    expect(new Set(accountedFor).size).toBe(accountedFor.length);
    expect([...accountedFor].sort()).toEqual([...schema.keys()].sort());
    expect(APP_PREVIEW_EXPORT_FORMAT).toBe("heavix-app-preview-logical/v1");
  });

  it("allows only existing scalar fields and accounts for every excluded field", () => {
    for (const [modelName, spec] of Object.entries(manifest)) {
      const source = schema.get(modelName);
      expect(source, `Unknown manifest model: ${modelName}`).toBeDefined();
      expect(spec.delegate).toBe(modelName.charAt(0).toLowerCase() + modelName.slice(1));
      expect([...spec.primaryKey]).toEqual(source!.primaryKey);
      expect(spec.primaryKey).toEqual(["id"]);
      expect(spec.fields).toContain("id");
      expect(new Set(spec.fields).size).toBe(spec.fields.length);

      const excluded = Object.keys(excludedFields[modelName] ?? {});
      const accountedFields = [...spec.fields, ...excluded];
      expect(new Set(accountedFields).size).toBe(accountedFields.length);
      expect([...accountedFields].sort()).toEqual([...source!.scalarFields].sort());
    }

    for (const [modelName, reason] of Object.entries(excludedModels)) {
      expect(schema.has(modelName), `Unknown excluded model: ${modelName}`).toBe(true);
      expect(reason.trim().length).toBeGreaterThan(10);
      expect(manifest[modelName]).toBeUndefined();
    }

    for (const [modelName, fields] of Object.entries(excludedFields)) {
      expect(manifest[modelName], `Excluded fields reference a non-exported model: ${modelName}`).toBeDefined();
      for (const [fieldName, reason] of Object.entries(fields)) {
        expect(schema.get(modelName)!.scalarFields).toContain(fieldName);
        expect(reason.trim().length).toBeGreaterThan(10);
      }
    }
  });

  it("keeps ephemeral auth state and payment credentials out while preserving password hashes as restricted data", () => {
    for (const modelName of ["Session", "AdminSession", "VerificationCode", "Setting"]) {
      expect(excludedModels[modelName]).toBeDefined();
    }

    expect(excludedFields.SiteSettings).toHaveProperty("manualPaymentCardNumber");
    expect(excludedFields.SiteSettings).toHaveProperty("manualPaymentCardholder");
    expect(excludedFields.SiteSettings).toHaveProperty("zarinpalMerchantIdEncrypted");
    expect(excludedFields.Payment).toHaveProperty("manualCardNumberSnapshot");
    expect(excludedFields.Payment).toHaveProperty("manualCardholderSnapshot");

    expect(manifest.User.fields).toContain("passwordHash");
    expect(manifest.User.fields).not.toContain("token");
    expect(manifest.User.fields).not.toContain("tokenHash");
  });
});
