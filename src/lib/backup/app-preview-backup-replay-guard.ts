import type { GitHubOidcClaims } from "./github-oidc";

type ReplayDatabase = {
  $queryRaw<T = unknown>(query: TemplateStringsArray, ...values: unknown[]): Promise<T>;
};

function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (value) => value.toString(16).padStart(2, "0")).join("");
}

/** Atomically claims a signed OIDC token once using PostgreSQL's unique key. */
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
  const expiresAt = new Date(claims.exp * 1000);
  const rows = await database.$queryRaw<Array<{ tokenIdHash: string }>>`
    INSERT INTO "AppPreviewBackupReplayClaim"
      ("tokenIdHash", "repositoryId", "workflowRef", "workflowRunId", "workflowRunAttempt", "sourceSha", "expiresAt")
    VALUES
      (${tokenIdHash}, ${claims.repository_id}, ${claims.workflow_ref}, ${claims.run_id}, ${claims.run_attempt}, ${claims.sha}, ${expiresAt})
    ON CONFLICT ("tokenIdHash") DO NOTHING
    RETURNING "tokenIdHash"
  `;
  return rows.length === 1;
}
