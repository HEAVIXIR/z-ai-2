import { describe, expect, it } from "vitest";
import { claimGitHubOidcTokenOnce } from "@/lib/backup/app-preview-backup-replay-guard";
import type { GitHubOidcClaims } from "@/lib/backup/github-oidc";

const claims = {
  iss: "https://token.actions.githubusercontent.com",
  jti: "test-jti-1234567890abcdef",
  repository_id: "1384356443",
  workflow_ref: "HEAVIXIR/z-ai-2/.github/workflows/app-preview-backup.yml@refs/heads/integration/preview-readiness-workerd-2026-11-15",
  run_id: "50640000000",
  run_attempt: "1",
  sha: "a".repeat(40),
  exp: 1_800_000_300,
} as GitHubOidcClaims;

describe("App Preview OIDC replay guard", () => {
  it("allows exactly one concurrent claim per workflow run attempt", async () => {
    const claimed = new Set<string>();
    const database = {
      async $queryRaw(strings: TemplateStringsArray, ...values: unknown[]) {
        expect(strings.join(" ")).toContain("ON CONFLICT");
        expect(strings.join(" ")).toContain("RETURNING");
        const hash = String(values[1]);
        if (claimed.has(hash)) return [];
        claimed.add(hash);
        return [{ tokenIdHash: hash }];
      },
    };
    const results = await Promise.all(
      Array.from({ length: 20 }, () => claimGitHubOidcTokenOnce(database, claims)),
    );
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(claimed.size).toBe(1);
  });

  it("rejects a second OIDC token minted within the same run attempt", async () => {
    const claimed = new Set<string>();
    const database = {
      async $queryRaw(_strings: TemplateStringsArray, ...values: unknown[]) {
        const replayKey = String(values[1]);
        if (claimed.has(replayKey)) return [];
        claimed.add(replayKey);
        return [{ id: "claimed" }];
      },
    };
    const results = await Promise.all([
      claimGitHubOidcTokenOnce(database, claims),
      claimGitHubOidcTokenOnce(database, { ...claims, jti: "different-jti-for-same-run-attempt" }),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect(claimed.size).toBe(1);
  });

  it("stores only SHA-256 digests for the run key and token jti", async () => {
    let stored = "";
    let metadata = "";
    const database = {
      async $queryRaw(_strings: TemplateStringsArray, ...values: unknown[]) {
        stored = String(values[1]);
        metadata = String(values[4]);
        return [{ id: "claimed" }];
      },
    };
    await claimGitHubOidcTokenOnce(database, claims);
    expect(stored).toMatch(/^[a-f0-9]{64}$/);
    expect(stored).not.toContain(claims.jti);
    const parsed = JSON.parse(metadata);
    expect(parsed.replay_key_sha256).toBe(stored);
    expect(parsed.token_jti_sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(metadata).not.toContain(claims.jti);
  });
});
