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
    expect(createRoute).toContain("if (!isListingQuotaExempt && ordinaryQuotaCount >= imagePolicy.monthlyOrdinaryListings)");
    expect(createRoute).toContain("if (!isListingQuotaExempt && imagePolicy.maxListings > 0)");
    expect(createRoute).toContain("if (!isListingQuotaExempt && currentOrdinaryCount >= imagePolicy.monthlyOrdinaryListings)");
    expect(createRoute).toContain("if (currentFeaturedCount >= imagePolicy.monthlyFeaturedListings)");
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

  it("returns an explicit unlimited quota snapshot to the owner wizard", () => {
    expect(quotaRoute).toContain("isQuotaExempt,");
    expect(quotaRoute).toContain("Number.MAX_SAFE_INTEGER");
    expect(quotaRoute).toContain("unlimited: isQuotaExempt");
    expect(wizard).toContain("isQuotaExempt?: boolean");
    expect(wizard).toContain("بدون محدودیت");
    expect(wizard).toContain("ثبت این آگهی به‌صورت ویژه");
  });

  it("does not turn an admin quota exemption into a paid plan checkout", () => {
    expect(wizard).not.toContain("setSelectedPlanCode");
    expect(wizard).not.toContain("checkoutPlanCode");
    expect(wizard).toContain("این معافیت به معنی خرید یا فعال‌سازی اشتراک پولی نیست");
    expect(createRoute).toContain("SUBSCRIPTION_CHECKOUT_SEPARATE");
    expect(createRoute).toContain("resolveFeaturedListingDecision");
  });
});
