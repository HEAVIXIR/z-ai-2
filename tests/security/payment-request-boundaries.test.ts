import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (file: string) => fs.readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("payment mutation request boundaries", () => {
  it("bounds and strictly validates manual admin payment creation", () => {
    const source = read("src/app/api/admin/payments/route.ts");
    const post = source.slice(source.indexOf("export async function POST"));
    expect(post).toContain('startsWith("application/json")');
    expect(post).toContain("new TextEncoder().encode(rawBody).byteLength > 16 * 1024");
    expect(post).toContain("Unknown payment field");
    expect(post).toContain("userId must be a valid string");
    expect(post).toContain("markPaid must be a boolean");
    expect(post).toContain("trackingCode must be a string");
    expect(post).toContain("await db.$transaction(async (tx) =>");
    expect(post).toContain("tx.auditLog.create");
  });

  it("checks CSRF before reading a bounded, strict evidence-review payload", () => {
    const source = read("src/app/api/admin/payments/[id]/review/route.ts");
    const csrf = source.indexOf("if (!checkCsrf(req))");
    const contentType = source.indexOf('startsWith("application/json")');
    const reader = source.indexOf("const reader = req.body?.getReader()");
    expect(csrf).toBeGreaterThanOrEqual(0);
    expect(contentType).toBeGreaterThan(csrf);
    expect(reader).toBeGreaterThan(contentType);
    expect(source).toContain("MAX_REVIEW_BODY_BYTES = 8 * 1024");
    expect(source).toContain("totalBytes > MAX_REVIEW_BODY_BYTES");
    expect(source).toContain("new TextDecoder(");
    expect(source).toContain("JSON.parse");
    expect(source).toContain("Unknown field");
    expect(source).toContain('receiptSubmittedAt: payment.receiptSubmittedAt');
    expect(source).toContain("await tx.auditLog.create");
  });
});
