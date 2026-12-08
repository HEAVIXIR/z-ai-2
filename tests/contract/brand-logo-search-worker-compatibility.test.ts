import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const route = readFileSync(
  path.join(process.cwd(), "src/app/api/admin/brands/[id]/search-logo/route.ts"),
  "utf8",
);

describe("brand logo search Worker compatibility contract", () => {
  it("uses the lightweight Workers-native web search adapter instead of the Node SDK", () => {
    expect(route).toContain('import { searchZaiLogoCandidates } from "@/lib/zai-logo-search";');
    expect(route).toContain("await searchZaiLogoCandidates({");
    expect(route).not.toContain("getZAISDK");
    expect(route).not.toContain("zai.images.search.create");
  });
});
