import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
const read = (path: string) => readFileSync(path, "utf8");
describe("verified identity and customer dashboard entitlements", () => {
  const listingCreate = read("src/app/api/listings/route.ts");
  const wantedCreate = read("src/app/api/wanted/route.ts");
  const dashboard = read("src/app/dashboard/page.tsx");
  const cleanup = read("src/lib/auth-cleanup.ts");
  const adminCleanup = read("src/app/api/admin/cleanup-unverified/route.ts");
  it("requires verified email or mobile and registered mobile for supply listings, including ADMIN", () => {
    expect(listingCreate).toContain("if ((!user.emailVerified && !user.mobileVerified) || !user.mobile?.trim())");
    expect(listingCreate).toContain('code: "ACCOUNT_VERIFICATION_REQUIRED"');
    expect(listingCreate).toContain('if (user.status !== "ACTIVE")');
    expect(listingCreate).toContain("commercial quotas; it never bypasses identity requirements.");
  });
  it("requires the same verified identity for wanted-request creation", () => {
    expect(wantedCreate).toContain("const actor = await db.user.findUnique");
    expect(wantedCreate).toContain("if ((!actor.emailVerified && !actor.mobileVerified) || !actor.mobile?.trim())");
    expect(wantedCreate).toContain('code: "ACCOUNT_VERIFICATION_REQUIRED"');
    expect(wantedCreate).toContain('if (actor.status !== "ACTIVE")');
  });
  it("excludes mobile-verified accounts from expired-email cleanup", () => {
    expect(cleanup).toContain("mobileVerified: false");
    expect(adminCleanup).toContain("mobileVerified: false");
    expect(dashboard).toContain("user.mobileVerified ? null : daysRemaining");
  });
  it("shows actual subscription term and remaining monthly quotas in the user dashboard", () => {
    expect(dashboard).toContain("db.premiumSubscription.findUnique");
    expect(dashboard).toContain("db.listingQuotaUsage.count");
    expect(dashboard).toContain("subscriptionDaysRemaining");
    expect(dashboard).toContain("آگهی عادی باقی‌مانده");
    expect(dashboard).toContain("آگهی ویژه باقی‌مانده");
    expect(dashboard).toContain("مشاهده و مدیریت اشتراک");
    expect(dashboard).toContain('quotaExempt ? "مالک / مدیر"');
  });
  it("does not fabricate wallet balances before a durable wallet ledger exists", () => {
    expect(dashboard).toContain("موجودی کیف پول هنوز در سامانه مالی ثبت نمی‌شود");
    expect(dashboard).toContain("در حال راه‌اندازی");
    expect(dashboard).not.toContain("walletBalance");
  });
});
