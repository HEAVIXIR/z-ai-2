import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const workflow = readFileSync(
  path.join(process.cwd(), ".github/workflows/app-preview-backup.yml"),
  "utf8",
);
const runner = readFileSync(
  path.join(process.cwd(), "scripts/ops/export-app-preview-logical.ts"),
  "utf8",
);
const exporter = readFileSync(
  path.join(process.cwd(), "src/lib/backup/app-preview-export-stream.ts"),
  "utf8",
);

describe("App-only encrypted Preview backup workflow", () => {
  it("is bound to the exact Integration ref, dispatch event and protected environments", () => {
    expect(workflow).toContain("name: HEAVIX App Preview encrypted backup");
    expect(workflow).toContain("workflow_dispatch:");
    expect(workflow).toContain("refs/heads/integration/preview-readiness-workerd-2026-11-15");
    expect(workflow).toContain("environment: app-preview-backup");
    expect(workflow).toContain("environment: app-preview-backup-readback");
    expect(workflow).toContain("id-token: write");
    expect(workflow).toContain("attestations: write");
    expect(workflow).toContain("artifact-metadata: write");
    expect(workflow).toContain("actions/attest@1e69f48acb82d1966a394da916b4c1698aa569d6");
    expect(workflow).toContain("subject-path:");
    expect(workflow).toContain("HEAVIX_APP_PREVIEW_DATABASE_URL");
    expect(workflow).toContain("migration_name:");
    expect(workflow).toContain("source_sha:");
    expect(workflow).toContain("validate-request:");
    expect(workflow).toContain("Export App Preview logical snapshot on GitHub Runner");
    expect(workflow).toContain("scripts/ops/export-app-preview-logical.ts");
    expect(workflow).toContain("PRE_HISTORY");
    expect(workflow).toContain("RESTORE_HISTORY");
    expect(workflow).toContain("heavix-app-preview-db-operations");
    expect(workflow).not.toContain("HEAVIX_APP_PREVIEW_EXPORT_URL");
    expect(workflow).not.toContain("ACTIONS_ID_TOKEN_REQUEST_URL");
    expect(workflow).not.toContain("X-HEAVIX-Export-Trace-Id");
  });

  it("pins Age v1.4.0 with checksum and verifies PQ encryption without exposing a private identity", () => {
    expect(workflow).toContain("age-v1.4.0-linux-amd64.tar.gz");
    expect(workflow).toContain('age_version: "v1.4.0"');
    expect(workflow).toContain("post_quantum: true");
    expect(workflow).toContain("63d2f666efd5456eff86c956449ecb322f2b6eb6c5a5af4714ebb318650867cd");
    expect(workflow).toContain("grep -Eq");
    expect(workflow).toContain("Detected Age version:");
    expect(workflow).toContain("Expected Age v1.4.0; refusing to continue.");
    expect(workflow).not.toContain('test "$(age --version)" = "v1.4.0"');
    expect(workflow).toContain('[[ "$AGE_RECIPIENT" == age1pq1* ]]');
    expect(workflow).toContain('[[ "$test_recipient" == age1pq1* ]]');
    expect(workflow).not.toContain("AGE_IDENTITY");
    expect(workflow).not.toContain("AGE_SECRET_KEY");
    expect(workflow).not.toContain("AGE-SECRET-KEY");
  });

  it("uses a TLS-verified direct App Preview connection with read-only identity and ledger preflight", () => {
    const preflight = workflow.split("      - name: Preflight direct App Preview connection")[1]
      .split("      - name: Export App Preview logical snapshot")[0];
    const exportStep = workflow.split("      - name: Export App Preview logical snapshot")[1]
      .split("      - name: Encrypt export")[0];
    expect(preflight).toContain("HEAVIX_APP_PREVIEW_DATABASE_URL");
    expect(preflight).toContain("sslmode") ;
    expect(preflight).toContain("verify-full");
    expect(preflight).toContain("default_transaction_read_only=on");
    expect(preflight).toContain("current_database()");
    expect(preflight).toContain("_prisma_migrations");
    expect(preflight).toContain("unfinished");
    expect(preflight).toContain("rolled_back");
    expect(exportStep).toContain("scripts/ops/export-app-preview-logical.ts");
    // The normalized URL is exported through GITHUB_ENV by the preceding
    // step, then inherited by the runner process (not redeclared in this step).
    expect(runner).toContain('required("HEAVIX_APP_PREVIEW_DATABASE_URL")');
    expect(workflow).toContain('appendFileSync(process.env.GITHUB_ENV, `HEAVIX_APP_PREVIEW_DATABASE_URL=');
    expect(exportStep).toContain("EXPECTED_DATABASE_OID");
    expect(exportStep).toContain("EXPECTED_SYSTEM_IDENTIFIER");
  });

  it("separates B2 write and read-only credentials and verifies remote ciphertext SHA-256", () => {
    const upload = workflow.split("  upload:")[1].split("  verify:")[0];
    const verify = workflow.split("  verify:")[1];
    expect(upload).toContain("HEAVIX_APP_PREVIEW_B2_WRITE_KEY_ID");
    expect(upload).toContain("HEAVIX_APP_PREVIEW_B2_WRITE_KEY");
    expect(upload).not.toContain("HEAVIX_APP_PREVIEW_B2_READ_KEY");
    expect(verify).toContain("HEAVIX_APP_PREVIEW_B2_READ_KEY_ID");
    expect(verify).toContain("HEAVIX_APP_PREVIEW_B2_READ_KEY");
    expect(verify).toContain("head-object");
    expect(verify).toContain("get-object");
    expect(verify).toContain("sha256sum");
    expect(upload).toContain("backup-provenance.sigstore.json");
    expect(verify).toContain("backup-provenance.sigstore.json");
    expect(verify).toContain("EXPECTED_PROVENANCE_SHA256");
    expect(verify).toContain('name: Verify B2 ciphertext read-back');
    expect(upload).toContain("shred -u");
  });

  it("never passes Store/Production URLs or private recovery keys to the backup runner", () => {
    expect(workflow).toContain("HEAVIX_APP_PREVIEW_DATABASE_URL");
    expect(workflow).not.toContain("MAIN_PREVIEW_DATABASE_URL");
    expect(workflow).not.toContain("STORE_PREVIEW_DATABASE_URL");
    expect(workflow).not.toContain("STORE_DATABASE_URL");
    expect(workflow).not.toContain("PRODUCTION_DATABASE_URL");
    expect(workflow).not.toContain("AGE_IDENTITY");
    expect(workflow).not.toContain("MINISIGN_PRIVATE_KEY");
    expect(runner).not.toContain("console.log(databaseUrl");
    expect(runner).not.toContain("console.error(databaseUrl");
  });

  it("validates the complete logical stream before allowing encryption", () => {
    expect(exporter).toContain('isolationLevel: "RepeatableRead"');
    expect(runner).toContain("maxDurationMs: 60_000");
    expect(runner).toContain("exact pre-migration history");
    expect(runner).toContain("plaintext_bytes_before_footer");
    expect(runner).toContain("model_counts");
    expect(runner).toContain("sensitive database diagnostics were withheld.");
    expect(runner).toContain('open(outputPath, "wx", 0o600)');
  });
});
