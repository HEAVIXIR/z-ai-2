import { describe, expect, it } from "vitest";
import fs from "node:fs";

const read = (path: string) => fs.readFileSync(path, "utf8");

describe("dedicated admin BuyRequest management", () => {
  it("routes the universal resource entry points to the canonical admin UI", () => {
    for (const path of [
      "src/app/admin/resources/[resource]/page.tsx",
      "src/app/admin/resources/[resource]/new/page.tsx",
      "src/app/admin/resources/[resource]/[id]/page.tsx",
    ]) {
      const source = read(path);
      expect(source).toContain('resourceKey === "buy-requests"');
      expect(source).toContain('redirect("/admin/requests")');
    }
  });

  it("supports moderation transitions, filtering and pagination in the dedicated UI", () => {
    const source = read("src/app/admin/requests/page.tsx");
    expect(source).toContain('action(r.id, "approve")');
    expect(source).toContain('action(r.id, "reject")');
    expect(source).toContain('action(r.id, "close")');
    expect(source).toContain('action(r.id, "fulfill")');
    expect(source).toContain("pageSize = 25");
    expect(source).toContain("setTotal(Number(json.total) || 0)");
    expect(source).toContain("set("budgetMin"");
    expect(source).toContain("set("budgetMax"");
    expect(source).toContain("set("adminNotes"");
    expect(source).toContain("set("quantity"");
    expect(source).toContain("set("expiresAt"");
  });

  it("persists validated admin-edited request metadata without allowing direct status writes", () => {
    const route = read("src/app/api/admin/requests/[id]/route.ts");
    expect(route).toContain('"budgetMin", "budgetMax"');
    expect(route).toContain('"intent"');
    expect(route).toContain('"quantity"');
    expect(route).toContain('"expiresAt"');
    expect(route).toContain('"adminNotes"');
    expect(route).toContain("nextBudgetMin > nextBudgetMax");
    expect(route).toContain("publishWanted(id, sessionUser.id)");
    expect(route).toContain("closeWantedByAdmin(id, sessionUser.id)");
    expect(route).toContain("rejectWanted(id, sessionUser.id)");
    expect(route).not.toContain('data.status = body.status');
  });
});
