import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..", "..");
const read = (file: string) => fs.readFileSync(path.join(ROOT, file), "utf8");

describe("SEO canonical routes and private-page indexing contract", () => {
  it("uses one canonical article route and redirects legacy knowledge URLs", () => {
    const legacy = read("src/app/knowledge/[slug]/page.tsx");
    const canonical = read("src/app/articles/[slug]/page.tsx");
    const sitemap = read("src/app/sitemap.ts");
    const serviceSitemap = read("src/lib/seo-service.ts");
    expect(legacy).toContain("permanentRedirect");
    expect(legacy).toContain("/articles/");
    expect(canonical).toContain("/articles/");
    expect(sitemap).toContain("/articles/");
    expect(serviceSitemap).toContain("/articles/");
    expect(sitemap).not.toContain("/knowledge/");
    expect(serviceSitemap).not.toContain("/knowledge/");
  });

  it("uses brand-scoped canonical model URLs instead of ambiguous global slugs", () => {
    const model = read("src/app/brands/[slug]/models/[modelSlug]/page.tsx");
    const legacy = read("src/app/models/[slug]/page.tsx");
    const brand = read("src/app/brands/[slug]/page.tsx");
    const sitemap = read("src/app/sitemap.ts");
    expect(model).toContain("brandId: brand.id");
    expect(model).toContain("canonical:");
    expect(legacy).toContain("findMany");
    expect(legacy).toContain("models.length === 1");
    expect(legacy).toContain("permanentRedirect");
    expect(brand).toContain("/brands/${encodeURIComponent(brand.slug)}/models/");
    expect(sitemap).toContain("/models/");
    expect(sitemap).toContain('getSEOOverridesByType("ProductModel"');
  });

  it("does not render inactive brands or categories as public SEO entities", () => {
    expect(read("src/app/brands/[slug]/page.tsx")).toContain("!brand || !isBrandSelectable(brand)");
    expect(read("src/app/categories/[slug]/page.tsx")).toContain("where: { slug, active: true }");
  });

  it("includes active companies and brand-scoped models with useful public content", () => {
    const sitemap = read("src/app/sitemap.ts");
    expect(sitemap).toContain('status: "ACTIVE", listings: { some: { status: "PUBLISHED", listingType: { in: [...SUPPLY_LISTING_TYPES] } } }');
    expect(sitemap).toContain("hasUsefulContent");
    expect(sitemap).toContain("brand: { active: true }");
    expect(sitemap).toContain("/companies/");
    expect(sitemap).toContain("/models/");
    expect(sitemap).toContain('getSEOOverridesByType("Company"');
  });

  it("noindexes user-specific, transaction, tracking, and utility pages", () => {
    const privatePages = [
      "src/app/compare/layout.tsx",
      "src/app/find-my-need/layout.tsx",
      "src/app/rfq/new/layout.tsx",
      "src/app/transport/request/page.tsx",
      "src/app/sell-in-7-days/track/page.tsx",
      "src/app/sell-in-7-days/register/page.tsx",
    ];
    for (const file of privatePages) {
      expect(read(file)).toContain("index: false");
    }
  });

  it("keeps sitemap listing and company URLs aligned with publicly renderable supply inventory", () => {
    const sitemap = read("src/app/sitemap.ts");
    const listingPage = read("src/app/listings/[slug]/page.tsx");
    const companyPage = read("src/app/companies/[slug]/page.tsx");
    const listingQuery = sitemap.slice(sitemap.indexOf("db.listing"), sitemap.indexOf("db.article"));
    const companyQuery = sitemap.slice(sitemap.indexOf("db.company"), sitemap.indexOf("db.productModel"));
    expect(sitemap).toContain('import { SUPPLY_LISTING_TYPES } from "@/lib/transaction-type-routing"');
    expect(listingQuery).toContain('listingType: { in: [...SUPPLY_LISTING_TYPES] }');
    expect(companyQuery).toContain('listingType: { in: [...SUPPLY_LISTING_TYPES] }');
    expect(listingPage).toContain("SUPPLY_LISTING_TYPES");
    expect(companyPage).toContain("SUPPLY_LISTING_TYPES");
  });

  it("keeps Preview entirely non-indexable while Production exposes only API disallow rules", () => {
    const robots = read("src/app/robots.ts");
    expect(robots).toContain("IS_PREVIEW_DEPLOYMENT");
    expect(robots).toContain('disallow: "/"');
    expect(robots).toContain('disallow: ["/api/"]');
    expect(robots).toContain("Preview intentionally omits the sitemap");
  });

  it("lets the SEO control plane override public article, company, and model metadata", () => {
    expect(read("src/app/articles/[slug]/page.tsx")).toContain('getSEO("Article", article.id)');
    expect(read("src/app/companies/[slug]/page.tsx")).toContain('getSEO("Company", company.id)');
    expect(read("src/app/brands/[slug]/models/[modelSlug]/page.tsx")).toContain('getSEO("ProductModel", model.id)');
  });

  it("validates and safely serializes administrator-authored article JSON-LD", () => {
    const seo = read("src/lib/seo.ts");
    const article = read("src/app/articles/[slug]/page.tsx");
    expect(seo).toContain("JSON.parse(value)");
    expect(seo).toContain('record["@context"] !== "https://schema.org"');
    expect(seo).toContain('replace(/</g, "\\\\u003c")');
    expect(article).toContain("parseStructuredDataOverride(seo?.structuredData, defaultJsonLd)");
    expect(article).toContain("serializeJsonLd(jsonLd)");
  });

  it("applies the SEO control plane to listing, brand, and category detail metadata", () => {
    expect(read("src/app/listings/[slug]/page.tsx")).toContain('getSEO("Listing", listing.id)');
    expect(read("src/app/brands/[slug]/page.tsx")).toContain('getSEO("Brand", brand.id)');
    expect(read("src/app/categories/[slug]/page.tsx")).toContain('getSEO("Category", category.id)');
    const listingPage = read("src/app/listings/[slug]/page.tsx");
    expect(listingPage).toContain("db.listing.findUnique(");
    expect(listingPage).toContain("where: { slug }");
    expect(listingPage).toContain('listing.status !== "PUBLISHED"');
    expect(listingPage).toContain("SUPPLY_LISTING_TYPES.includes(listing.listingType as");
  });

  it("preserves existing robots policy when an SEO update omits robots directives", () => {
    const service = read("src/lib/seo-service.ts");
    expect(service).toContain('if (input.robots !== undefined)');
    expect(service).toContain("patch.robotsIndex = robotsIndex");
    expect(service).not.toContain("patch.robotsIndex = parseRobots");
  });

  it("makes private account, admin, authentication, and RFQ pages noindex", () => {
    const privatePages = [
      "src/app/admin/layout.tsx",
      "src/app/dashboard/layout.tsx",
      "src/app/seller/layout.tsx",
      "src/app/login/layout.tsx",
      "src/app/register/layout.tsx",
      "src/app/requests/new/layout.tsx",
      "src/app/listings/new/layout.tsx",
      "src/app/rfq/[id]/layout.tsx",
    ];
    for (const file of privatePages) {
      expect(read(file)).toContain("index: false");
    }
    const robots = read("src/app/robots.ts");
    const service = read("src/lib/seo-service.ts");
    expect(robots).toContain('disallow: ["/api/"]');
    expect(robots).not.toContain('"/admin/"');
    expect(robots).not.toContain('"/dashboard/"');
    expect(service).toContain('"Disallow: /api/"');
    expect(service).not.toContain('"Disallow: /admin/"');
    expect(service).not.toContain('"Disallow: /dashboard/"');
  });

  it("does not emit a fresh lastmod for unchanged static sitemap URLs", () => {
    const service = read("src/lib/seo-service.ts");
    const block = service.slice(service.indexOf("// Static pages"), service.indexOf("// Fetch public entities"));
    expect(block).not.toContain("new Date().toISOString()");
    expect(read("src/app/sitemap.ts")).toContain("canonical /articles pages");
  });

  it("supports SEO metadata for companies and brand-scoped product models", () => {
    const seo = read("src/lib/seo.ts");
    const admin = read("src/lib/admin/resources/store-domain-resources.ts");
    expect(seo).toContain('"ProductModel"');
    expect(seo).toContain('"Company"');
    expect(seo).toContain('case "ProductModel"');
    expect(seo).toContain('case "Company"');
    expect(admin).toContain("value: 'ProductModel'");
    expect(admin).toContain("value: 'Company'");
    const adminClient = read("src/app/admin/seo/SEOAdminClient.tsx");
    expect(adminClient).toContain('"ProductModel"');
    expect(adminClient).toContain('"Company"');
  });
});
