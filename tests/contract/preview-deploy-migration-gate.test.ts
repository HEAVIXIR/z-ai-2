import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("protected Preview migration deployment gate", () => {
  it("runs paired read-only database diagnostics only when the exact PR changes Prisma migrations", () => {
    const workflow = read(".github/workflows/heavix-canonical-preview-deploy.yml");
    expect(workflow).toContain("id: exact_ci");
    expect(workflow).toContain("steps.exact_ci.outputs.has_migrations == 'true'");
    expect(workflow).toContain("MAIN_PREVIEW_DATABASE_URL");
    expect(workflow).toContain("STORE_PREVIEW_DATABASE_URL");
    expect(workflow).toContain("HEAVIX_APP_PREVIEW_DATABASE_OID");
    expect(workflow).toContain("HEAVIX_STORE_PREVIEW_DATABASE_OID");
    expect(workflow).toContain("PGOPTIONS=\"-c default_transaction_read_only=on\"");
    expect(workflow).toContain("bunx prisma migrate diff --from-url \"$DATABASE_URL\"");
    expect(workflow).toContain("bunx prisma migrate diff --from-url \"$STORE_DATABASE_URL\"");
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

  it("uses the owner-selected canonical branch and supports the controlled Main cutover", () => {
    const workflow = read(".github/workflows/heavix-canonical-preview-deploy.yml");
    expect(workflow).toContain("vars.HEAVIX_CANONICAL_BRANCH");
    expect(workflow).toContain("CANONICAL_BRANCH");
    expect(workflow).toContain("integration/preview-readiness-workerd-2026-11-15|main");
    expect(workflow).toContain('test "$base_ref" = "$CANONICAL_BRANCH"');
    expect(workflow).toContain('test "${GITHUB_REF_NAME}" = "$CANONICAL_BRANCH"');
    expect(workflow).toContain("git/matching-refs/heads/$CANONICAL_BRANCH");
    expect(workflow).not.toContain('github.ref == \'refs/heads/integration/preview-readiness-workerd-2026-11-15\'');
  });

});
