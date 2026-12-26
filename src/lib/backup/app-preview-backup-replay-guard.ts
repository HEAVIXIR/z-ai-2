import type { GitHubOidcClaims } from "./github-oidc";

type ReplayDatabase = {
  $queryRaw<T = unknown>(query: TemplateStringsArray, ...values: unknown[]): Promise<T>;
};

function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (value) => value.toString(16).padStart(2, "0")).join("");
}

/**
 * Claims one export authorization per GitHub Actions workflow run attempt using
 * AuditLog.idempotencyKey, an existing PostgreSQL UNIQUE constraint. The key is
 * run-attempt scoped, so minting a second OIDC token in the same attempt cannot
 * obtain a second export. Only a digest of jti is retained for audit; no raw JWT/jti is stored.
 */
export async function claimGitHubOidcTokenOnce(
  database: ReplayDatabase,
  claims: GitHubOidcClaims,
): Promise<boolean> {
  const runIdentity = [
    claims.iss,
    claims.repository_id,
    claims.workflow_ref,
    claims.run_id,
    claims.run_attempt,
    claims.sha,
  ].join("\n");
  const replayKeyHash = toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(runIdentity)));
  const tokenJtiHash = toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(claims.jti)));
  const auditId = crypto.randomUUID();
  const auditMetadata = JSON.stringify({
    repository_id: claims.repository_id,
    workflow_ref: claims.workflow_ref,
    workflow_run_id: claims.run_id,
    workflow_run_attempt: claims.run_attempt,
    source_sha: claims.sha,
    replay_key_sha256: replayKeyHash,
    token_jti_sha256: tokenJtiHash,
    expires_at: new Date(claims.exp * 1000).toISOString(),
  });
  const rows = await database.$queryRaw<Array<{ id: string }>>`
    INSERT INTO "AuditLog"
      ("id", "idempotencyKey", "actorType", "action", "entityType", "entityId", "requestId", "reason", "afterJson")
    VALUES
      (${auditId}, ${replayKeyHash}, 'SYSTEM', 'backup.oidc.claim', 'AppPreviewBackup', ${claims.run_id}, ${claims.run_id}, 'Single-use App Preview export authorization', ${auditMetadata})
    ON CONFLICT ("idempotencyKey") DO NOTHING
    RETURNING "id"
  `;
  return rows.length === 1;
}
