import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

describe("catalog review artifacts remain non-executable", () => {
  it("keeps the compatibility claims explicitly unverified and non-executable", () => {
    const evidence = JSON.parse(read("prisma/catalog/compatibility-evidence.review.json"));
    expect(evidence.status).toBe("REVIEW_ONLY_NOT_A_SEED_INPUT");
    expect(evidence.claims.length).toBeGreaterThan(0);
    for (const claim of evidence.claims) {
      expect(claim.executable).toBe(false);
      expect(claim.disposition).toBe("UNVERIFIED_REVIEW_REQUIRED");
      expect(claim.evidenceReference).toBeNull();
      expect(claim.reviewer).toBeNull();
    }
  });

  it("keeps the model registry in a human-review-only state", () => {
    const registry = JSON.parse(read("prisma/catalog/model-registry.review.json"));
    expect(registry.status).toBe("REVIEW_ONLY_NOT_A_SEED_INPUT");
    expect(registry.policy.noAutomaticMerge).toBe(true);
    for (const entry of registry.entries) {
      expect(entry.reviewStatus).toBe("UNREVIEWED");
      expect(entry.canonicalDisposition).toBe("PENDING_HUMAN_REVIEW");
      expect(entry.oemEvidence).toBeNull();
    }
  });

  it("makes the listing/product audit read-only and Preview-identity gated", () => {
    const script = read("scripts/catalog-listing-product-audit.ts");
    expect(script).toContain("assertPreviewReadOnlyTarget(db)");
    expect(script).toContain("READ_ONLY_NO_LINKS_WRITTEN");
    expect(script).not.toMatch(/\.listing\.(create|update|upsert|delete)/);
    expect(script).not.toMatch(/\.product\.(create|update|upsert|delete)/);
  });
});
