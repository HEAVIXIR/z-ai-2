import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (file: string) => fs.readFileSync(path.resolve(process.cwd(), file), "utf8");

describe("account-level subscription purchase", () => {
  it("allows subscription checkout without coupling it to a listing", () => {
    const manual = read("src/app/api/payments/manual/create/route.ts");
    const online = read("src/app/api/payments/create/route.ts");
    const review = read("src/app/api/admin/payments/[id]/review/route.ts");
    expect(manual).toContain('(purpose === "FEATURED_LISTING" && !listingId)');
    expect(manual).toContain('listingId: listingId || null');
    expect(manual).toContain('prior.listingId !== (listingId || null)');
    expect(online).toContain('listingId: listingId || null');
    expect(review).toContain('if (payment.listingId)');
    expect(review).toContain('tx.premiumSubscription.upsert');
  });

  it("provides an independent account subscription page and dashboard entry", () => {
    const page = read("src/app/account/subscription/page.tsx");
    const nav = read("src/components/dashboard/DashboardNav.tsx");
    const wizard = read("src/app/listings/new/NewListingWizard.tsx");
    expect(page).toContain('fetch("/api/subscription-plans"');
    expect(page).toContain('fetch("/api/listings/quota"');
    expect(page).toContain('d.success === true');
    expect(page).toContain('fetch("/api/payments/options"');
    expect(page).toContain('body: JSON.stringify({ planCode: selectedPlan.code, billingPeriod })');
    expect(nav).toContain('href: "/account/subscription"');
    expect(wizard).toContain('href="/account/subscription"');
  });
});
