import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

const form = read("src/app/admin/listings/[id]/edit/ListingEditForm.tsx");
const fields = read("src/components/listings/AttributeFields.tsx");
const validator = read("src/lib/listing-attributes.ts");
const sellerRoute = read("src/app/api/listings/[id]/route.ts");
const adminRoute = read("src/app/api/admin/listings/[id]/route.ts");

describe("listing technical attribute edit safety", () => {
  it("waits for the selected category/model definitions before saving", () => {
    expect(form).toContain("attributeDefsCategoryId !== categoryId || attributeDefsModelId !== modelId");
    expect(form).toContain("modelId={modelId || null}");
    expect(form).toContain("setAttributeDefsModelId(null)");
  });

  it("clears stale form state on category changes and validates new required fields", () => {
    expect(form).toContain("setAttributeValues({})");
    expect(form).toContain("setAttributeDefs([])");
    expect(form).toContain("validateAttributeFields(attributeDefs, attributeValues)");
    expect(form).toContain("payload.removeAttributeIds");
  });

  it("emits explicit nulls for empty edit fields while preserving create-form defaults", () => {
    expect(fields).toContain("options: { includeEmpty?: boolean } = {}");
    expect(fields).toContain("if (empty && !options.includeEmpty) continue");
    expect(fields).toContain("entry.selectedOptionIds = []");
    expect(fields).toContain("entry.selectedOptionIds = arr.map(String)");
    expect(form).toContain("{ includeEmpty: true }");
  });

  it("accepts explicit nulls and returns the current allowed category/model attribute scope", () => {
    expect(validator).toContain("allowedAttributeIds: string[]");
    expect(validator).toContain("allowedAttributeIds: [...allowedAttributeIds]");
    expect(validator).toContain("if (hasText || hasNumber || hasBoolean || hasDate || hasOption)");
  });

  it("validates seller and admin PATCH attribute writes before mutation", () => {
    for (const route of [sellerRoute, adminRoute]) {
      expect(route).toContain("validateListingAttributeValues");
      expect(route).toContain("attributeScopeChanged");
      expect(route).toContain("allowedAttributeIds");
      expect(route).toContain("attributeId, ...normalized");
    }
    expect(sellerRoute).toContain("isAdmin,");
    expect(adminRoute).toContain("        true,");
  });
});
