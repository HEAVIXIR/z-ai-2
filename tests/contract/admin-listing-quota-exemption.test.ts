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

  it("preserves the server-side exemption without exposing owner-only wording in the wizard", () => {
    expect(quotaRoute).toContain("isQuotaExempt,");
    expect(quotaRoute).toContain("Number.MAX_SAFE_INTEGER");
    expect(quotaRoute).toContain("unlimited: isQuotaExempt");
    expect(wizard).toContain("isQuotaExempt?: boolean");
    expect(wizard).toContain("سهمیه و نوع نمایش آگهی");
    expect(wizard).not.toContain("دسترسی مالک و مدیر");
    expect(wizard).not.toContain("حساب مالک برای ثبت آگهی پایه");
    expect(wizard).not.toContain("ثبت آگهی ویژه بدون محدودیت");
  });

  it("does not charge the owner for selecting the premium entitlement", () => {
    expect(wizard).toContain('setSelectedPlanCode("PREMIUM")');
    expect(wizard).toContain('if (!isDemandSubmission && selectedPlanCode !== "BASIC" && !listingQuota?.isQuotaExempt)');
    expect(wizard).toContain('listingQuota?.isQuotaExempt ? "ثبت نهایی آگهی بدون محدودیت"');
    expect(wizard).toContain('if (!isDemandSubmission && selectedPlanCode !== "BASIC" && !listingQuota?.isQuotaExempt)');
    expect(wizard).toContain('setSelectedPlanCode("BASIC")');
  });
});
