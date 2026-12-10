import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (file: string) =>
  readFileSync(path.join(process.cwd(), file), "utf8");

/**
 * Historical Preview #346 regression contract.
 *
 * The original serviceTypeId/listingId migration is now part of the applied
 * App Preview migration history. Keep its additive schema contract covered.
 *
 * The current App Preview repair is separately guarded: the Sell7 DDL already
 * exists but is not yet recorded in Prisma history, while the monthly quota
 * migration remains pending. The workflow must back up to B2, verify a
 * disposable restore, reconcile the exact existing Sell7 schema, then apply
 * only the remaining quota migration. It must never receive Store or
 * Production database credentials.
 */
describe("Preview schema drift regression and guarded App Preview migration", () => {
  it("the historical serviceTypeId migration file exists", () => {
    const migrationDir = "prisma/migrations/20261118152000_link_listing_service_rfq";
    expect(existsSync(path.join(process.cwd(), migrationDir, "migration.sql"))).toBe(true);
  });

  it("the historical migration adds serviceTypeId to Listing", () => {
    const sql = read("prisma/migrations/20261118152000_link_listing_service_rfq/migration.sql");
    expect(sql).toContain('ADD COLUMN "serviceTypeId"');
    expect(sql).toContain('ALTER TABLE "Listing"');
    expect(sql).toContain("Listing_serviceTypeId_fkey");
  });

  it("the historical migration adds listingId to RFQ", () => {
    const sql = read("prisma/migrations/20261118152000_link_listing_service_rfq/migration.sql");
    expect(sql).toContain('ADD COLUMN "listingId"');
    expect(sql).toContain('ALTER TABLE "RFQ"');
    expect(sql).toContain("RFQ_listingId_key");
  });

  it("schema.prisma declares serviceTypeId on Listing", () => {
    const schema = read("prisma/schema.prisma");
    const listingBlock = schema.split("model Listing {")[1]?.split("}")[0] ?? "";
    expect(listingBlock).toContain("serviceTypeId");
    expect(listingBlock).toContain("@@index([serviceTypeId])");
  });

  it("preview-schema.prisma declares serviceTypeId on Listing", () => {
    const schema = read("prisma/preview-schema.prisma");
    expect(schema).toContain("serviceTypeId");
  });

  it("the current App Preview migration workflow is backup-gated and App Preview-only", () => {
    const workflow = read(".github/workflows/app-preview-single-migration.yml");
    expect(workflow).toContain("APPLY_APP_PREVIEW_QUOTA_MIGRATIONS_20261209");
    expect(workflow).toContain("workflow_dispatch:");
    expect(workflow).toContain("preview-backup");
    expect(workflow).toContain("backup-restore-and-migrate");
    expect(workflow).toContain("7701427422680793119");
    expect(workflow).toContain("HEAVIX_APP_PREVIEW_DATABASE_OID");
    expect(workflow).toContain("B2_BUCKET");
    expect(workflow).toContain("AGE_RECIPIENT");
    expect(workflow).toContain("aws --endpoint-url");
    expect(workflow).toContain("sha256sum -c");
    expect(workflow).toContain("pg_restore");
    expect(workflow).toContain("SellIn7DaysApplication_listingId_idx");
    expect(workflow).toContain("SellIn7DaysApplication_listingId_fkey");
    expect(workflow).toContain(
      "migrate resolve --applied 20261207130000_sell7_dynamic_attributes_listing_link",
    );
    expect(workflow).toContain(
      "20261208190000_monthly_listing_quotas_and_featured_expiry",
    );
    expect(workflow).toContain("migrate deploy --schema=prisma/schema.prisma");
    expect(workflow).not.toContain("STORE_DATABASE_URL");
    expect(workflow).not.toContain("PRODUCTION_DATABASE_URL");
  });

  it("the historical migration is additive (no destructive operations)", () => {
    const sql = read("prisma/migrations/20261118152000_link_listing_service_rfq/migration.sql");
    expect(sql).not.toMatch(/DROP\s+(TABLE|COLUMN|INDEX)/i);
    expect(sql).not.toMatch(/DELETE\s+FROM/i);
    expect(sql).not.toMatch(/TRUNCATE/i);
    expect(sql).toMatch(/ADD COLUMN/gi);
    expect(sql).toMatch(/CREATE INDEX/gi);
    expect(sql).toMatch(/FOREIGN KEY/gi);
  });
});
