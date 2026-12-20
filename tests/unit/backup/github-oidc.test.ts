import { describe, expect, it } from "vitest";
import { verifyGitHubActionsOidcToken, type GitHubOidcPolicy } from "@/lib/backup/github-oidc";

const NOW = 1_800_000_000_000;
const policy: GitHubOidcPolicy = {
  audience: "heavix-app-preview-export",
  repository: "HEAVIXIR/z-ai-2",
  repositoryId: "1384356443",
  ownerId: "327597280",
  ref: "refs/heads/integration/preview-readiness-workerd-2026-11-15",
  workflowRef: "HEAVIXIR/z-ai-2/.github/workflows/app-preview-backup.yml@refs/heads/integration/preview-readiness-workerd-2026-11-15",
  workflowName: "HEAVIX App Preview encrypted backup",
  environment: "app-preview-backup",
  subject: "repo:HEAVIXIR/z-ai-2:environment:app-preview-backup",
};

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

async function signedToken(overrides: Record<string, unknown> = {}) {
  const pair = await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"],
  );
  const jwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  const header = base64Url(new TextEncoder().encode(JSON.stringify({ alg: "RS256", kid: "test-key" })));
  const claims = {
    iss: "https://token.actions.githubusercontent.com",
    aud: policy.audience,
    sub: policy.subject,
    exp: NOW / 1000 + 300,
    iat: NOW / 1000 - 5,
    nbf: NOW / 1000 - 5,
    repository: policy.repository,
    repository_id: policy.repositoryId,
    repository_owner: "HEAVIXIR",
    repository_owner_id: policy.ownerId,
    ref: policy.ref,
    sha: "a".repeat(40),
    workflow: policy.workflowName,
    workflow_ref: policy.workflowRef,
    event_name: "workflow_dispatch",
    environment: policy.environment,
    run_id: "50640000000",
    run_attempt: "1",
    jti: "test-jti-1234567890abcdef",
    ...overrides,
  };
  const payload = base64Url(new TextEncoder().encode(JSON.stringify(claims)));
  const signingInput = header + "." + payload;
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pair.privateKey, new TextEncoder().encode(signingInput));
  const token = signingInput + "." + base64Url(new Uint8Array(signature));
  const fetcher: typeof fetch = async () => new Response(JSON.stringify({ keys: [{ ...jwk, kid: "test-key", use: "sig", alg: "RS256" }] }), { status: 200 });
  return { token, fetcher };
}

describe("GitHub Actions OIDC export identity", () => {
  it("accepts a correctly signed, exact workflow/environment identity", async () => {
    const { token, fetcher } = await signedToken();
    const claims = await verifyGitHubActionsOidcToken(token, policy, fetcher, NOW);
    expect(claims.repository).toBe(policy.repository);
    expect(claims.sha).toBe("a".repeat(40));
  });

  it("rejects a token from another repository even when correctly signed", async () => {
    const { token, fetcher } = await signedToken({ repository: "attacker/other" });
    await expect(verifyGitHubActionsOidcToken(token, policy, fetcher, NOW)).rejects.toThrow("repository mismatch");
  });

  it("rejects rerun attempts after the first workflow attempt", async () => {
    const { token, fetcher } = await signedToken({ run_attempt: "2" });
    await expect(verifyGitHubActionsOidcToken(token, policy, fetcher, NOW)).rejects.toThrow("workflow reruns are not allowed");
  });

  it("rejects a token without a valid unique token ID", async () => {
    const { token, fetcher } = await signedToken({ jti: "short" });
    await expect(verifyGitHubActionsOidcToken(token, policy, fetcher, NOW)).rejects.toThrow("invalid token ID");
  });

  it("rejects expired tokens", async () => {
    const { token, fetcher } = await signedToken({ exp: NOW / 1000 - 1 });
    await expect(verifyGitHubActionsOidcToken(token, policy, fetcher, NOW)).rejects.toThrow("token expired");
  });

  it("rejects an invalid signature", async () => {
    const { token, fetcher } = await signedToken();
    const [header, , signature] = token.split(".");
    const changedPayload = base64Url(new TextEncoder().encode(JSON.stringify({ iss: "https://attacker.invalid" })));
    const tampered = header + "." + changedPayload + "." + signature;
    await expect(verifyGitHubActionsOidcToken(tampered, policy, fetcher, NOW)).rejects.toThrow("invalid JWT signature");
  });
});
