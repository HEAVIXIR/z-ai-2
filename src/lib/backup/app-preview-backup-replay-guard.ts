import type { GitHubOidcClaims } from "./github-oidc";

type ReplayDatabase = {
  $queryRaw<T = unknown>(query: TemplateStringsArray, ...values: unknown[]): Promise<T>;
};

function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (value) => value.toString(16).padStart(2, "0")).join("");
}

/**
 * Claims a GitHub Actions OIDC token exactly once using AuditLog.idempotencyKey,
 * an existing PostgreSQL UNIQUE constraint already present in the base schema.
 * The key is a digest of immutable token/run identity; no JWT or raw jti is stored.
 */
export async function claimGitHubOidcTokenOnce(
  database: ReplayDatabase,
  claims: GitHubOidcClaims,
): Promise<boolean> {
  const identity = [
    claims.iss,
    claims.jti,
    claims.repository_id,
    claims.workflow_ref,
    claims.run_id,
    claims.run_attempt,
  ].join("\n");
  const tokenIdHash = toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(identity)));
  const auditId = crypto.randomUUID();
  const auditMetadata = JSON.stringify({
    repository_id: claims.repository_id,
    workflow_ref: claims.workflow_ref,
    workflow_run_id: claims.run_id,
    workflow_run_attempt: claims.run_attempt,
    source_sha: claims.sha,
    token_jti_sha256: tokenIdHash,
    expires_at: new Date(claims.exp * 1000).toISOString(),
  });
  const rows = await database.$queryRaw<Array<{ id: string }>>`
    INSERT INTO "AuditLog"
      ("id", "idempotencyKey", "actorType", "action", "entityType", "entityId", "requestId", "reason", "afterJson")
    VALUES
      (${auditId}, ${tokenIdHash}, 'SYSTEM', 'backup.oidc.claim', 'AppPreviewBackup', ${claims.run_id}, ${claims.run_id}, 'Single-use App Preview export authorization', ${auditMetadata})
    ON CONFLICT ("idempotencyKey") DO NOTHING
    RETURNING "id"
  `;
  return rows.length === 1;
}
