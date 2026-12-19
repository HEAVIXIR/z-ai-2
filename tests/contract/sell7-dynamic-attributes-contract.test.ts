import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const form = readFileSync(
  path.resolve(root, "src/app/sell-in-7-days/register/RegisterForm.tsx"),
  "utf8",
);
const api = readFileSync(
  path.resolve(root, "src/app/api/sell-in-7-days/route.ts"),
  "utf8",
);
const schema = readFileSync(path.resolve(root, "prisma/schema.prisma"), "utf8");
const migration = readFileSync(
  path.resolve(
    root,
    "prisma/migrations/20261207130000_sell7_dynamic_attributes_listing_link/migration.sql",
  ),
  "utf8",
);

describe("Sell in 7 Days dynamic attributes contract", () => {
  it("uses the shared inherited category attribute engine", () => {
    expect(form).toContain('from "@/components/listings/AttributeFields"');
    expect(form).toContain("buildAttributePayload(attributeDefs, attributes)");
    expect(form).toContain("validateAttributeFields(attributeDefs, attributes)");
    expect(form).toContain("categoryOptions.map");
    expect(api).toContain("validateListingAttributeValues(");
    expect(api).toContain("rawAttributeValues");
    expect(api).toMatch(/rawAttributeValues,\s*false,\s*true,/);
  });

  it("persists validated technical attributes and allows a later canonical Listing link", () => {
    expect(schema).toMatch(/model SellIn7DaysApplication\s*\{[\s\S]*?attributeValues\s+Json\?/);
    expect(schema).toMatch(/model SellIn7DaysApplication\s*\{[\s\S]*?listing\s+Listing\?/);
    expect(schema).toMatch(/model SellIn7DaysApplication\s*\{[\s\S]*?@@index\(\[listingId\]\)/);
    expect(schema).toMatch(/model Listing\s*\{[\s\S]*?sellIn7DaysApplications\s+SellIn7DaysApplication\[\]/);
    expect(migration).toMatch(/ADD COLUMN IF NOT EXISTS "attributeValues" JSONB/);
    expect(migration).toMatch(/ADD COLUMN IF NOT EXISTS "listingId" TEXT/);
    expect(migration).toContain('ON DELETE SET NULL');
  });
});
