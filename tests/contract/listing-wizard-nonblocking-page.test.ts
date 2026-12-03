import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const source = readFileSync(
  join(process.cwd(), "src/app/listings/new/page.tsx"),
  "utf8",
);

describe("Listing wizard initial response contract", () => {
  it("does not await a database query before rendering Step 1", () => {
    expect(source).not.toContain('from "@/lib/db"');
    expect(source).not.toContain("await db.");
    expect(source).toContain("<NewListingWizard initialTransactionTypes={null} />");
  });
});
