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
  it("allows exactly one concurrent claim for a token identity", async () => {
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

  it("stores only a SHA-256 token identity digest", async () => {
    let stored = "";
    const database = {
      async $queryRaw(_strings: TemplateStringsArray, ...values: unknown[]) {
        stored = String(values[1]);
        return [{ tokenIdHash: stored }];
      },
    };
    await claimGitHubOidcTokenOnce(database, claims);
    expect(stored).toMatch(/^[a-f0-9]{64}$/);
    expect(stored).not.toContain(claims.jti);
  });
});
