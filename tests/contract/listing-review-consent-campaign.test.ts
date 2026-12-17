import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");
const wizard = read("src/app/listings/new/NewListingWizard.tsx");
const api = read("src/app/api/listings/route.ts");
const wantedApi = read("src/app/api/wanted/route.ts");
const wantedService = read("src/lib/wanted-service.ts");
const wantedE2E = read("scripts/e2e/wanted-media-browser-acceptance.ts");
const saleE2E = read("scripts/e2e/sale-listing-browser-acceptance.ts");
const schema = read("prisma/schema.prisma");
const previewSchema = read("prisma/preview-schema.prisma");
const migration = read("prisma/migrations/20261215150000_listing_campaign_and_terms_consent/migration.sql");
const terms = read("src/app/terms/page.tsx");

describe("listing review campaign and legal consent", () => {
  it("keeps campaign participation optional and unchecked by default", () => {
    expect(wizard).toContain('const [sellIn7DaysOptIn, setSellIn7DaysOptIn] = useState(false);');
    expect(wizard).toContain('{transactionType === "SALE" && (');
    expect(wizard).toContain('id="sell-in-7-days-opt-in"');
    expect(wizard).toContain("checked={sellIn7DaysOptIn}");
    expect(wizard).toContain("setSellIn7DaysOptIn(event.target.checked)");
    expect(wizard).toContain('href="/sell-in-7-days"');
    expect(wizard).toContain("تضمین قطعی فروش نیست");
    expect(wizard).toContain("sellIn7DaysOptIn: transactionType === \"SALE\" && sellIn7DaysOptIn");
  });

  it("requires terms acceptance before proceeding and submits the choice", () => {
    expect(wizard).toContain('const [termsAccepted, setTermsAccepted] = useState(false);');
    expect(wizard).toContain('id="listing-terms-accepted"');
    expect(wizard).toContain("required");
    expect(wizard).toContain("if (step === 7) return termsAccepted;");
    expect(wizard).toContain("termsAccepted,");
    expect(wizard).toContain('href="/terms#terms"');
    expect(wizard).toContain('href="/terms#privacy"');
  });

  it("fails closed at the API and stores campaign and versioned consent with the listing", () => {
    expect(api).toContain("if (body.termsAccepted !== true)");
    expect(api).toContain('sellIn7DaysOptIn: transactionType.key === "SALE" && body.sellIn7DaysOptIn === true');
    expect(api).toContain("termsAcceptedAt: new Date()");
    expect(api).toContain("termsVersion: LISTING_TERMS_VERSION");
    expect(api).toContain("termsAcceptedAt: created.termsAcceptedAt?.toISOString() ?? null");
    expect(api).toContain("sellIn7DaysOptIn: listing.sellIn7DaysOptIn");
    expect(wantedApi).toContain("if (body.termsAccepted !== true)");
    expect(wantedApi).toContain("termsAcceptedAt: new Date()");
    expect(wantedService).toContain("termsAcceptedAt: termsAcceptedAt ?? null");
    expect(wantedService).toContain("termsVersion: termsVersion ?? null");
    expect(wantedE2E).toContain("termsAccepted: true");
    expect(wantedE2E).toContain("persisted.termsAcceptedAt");
    expect(saleE2E).toContain('"#listing-terms-accepted"');
    expect(saleE2E).toContain('"#sell-in-7-days-opt-in"');
    expect(saleE2E).toContain("termsCheckbox");
    expect(saleE2E).toContain("Step 8 did not render");
    expect(saleE2E).toContain("actual Step 8 submission showed an error");
    const adminApi = read("src/app/api/admin/listings/route.ts");
    const adminPage = read("src/app/admin/listings/page.tsx");
    const adminClient = read("src/app/admin/listings/AdminListingsClient.tsx");
    expect(adminApi).toContain("sellIn7DaysOptIn: true");
    expect(adminPage).toContain("sellIn7DaysOptIn: true");
    expect(adminClient).toContain("درخواست کمپین ۷ روز");
  });

  it("keeps both Prisma schemas and the additive migration aligned", () => {
    for (const source of [schema, previewSchema]) {
      expect(source).toContain("sellIn7DaysOptIn Boolean  @default(false)");
      expect(source).toContain("termsAcceptedAt  DateTime?");
      expect(source).toContain("termsVersion     String?");
      expect(source).toContain("@@index([sellIn7DaysOptIn])");
    }
    expect(migration).toContain('ADD COLUMN IF NOT EXISTS "sellIn7DaysOptIn" BOOLEAN NOT NULL DEFAULT false');
    expect(migration).toContain('ADD COLUMN IF NOT EXISTS "termsAcceptedAt" TIMESTAMP(3)');
    expect(migration).toContain('ADD COLUMN IF NOT EXISTS "termsVersion" TEXT');
    expect(migration).toContain('ALTER TABLE "BuyRequest"');
    for (const source of [schema, previewSchema]) {
      const start = source.indexOf("model BuyRequest {");
      const end = source.indexOf("\n}", start);
      const buyRequestModel = source.slice(start, end);
      expect(buyRequestModel).toContain("termsAcceptedAt DateTime?");
      expect(buyRequestModel).toContain("termsVersion String?");
    }
  });

  it("publishes the linked Persian marketplace terms and privacy policy", () => {
    expect(terms).toContain('id="terms"');
    expect(terms).toContain('id="privacy"');
    expect(terms).toContain("مسئولیت آگهی‌دهنده");
    expect(terms).toContain("درخواست ورود به کمپین فروش در ۷ روز اختیاری");
    expect(terms).toContain("سیاست حریم خصوصی");
  });
});
