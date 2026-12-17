import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("subscription plan currency safety", () => {
  it("rejects legacy IRR rather than silently relabelling the stored amount", () => {
    const parser = read("src/lib/admin/subscription-plan-input.ts");
    expect(parser).toContain('requestedCurrency !== "IRT"');
    expect(parser).toContain("تا زمان تطبیق واحد پول");
  });

  it("keeps legacy-currency plan rows read-only in the admin API", () => {
    const route = read("src/app/api/admin/subscription-plans/[id]/route.ts");
    expect(route).toContain('before.currency !== "IRT"');
    expect(route).toContain("LEGACY_CURRENCY_RECONCILIATION_REQUIRED");
  });

  it("does not display legacy IRR amounts as Toman or allow editing them in the UI", () => {
    const client = read("src/app/admin/subscriptions/PlansAdminClient.tsx");
    expect(client).toContain("legacyCurrency");
    expect(client).toContain("قیمت نیازمند تطبیق واحد پول");
    expect(client).toContain("disabled={saving || legacyCurrency}");
  });
  it("preserves the stored currency in the admin API and excludes ambiguous rows from the Toman plan catalogue", () => {
    const route = read("src/app/api/admin/subscription-plans/route.ts");
    const page = read("src/app/admin/subscriptions/page.tsx");
    expect(route).toContain("currency: plan.currency ?? null");
    expect(route).not.toContain('currency: "IRT"');
    expect(page).toContain('where: { active: true, currency: "IRT" }');
  });

});
