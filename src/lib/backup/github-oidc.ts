export interface GitHubOidcPolicy {
  audience: string;
  repository: string;
  repositoryId: string;
  ownerId: string;
  ref: string;
  workflowRef: string;
  workflowName: string;
  environment: string;
  // Accept only the two exact GitHub-issued repository subject formats:
  // legacy name-based and immutable owner/repository-ID-based.
  subject: string | readonly string[];
}

export interface GitHubOidcClaims {
  iss: string;
  aud: string | string[];
  sub: string;
  exp: number;
  iat: number;
  nbf?: number;
  repository: string;
  repository_id: string;
  repository_owner: string;
  repository_owner_id: string;
  ref: string;
  sha: string;
  workflow: string;
  workflow_ref: string;
  job_workflow_ref?: string;
  event_name: string;
  environment: string;
  run_id: string;
  run_attempt: string;
  jti: string;
}

function decodeBase64Url(value: string): ArrayBuffer {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes.buffer;
}

function parsePart<T>(value: string): T {
  return JSON.parse(new TextDecoder().decode(decodeBase64Url(value))) as T;
}

function hasAudience(value: string | string[], expected: string): boolean {
  return Array.isArray(value) ? value.includes(expected) : value === expected;
}

function hasSubject(value: string, expected: string | readonly string[]): boolean {
  return Array.isArray(expected) ? expected.includes(value) : value === expected;
}

function requireClaim(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error("GitHub OIDC rejected: " + message);
}

export async function verifyGitHubActionsOidcToken(
  token: string,
  policy: GitHubOidcPolicy,
  fetcher: typeof fetch = fetch,
  nowMs = Date.now(),
): Promise<GitHubOidcClaims> {
  const parts = token.split(".");
  requireClaim(parts.length === 3 && parts.every(Boolean), "malformed JWT");

  const header = parsePart<{ alg?: string; kid?: string }>(parts[0]);
  const claims = parsePart<GitHubOidcClaims>(parts[1]);
  requireClaim(header.alg === "RS256" && typeof header.kid === "string", "unsupported JWT signature");

  const response = await fetcher("https://token.actions.githubusercontent.com/.well-known/jwks", {
    method: "GET",
    headers: { accept: "application/json" },
    cache: "no-store",
  });
  requireClaim(response.ok, "GitHub signing keys unavailable");
  const jwks = await response.json() as { keys?: JsonWebKey[] };
  const jwk = jwks.keys?.find((key) => (key as JsonWebKey & { kid?: string }).kid === header.kid);
  requireClaim(Boolean(jwk) && jwk?.kty === "RSA", "unknown signing key");

  const key = await crypto.subtle.importKey(
    "jwk",
    jwk!,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const validSignature = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    decodeBase64Url(parts[2]),
    new TextEncoder().encode(parts[0] + "." + parts[1]),
  );
  requireClaim(validSignature, "invalid JWT signature");

  const now = Math.floor(nowMs / 1000);
  requireClaim(claims.iss === "https://token.actions.githubusercontent.com", "issuer mismatch");
  requireClaim(hasAudience(claims.aud, policy.audience), "audience mismatch");
  requireClaim(hasSubject(claims.sub, policy.subject), "subject mismatch");
  requireClaim(Number.isInteger(claims.exp) && claims.exp > now, "token expired");
  requireClaim(Number.isInteger(claims.iat) && claims.iat <= now + 60 && now - claims.iat <= 15 * 60, "token issued outside allowed window");
  requireClaim(claims.nbf === undefined || claims.nbf <= now + 60, "token not yet valid");
  requireClaim(claims.exp - claims.iat <= 15 * 60, "token lifetime too long");

  requireClaim(claims.repository === policy.repository, "repository mismatch");
  requireClaim(claims.repository_id === policy.repositoryId, "repository ID mismatch");
  requireClaim(claims.repository_owner === "HEAVIXIR" && claims.repository_owner_id === policy.ownerId, "repository owner mismatch");
  requireClaim(claims.ref === policy.ref, "ref mismatch");
  requireClaim(claims.workflow_ref === policy.workflowRef, "workflow ref mismatch");
  requireClaim(claims.workflow === policy.workflowName, "workflow name mismatch");
  requireClaim(claims.environment === policy.environment, "environment mismatch");
  requireClaim(claims.event_name === "workflow_dispatch", "event is not workflow_dispatch");
  requireClaim(/^[a-f0-9]{40}$/i.test(claims.sha), "invalid source SHA");
  requireClaim(/^\d+$/.test(claims.run_id) && /^\d+$/.test(claims.run_attempt), "invalid workflow run identity");
  requireClaim(claims.run_attempt === "1", "workflow reruns are not allowed");
  requireClaim(typeof claims.jti === "string" && /^[A-Za-z0-9._:-]{16,256}$/.test(claims.jti), "invalid token ID");

  return claims;
}
