import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  APP_PREVIEW_EXPORT_EXCLUDED_FIELDS,
  APP_PREVIEW_EXPORT_EXCLUDED_MODELS,
  APP_PREVIEW_EXPORT_FORMAT,
  APP_PREVIEW_EXPORT_IMPORT_ORDER,
  APP_PREVIEW_EXPORT_MANIFEST,
  APP_PREVIEW_EXPORT_SELF_REFERENCES,
  getAppPreviewExportPlan,
} from "@/lib/backup/app-preview-export-manifest";

type FieldMetadata = { type: string; isList: boolean; isRequired: boolean; isUpdatedAt: boolean };
type SchemaModel = {
  scalarFields: string[];
  primaryKey: string[];
  fieldTypes: Record<string, FieldMetadata>;
  dependencies: string[];
  selfReferences: string[];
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
    const fieldTypes: Record<string, FieldMetadata> = {};
    const dependencies = new Set<string>();
    const selfReferences = new Set<string>();

    for (const rawLine of body.split("\n")) {
      const line = rawLine.trim();
      if (!line || line.startsWith("//") || line.startsWith("@@")) continue;
      const field = line.match(/^(\w+)\s+([A-Za-z_][A-Za-z0-9_]*)(\[\])?(\?)?\s*(.*)$/);
      if (!field) continue;
      const [, fieldName, fieldType, listMarker, optionalMarker, attrs] = field;

      if (scalarTypes.has(fieldType)) {
        scalarFields.push(fieldName);
        fieldTypes[fieldName] = {
          type: fieldType,
          isList: Boolean(listMarker),
          isRequired: !optionalMarker,
          isUpdatedAt: /@updatedAt\b/.test(attrs),
        };
        if (/@id\b/.test(attrs)) primaryKey.push(fieldName);
      }

      const relation = line.match(/^\w+\s+(\w+)(?:\[\])?(?:\?)?\s+@relation\([^)]*fields:\s*\[([^\]]+)\]/);
      if (relation) {
        const target = relation[1];
        const localFields = relation[2].split(",").map((value) => value.trim());
        if (target === modelName) localFields.forEach((value) => selfReferences.add(value));
        else dependencies.add(target);
      }
    }

    expect(models.has(modelName), `Duplicate Prisma model: ${modelName}`).toBe(false);
    models.set(modelName, {
      scalarFields,
      primaryKey,
      fieldTypes,
      dependencies: [...dependencies],
      selfReferences: [...selfReferences],
    });
  }

  return models;
}

describe("App Preview logical-export manifest", () => {
  const schema = parseAppSchema(
    readFileSync(path.join(process.cwd(), "prisma/schema.prisma"), "utf8"),
  );
  const manifest = APP_PREVIEW_EXPORT_MANIFEST as Record<
    string,
    {
      delegate: string;
      primaryKey: readonly string[];
      fields: readonly string[];
      fieldTypes: Record<string, FieldMetadata>;
    }
  >;
  const excludedModels = APP_PREVIEW_EXPORT_EXCLUDED_MODELS as Record<string, string>;
  const excludedFields = APP_PREVIEW_EXPORT_EXCLUDED_FIELDS as Record<
    string,
    Record<string, string>
  >;
  const importOrder = APP_PREVIEW_EXPORT_IMPORT_ORDER as readonly string[];
  const selfReferences = APP_PREVIEW_EXPORT_SELF_REFERENCES as readonly {
    model: string;
    fields: readonly string[];
  }[];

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
      expect([...Object.keys(spec.fieldTypes)].sort()).toEqual([...spec.fields].sort());

      for (const fieldName of spec.fields) {
        expect(source!.scalarFields).toContain(fieldName);
        expect(spec.fieldTypes[fieldName]).toEqual(source!.fieldTypes[fieldName]);
      }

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

  it("provides a complete dependency-safe import order and two-pass self-reference list", () => {
    expect(importOrder.length).toBe(Object.keys(manifest).length);
    expect(new Set(importOrder).size).toBe(importOrder.length);
    expect([...importOrder].sort()).toEqual(Object.keys(manifest).sort());
    const index = new Map(importOrder.map((model, position) => [model, position]));

    for (const [modelName, source] of schema) {
      if (!manifest[modelName]) continue;
      for (const dependency of source.dependencies) {
        expect(excludedModels[dependency], `${modelName} depends on excluded model ${dependency}`).toBeUndefined();
        if (dependency !== modelName) {
          expect(index.get(dependency), `Missing import dependency ${dependency}`).toBeDefined();
          expect(index.get(dependency)!).toBeLessThan(index.get(modelName)!);
        }
      }
    }

    const expectedSelfReferences = [...schema]
      .filter(([modelName, source]) => manifest[modelName] && source.selfReferences.length > 0)
      .map(([model, source]) => ({ model, fields: [...source.selfReferences].sort() }))
      .sort((a, b) => a.model.localeCompare(b.model));
    const actualSelfReferences = selfReferences
      .map((item) => ({ model: item.model, fields: [...item.fields].sort() }))
      .sort((a, b) => a.model.localeCompare(b.model));
    expect(actualSelfReferences).toEqual(expectedSelfReferences);

    for (const item of selfReferences) {
      const source = schema.get(item.model)!;
      for (const field of item.fields) {
        expect(source.fieldTypes[field]?.isRequired).toBe(false);
      }
    }
  });

  it("exports the exact post-SMS schema stage without restoring ephemeral abuse counters", () => {
    const plan = getAppPreviewExportPlan("20270101190000_sms_abuse_controls", "APPLY_ONE_PENDING");
    expect(plan.planId).toBe("pre-sms-abuse-controls-v1");
    expect(plan.manifest.AuctionInvite).toBeDefined();
    expect(plan.manifest.Auction.fields).toContain("visibility");
    expect(plan.manifest.Auction.fields).toContain("sellerDecisionAt");
    expect(plan.stage).toBe(2);
    expect(plan.manifest.SmsAbuseCounter).toBeUndefined();
    expect(plan.importOrder).not.toContain("SmsAbuseCounter");
  });

  it("keeps ephemeral auth state and payment credentials out while preserving password hashes as restricted data", () => {
    for (const modelName of ["Session", "AdminSession", "VerificationCode", "Setting", "SmsAbuseCounter"]) {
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
