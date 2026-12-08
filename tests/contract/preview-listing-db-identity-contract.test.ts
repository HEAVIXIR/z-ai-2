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
const listingPage = readFileSync(
  path.join(process.cwd(), "src/app/listings/[slug]/page.tsx"),
  "utf8",
);

describe("Preview listing database identity diagnostic contract", () => {
  it("requires the one-run diagnostic token and does not expose a connection string", () => {
    expect(route).toContain('request.headers.get("x-heavix-b2-token")');
    expect(route).toContain("system_identifier::text");
    expect(route).toContain("systemIdentifier");
    expect(route).not.toContain("DATABASE_URL");
    expect(route).not.toContain("connectionString");
  });

  it("normalizes the slug for both metadata and the rendered page", () => {
    expect(listingPage.match(/normalizeListingSlug\\(\\(await params\\)\\.slug\\)/g)).toHaveLength(2);
  });

  it("compares the Worker cluster to the canonical Preview system identifier and checks the published listing", () => {
    expect(workflow).toContain("HEAVIX_EXPECTED_SYSTEM_IDENTIFIER: ${{ secrets.HEAVIX_EXPECTED_SYSTEM_IDENTIFIER }}");
    expect(workflow).toContain("systemIdentifierMatchesExpected");
    expect(workflow).toContain("listingFound");
    expect(workflow).toContain("status !== \"PUBLISHED\"");
    expect(workflow).toContain('listingType !== "SALE"');
  });
});
