import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("protected Preview migration deployment gate", () => {
  it("always runs paired read-only database diagnostics on protected Preview dispatch", () => {
    const workflow = read(".github/workflows/heavix-canonical-preview-deploy.yml");
    expect(workflow).toContain("id: exact_ci");
    expect(workflow).toContain("Always inspect paired Preview state on an explicitly dispatched, protected run.");
    expect(workflow).toContain("MAIN_PREVIEW_DATABASE_URL");
    expect(workflow).toContain("STORE_PREVIEW_DATABASE_URL");
    expect(workflow).toContain("HEAVIX_APP_PREVIEW_DATABASE_OID");
    expect(workflow).toContain("HEAVIX_STORE_PREVIEW_DATABASE_OID");
    expect(workflow).toContain("PGOPTIONS=\"-c default_transaction_read_only=on\"");
    expect(workflow).toContain('bunx prisma migrate diff --from-url "$url" --to-schema-datamodel "$schema" --exit-code');
    expect(workflow).toContain('report_migration_ledger App "$DATABASE_URL" prisma/migrations');
    expect(workflow).toContain('report_migration_ledger Store "$STORE_DATABASE_URL" prisma/store/migrations');
    expect(workflow).toContain('run_schema_diff App "$DATABASE_URL" prisma/schema.prisma');
    expect(workflow).toContain('run_schema_diff Store "$STORE_DATABASE_URL" prisma/store/schema.prisma');
    expect(workflow).toContain('DATABASE-ONLY MIGRATION:');
    expect(workflow).toContain('PENDING IN DATABASE:');
    expect(workflow).toContain('preview-schema-reconciliation.sql');
    const reconciliation = read(".github/scripts/preview-schema-reconciliation.sql");
    expect(reconciliation).toContain("information_schema.columns");
    expect(reconciliation).toContain("pg_indexes");
    expect(reconciliation).toContain("information_schema.table_constraints");
    expect(reconciliation).toContain("ListingQuotaUsage");
    expect(reconciliation).toContain("SellIn7DaysUploadGrant");
    expect(reconciliation).toContain("HomepageLayoutSettings");
    expect(reconciliation).toContain("AuctionInvite");
    expect(reconciliation).not.toMatch(/^\s*(ALTER|CREATE|DROP|TRUNCATE|INSERT|UPDATE|DELETE|GRANT|REVOKE)\b/im);
  });

  it("runs a protected, read-only Preview reconciliation on relevant Integration pushes", () => {
    const workflow = read(".github/workflows/heavix-preview-readonly-reconciliation.yml");
    expect(workflow).toContain("integration/preview-readiness-workerd-2026-11-15");
    expect(workflow).toContain("environment: heavix-preview-deploy");
    expect(workflow).toContain('PGOPTIONS="-c default_transaction_read_only=on"');
    expect(workflow).toContain("preview-schema-reconciliation.sql");
    expect(workflow).toContain("--from-migrations");
    expect(workflow).toContain('[[ "$migration" =~ ^[0-9]{14}_[a-z0-9_]+$ ]]');
    expect(workflow).toContain('[[ "$migration" =~ ^[0-9]{4}_[a-z0-9_]+$ ]]');
    expect(workflow).toContain('compare_applied_history App "$DATABASE_URL" prisma/migrations');
    expect(workflow).toContain('compare_applied_history Store "$STORE_DATABASE_URL" prisma/store/migrations');
    expect(workflow).toContain('app_diff_status="$APP_DIFF_STATUS"');
    expect(workflow).toContain('store_diff_status="$STORE_DIFF_STATUS"');
    expect(workflow).toContain("Paired Preview reconciliation summary");
    expect(workflow).toContain("both App and Store physical schemas match");

    expect(workflow).toContain('--to-url "$readonly_prisma_url_value"');
    expect(workflow).toContain('--shadow-database-url "$SHADOW_DATABASE_URL"');
    expect(workflow).toContain('url.searchParams.set("sslrootcert", "/etc/ssl/certs/ca-certificates.crt");');
    expect(workflow).toContain('url.searchParams.set("sslaccept", "strict");');
    expect(workflow).toContain('url.searchParams.set("sslcert", "/etc/ssl/certs/ca-certificates.crt");');
    expect(workflow).toContain('url.searchParams.set("sslmode", "require");');
    expect(workflow).toContain('--to-url "$readonly_prisma_url_value"');
    expect(workflow).toContain('PGSSLROOTCERT=/etc/ssl/certs/ca-certificates.crt');
    expect(workflow).toContain('options", "-c default_transaction_read_only=on"');
    expect(workflow).toContain("options=-c%20default_transaction_read_only%3Don");
    expect(workflow).not.toContain('bunx prisma migrate diff --from-url "$url"');
    expect(workflow).not.toContain("prisma migrate deploy");
    expect(workflow).not.toContain("prisma migrate reset");
    expect(workflow).not.toContain("prisma db push");
    expect(workflow).not.toContain("wrangler deploy");
    expect(workflow).not.toContain("INSERT INTO");
    expect(workflow).not.toContain("ALTER TABLE");
  });

  it("never applies migrations or writes to Preview databases from the deployment workflow", () => {
    const workflow = read(".github/workflows/heavix-canonical-preview-deploy.yml");
    expect(workflow).not.toContain("prisma migrate deploy");
    expect(workflow).not.toContain("prisma migrate reset");
    expect(workflow).not.toContain("prisma db push");
    expect(workflow).not.toContain("prisma db seed");
    expect(workflow.indexOf("Read-only paired Preview migration diagnostics")).toBeLessThan(
      workflow.indexOf("Deploy canonical Preview Worker only"),
    );
  });
});
