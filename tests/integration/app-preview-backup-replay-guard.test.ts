import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { claimGitHubOidcTokenOnce } from "@/lib/backup/app-preview-backup-replay-guard";
import type { GitHubOidcClaims } from "@/lib/backup/github-oidc";

describe("App Preview backup replay claim PostgreSQL uniqueness", () => {
  it("accepts one winner under concurrent duplicate claims", async () => {
    const runId = "test-" + randomUUID();
    const claims = {
      iss: "https://token.actions.githubusercontent.com",
      jti: randomUUID(),
      repository_id: "1384356443",
      workflow_ref: "HEAVIXIR/z-ai-2/.github/workflows/app-preview-backup.yml@refs/heads/integration/preview-readiness-workerd-2026-11-15",
      run_id: runId,
      run_attempt: "1",
      sha: "a".repeat(40),
      exp: Math.floor(Date.now() / 1000) + 300,
    } as GitHubOidcClaims;

    try {
      const results = await Promise.all(
        Array.from({ length: 16 }, () => claimGitHubOidcTokenOnce(db, claims)),
      );
      expect(results.filter(Boolean)).toHaveLength(1);
      expect(await db.auditLog.count({ where: { entityId: runId, action: "backup.oidc.claim" } })).toBe(1);
    } finally {
      await db.auditLog.deleteMany({ where: { entityId: runId, action: "backup.oidc.claim" } });
    }
  });
});
