import { describe, expect, it } from "vitest";
import fs from "node:fs";

describe("admin listing edit route error boundary", () => {
  it("captures a safe diagnostic reference and provides retry/navigation", () => {
    const source = fs.readFileSync("src/app/admin/listings/[id]/edit/error.tsx", "utf8");
    expect(source).toContain("[admin-listing-edit-boundary]");
    expect(source).toContain("error.digest");
    expect(source).toContain("reset()");
    expect(source).toContain('href="/admin/listings"');
    expect(source).not.toContain("{error.message}");
  });
});
