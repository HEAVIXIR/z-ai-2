import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const registerPage = readFileSync(
  path.resolve(root, "src/app/sell-in-7-days/register/page.tsx"),
  "utf8",
);
const createApi = readFileSync(
  path.resolve(root, "src/app/api/sell-in-7-days/route.ts"),
  "utf8",
);

describe("Sell in 7 Days brand selector contract", () => {
  it("only offers brands accepted by the create API", () => {
    expect(registerPage).toMatch(/db\.brand\.findMany\(\{[\s\S]*?where:\s*\{\s*active:\s*true,\s*status:\s*"ACTIVE"\s*\}/);
    expect(createApi).toMatch(/where:\s*\{\s*id:\s*brandId,\s*active:\s*true,\s*status:\s*"ACTIVE"\s*\}/);
  });
});
