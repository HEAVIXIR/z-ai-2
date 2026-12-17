import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const api = readFileSync(
  path.resolve(root, "src/app/api/admin/sell-in-7-days/route.ts"),
  "utf8",
);
const client = readFileSync(
  path.resolve(root, "src/app/admin/sell-in-7-days/SellIn7AdminClient.tsx"),
  "utf8",
);

describe("Sell in 7 Days admin access and technical-spec contract", () => {
  it("requires explicit read and update permissions and CSRF for mutations", () => {
    expect(api).toContain('requirePermission(user.id, "listing.read")');
    expect(api).toContain('requirePermission(user.id, "listing.update")');
    expect(api).toContain("if (!checkCsrf(req))");
  });

  it("returns private no-store technical specs for authorized admins", () => {
    expect(api).toContain("technicalAttributes");
    expect(api).toContain('Cache-Control": "private, no-store"');
    expect(client).toContain("مشخصات فنی دستگاه");
    expect(client).toContain("app.technicalAttributes.map");
  });
});
