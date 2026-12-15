import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("verified owner/admin listing entitlement", () => {
  const createRoute = readFileSync("src/app/api/listings/route.ts", "utf8");
  const quotaRoute = readFileSync("src/app/api/listings/quota/route.ts", "utf8");
  const wizard = readFileSync("src/app/listings/new/NewListingWizard.tsx", "utf8");

  it("derives the exemption from the server-side RBAC ADMIN role", () => {
    expect(createRoute).toContain('import { isAdmin } from "@/lib/authorization";');
    expect(createRoute).toContain("const isListingQuotaExempt = await isAdmin(user.id)");
    expect(quotaRoute).toContain("const isQuotaExempt = await isAdmin(user.id)");
    expect(createRoute).not.toContain("body.isAdmin");
    expect(createRoute).not.toContain("body.isOwner");
  });

  it("bypasses every commercial listing count and monthly quota check", () => {
    expect(createRoute).toContain("if (!isListingQuotaExempt && imagePolicy.maxListings > 0");
    expect(createRoute).toContain("if (!isListingQuotaExempt && selectedQuotaCount >= selectedQuotaLimit)");
    expect(createRoute).toContain("if (!isListingQuotaExempt && imagePolicy.maxListings > 0)");
    expect(createRoute).toContain("if (!isListingQuotaExempt && currentQuotaCount >= selectedQuotaLimit)");
    expect(createRoute).toContain("if (!isListingQuotaExempt)");
  });

  it("preserves authentication, CSRF, image validation and transactional persistence", () => {
    expect(createRoute).toContain("const user = await getCurrentUser()");
    expect(createRoute).toContain("if (!checkCsrf(req))");
    expect(createRoute).toContain("rawImages.length > imagePolicy.maxImages");
    expect(createRoute).toContain("asset.size > imagePolicy.maxImageBytes");
    expect(createRoute).toContain("Prisma.TransactionIsolationLevel.Serializable");
    expect(createRoute).toContain("tx.listingQuotaUsage.create");
  });

  it("keeps account quota details out of the public listing wizard", () => {
    expect(quotaRoute).toContain("isQuotaExempt,");
    expect(quotaRoute).toContain("Number.MAX_SAFE_INTEGER");
    expect(quotaRoute).toContain("unlimited: isQuotaExempt");
    expect(wizard).not.toContain("/api/listings/quota");
    expect(wizard).not.toContain("isQuotaExempt");
    expect(wizard).not.toContain("دسترسی مالک و مدیر");
    expect(wizard).not.toContain("حساب مالک برای ثبت آگهی پایه");
    expect(wizard).not.toContain("ثبت آگهی ویژه بدون محدودیت");
    expect(wizard).not.toContain("سهمیه ماهانه");
  });

  it("offers a one-time per-listing promotion instead of account subscription tiers", () => {
    expect(wizard).toContain("آگهی پایه");
    expect(wizard).toContain("ویژه‌سازی همین آگهی");
    expect(wizard).toContain("100,000");
    expect(wizard).toContain("پرداخت یک‌باره فقط برای همین آگهی");
    expect(wizard).toContain('"/api/payments/manual/featured/create"');
    expect(wizard).toContain('"/api/payments/featured/create"');
    expect(wizard).not.toContain("/api/subscription-plans");
    expect(wizard).not.toContain("اشتراک پریمیوم");
  });
});
