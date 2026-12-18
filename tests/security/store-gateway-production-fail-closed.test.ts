import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("Store payment gateway production fail-closed contract", () => {
  const source = fs.readFileSync(
    path.resolve(process.cwd(), "src/lib/store-zarinpal.ts"),
    "utf8",
  );

  it("uses owner-managed credentials and does not fall back to mock in production", () => {
    expect(source).toContain("merchantConfiguration()");
    expect(source).toContain("decryptPaymentSecret");
    expect(source).toContain('process.env.NODE_ENV !== "production"');
    expect(source).toContain('process.env.HEAVIX_ENV !== "production"');
    expect(source).toContain("Preview, CI, local development, staging");
    expect(source).toContain("if (!enabled && !sandbox) throw new Error");
  });

  it("fails verification closed when production gateway configuration is absent", () => {
    expect(source).toContain("if (!enabled && !sandbox) return { refId: null, success: false };");
  });

  it("uses cryptographically secure mock authorities outside production", () => {
    expect(source).toContain('import { randomBytes } from "node:crypto"');
    expect(source).toContain('randomBytes(16).toString("hex")');
    expect(source).not.toContain("Math.random()");
  });
});
