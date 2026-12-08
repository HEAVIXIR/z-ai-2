import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const route = readFileSync(
  path.join(process.cwd(), "src/app/api/internal/diagnostics/listing-lookup/route.ts"),
  "utf8",
);
const workflow = readFileSync(
  path.join(process.cwd(), ".github/workflows/heavix-integration-preview.yml"),
  "utf8",
);

describe("Preview listing database binding diagnostic contract", () => {
  it("requires the one-run diagnostic token and never returns the database URL or hash", () => {
    expect(route).toContain('request.headers.get("x-heavix-b2-token")');
    expect(route).toContain('readWorkerBinding("DATABASE_URL")');
    expect(route).toContain("databaseUrlMatchesExpected");
    expect(route).not.toContain("return Response.json({ databaseUrl");
    expect(route).not.toContain("return Response.json({ databaseUrl,");
  });

  it("compares the Worker binding with the canonical Preview URL and checks the published listing", () => {
    expect(workflow).toContain("MAIN_PREVIEW_DATABASE_URL: ${{ secrets.MAIN_PREVIEW_DATABASE_URL }}");
    expect(workflow).toContain("x-heavix-expected-db-url-sha256");
    expect(workflow).toContain("databaseUrlMatchesExpected");
    expect(workflow).toContain("listingFound");
  });
});
