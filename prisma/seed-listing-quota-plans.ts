import { db } from "../src/lib/db";

const EXPECTED_SYSTEM_IDENTIFIER = "7701427422680793119";
const features = (...items: string[]) => JSON.stringify(items);

const plans = [
  { code: "BASIC", nameFa: "پایه", description: "طرح رایگان برای شروع فعالیت", priceMonthly: 0n, priceYearly: 0n, currency: "IRT", monthlyOrdinaryListings: 2, featuredCredits: 0, maxListings: 4, maxImages: 4, analyticsAccess: false, aiAssistantAccess: false, priorityLeads: false, companyPage: false, verifiedBadge: false, supportLevel: "BASIC", featuresJson: features("۲ آگهی عادی در ماه", "۴ تصویر برای هر آگهی"), active: true, popular: false, sortOrder: 0 },
  { code: "PRO", nameFa: "حرفه‌ای", description: "برای فروشندگان فعال", priceMonthly: 500_000n, priceYearly: null, currency: "IRT", monthlyOrdinaryListings: 2, featuredCredits: 4, maxListings: 10, maxImages: 8, analyticsAccess: true, aiAssistantAccess: false, priorityLeads: false, companyPage: false, verifiedBadge: false, supportLevel: "PRIORITY", featuresJson: features("۲ آگهی عادی در ماه", "۴ آگهی ویژه در ماه", "۱۰ آگهی فعال", "۸ تصویر برای هر آگهی", "دسترسی به آمار"), active: true, popular: true, sortOrder: 1 },
  { code: "PREMIUM", nameFa: "ویژه", description: "امکانات کامل برای کسب‌وکارهای حرفه‌ای", priceMonthly: 1_000_000n, priceYearly: null, currency: "IRT", monthlyOrdinaryListings: 4, featuredCredits: 8, maxListings: 20, maxImages: 8, analyticsAccess: true, aiAssistantAccess: true, priorityLeads: true, companyPage: true, verifiedBadge: false, supportLevel: "VIP", featuresJson: features("۴ آگهی عادی در ماه", "۸ آگهی ویژه در ماه", "۲۰ آگهی فعال", "۸ تصویر برای هر آگهی", "دسترسی به آمار", "دستیار هوشمند", "سرنخ‌های اولویت‌دار", "صفحه اختصاصی شرکت"), active: true, popular: false, sortOrder: 2 },
] as const;

async function assertPreviewTarget() {
  if (process.env.HEAVIX_ENV !== "preview" || process.env.HEAVIX_SEED_TARGET !== "app-preview" || !process.env.DATABASE_URL) {
    throw new Error("Blocked: run only against HEAVIX app-preview with HEAVIX_ENV=preview.");
  }
  const expectedOid = process.env.HEAVIX_APP_PREVIEW_DATABASE_OID?.trim();
  if (!expectedOid || !/^[1-9]\d{0,9}$/.test(expectedOid)) throw new Error("Missing approved app-preview database OID.");
  const identity = await db.$queryRaw<Array<{ database_oid: string; system_identifier: string }>>`
    SELECT
      (SELECT oid FROM pg_database WHERE datname=current_database())::text AS database_oid,
      (SELECT system_identifier::text FROM pg_control_system()) AS system_identifier
  `;
  if (identity[0]?.database_oid !== expectedOid || identity[0]?.system_identifier !== EXPECTED_SYSTEM_IDENTIFIER) {
    throw new Error("Blocked: database identity does not match the approved HEAVIX app-preview target.");
  }
  const schema = await db.$queryRaw<Array<{ quota_table: boolean; plan_column: boolean }>>`
    SELECT
      to_regclass('"ListingQuotaUsage"') IS NOT NULL AS quota_table,
      EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='SubscriptionPlan' AND column_name='monthlyOrdinaryListings') AS plan_column
  `;
  if (!schema[0]?.quota_table || !schema[0]?.plan_column) throw new Error("Apply the listing-quota migration before running this seed.");
}

async function main() {
  await assertPreviewTarget();
  await db.$transaction(async (tx) => {
    for (const plan of plans) {
      await tx.subscriptionPlan.upsert({
        where: { code: plan.code },
        create: { ...plan },
        update: {
          priceMonthly: plan.priceMonthly,
          priceYearly: plan.priceYearly,
          currency: plan.currency,
          monthlyOrdinaryListings: plan.monthlyOrdinaryListings,
          featuredCredits: plan.featuredCredits,
        },
      });
    }
  });
  const result = await db.subscriptionPlan.findMany({
    where: { code: { in: ["BASIC", "PRO", "PREMIUM"] } },
    orderBy: { sortOrder: "asc" },
    select: { code: true, priceMonthly: true, priceYearly: true, currency: true, monthlyOrdinaryListings: true, featuredCredits: true, active: true },
  });
  console.log("HEAVIX app-preview plan catalog:", result.map(p => ({ ...p, priceMonthly: p.priceMonthly.toString(), priceYearly: p.priceYearly?.toString() ?? null })));
}

main()
  .catch(error => { console.error("HEAVIX app-preview plan seed failed:", error instanceof Error ? error.message : "Unknown error"); process.exitCode = 1; })
  .finally(async () => { await db.$disconnect(); });
