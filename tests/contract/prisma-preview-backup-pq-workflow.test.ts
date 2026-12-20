import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const workflowPath = path.join(process.cwd(), ".github/workflows/prisma-preview-backup-to-b2.yml");
const workflow = readFileSync(workflowPath, "utf8");

describe("paired Preview backup Post-Quantum encryption contract", () => {
  it("pins and checksum-verifies the official Age v1.4.0 release", () => {
    expect(workflow).toContain('AGE_VERSION="1.4.0"');
    expect(workflow).toContain("63d2f666efd5456eff86c956449ecb322f2b6eb6c5a5af4714ebb318650867cd");
    expect(workflow).toContain('test "$(age --version)" = "v${AGE_VERSION}"');
    expect(workflow).toContain('test "$(age-keygen --version)" = "v${AGE_VERSION}"');
    expect(workflow).not.toContain("apt-get install --yes age awscli");
  });

  it("runs a real disposable PQ encrypt/decrypt self-test before using protected secrets", () => {
    expect(workflow).toContain('[[ "$TEST_RECIPIENT" == age1pq1* ]]');
    expect(workflow).toContain('age -d -i "$TEST_IDENTITY"');
    expect(workflow).toContain('cmp "$TEST_PLAINTEXT" "$TEST_DECRYPTED"');
  });

  it("rejects legacy recipient and identity keys instead of silently falling back", () => {
    expect(workflow).toContain('[[ "$AGE_RECIPIENT" == age1pq1* ]]');
    expect(workflow).toContain('grep -Eq \'^AGE-SECRET-KEY-PQ-1\' "$identity_file"');
    expect(workflow).toContain('pass "AGE_RECIPIENT_POST_QUANTUM"');
    expect(workflow).toContain('pass "AGE_IDENTITY_POST_QUANTUM"');
  });
});
