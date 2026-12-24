import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const workflow = readFileSync(
  path.join(process.cwd(), ".github/workflows/app-preview-backup.yml"),
  "utf8",
);

describe("App-only encrypted Preview backup workflow", () => {
  it("is bound to the exact Integration ref, dispatch event, OIDC workflow and protected environments", () => {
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
    expect(workflow).toContain("HEAVIX_APP_PREVIEW_EXPORT_URL");
    expect(workflow).toContain("HEAVIX_APP_PREVIEW_EXPORT_AUDIENCE");
    expect(workflow).toContain("migration_name:");
    expect(workflow).toContain("source_sha:");
    expect(workflow).toContain("CONFIRMATION: HEAVIX APP PREVIEW ${{ inputs.operation }} ${{ inputs.migration_name }}");
    expect(workflow).toContain('test "$CONFIRMATION" = "HEAVIX APP PREVIEW $OPERATION $MIGRATION_NAME"');
    expect(workflow).toContain("validate-request:");
    expect(workflow).toContain("--data-binary @\"$work/request.json\"");
    expect(workflow).toContain("schema_migration_history");
    expect(workflow).toContain("export_plan_id");
    expect(workflow).toContain("workflow_run_id: $workflow_run_id");
    expect(workflow).toContain(".workflow_run_id == $run");
  });

  it("pins Age v1.4.0 with checksum and verifies PQ encryption without exposing the production identity", () => {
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
  });

  it("never passes a database URL or private key to the Actions backup jobs", () => {
    expect(workflow).not.toContain("DATABASE_URL");
    expect(workflow).not.toContain("MAIN_PREVIEW_DATABASE_URL");
    expect(workflow).not.toContain("STORE_PREVIEW_DATABASE_URL");
    expect(workflow).not.toContain("AGE_IDENTITY");
    expect(workflow).not.toContain("MINISIGN_PRIVATE_KEY");
  });
});
