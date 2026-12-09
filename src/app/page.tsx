import { getHomepageListingBundle, type HomeListingRow } from "@/lib/homepage-listing-bundle";
import { toFa } from "@/lib/format";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Hero, { type HeroStat, type HeroCardListing } from "@/components/home/Hero";
import HeroSearch from "@/components/home/HeroSearch";
import CinematicIndustrialHero, { parseCinematicHeroConfig } from "@/components/home/CinematicIndustrialHero";
import type { CategoryWithCount } from "@/components/home/CategoriesSection";
import MachineCategoriesSection, { type MachineCategoryCard } from "@/components/home/MachineCategoriesSection";
import StatsSection, { type StatItem } from "@/components/home/StatsSection";
import FeaturedMachinesSection from "@/components/home/FeaturedMachinesSection";
import type { FeaturedListing } from "@/components/home/FeaturedMachineCard";
import VerifiedMachinesCarousel from "@/components/home/VerifiedMachinesCarousel";
import LatestAdsSection, { type LatestAd } from "@/components/home/LatestAdsSection";
import Sell7Section from "@/components/home/Sell7Section";
import WhyUsSection from "@/components/home/WhyUsSection";
import TrustedBrandsSection, { type TrustedBrand } from "@/components/home/TrustedBrandsSection";
import CtaSection from "@/components/home/CtaSection";
import ExclusiveSaleSection from "@/components/home/ExclusiveSaleSection";
import ServicesSection from "@/components/home/ServicesSection";
import ActiveRequestsSection, { type ActiveRequest } from "@/components/home/ActiveRequestsSection";
import KnowledgeSection, { type KnowledgeCard } from "@/components/home/KnowledgeSection";
import HotSearchesSection, { type HotSearchItem } from "@/components/home/HotSearchesSection";
import RecommendationsSection from "@/components/home/RecommendationsSection";
import ScrollReveal from "@/components/ScrollReveal";
import { getActiveStats } from "@/lib/site-stats";
import HomepageSectionFrame from "@/components/home/HomepageSectionFrame";
import { mergeHomepageSections } from "@/lib/homepage/sections";
import { withHomepageQueryDiagnostics } from "@/lib/homepage-query-diagnostics";
import { createHomepageStageTimer } from "@/lib/homepage-stage-diagnostics";
import { aggregateCategoryListingCounts } from "@/lib/category-listing-counts";
import { selectVerifiedListings } from "@/lib/homepage/verified-selection";
import {
  getCachedTopBrands,
  getCachedHomePageSections,
  getCachedCatalogCategories,
  getCachedL1Children,
  getCachedHomeCategoryConfig,
  getCachedSiteSettings,
  getCachedActiveRequests,
  getCachedArticles,
  getCachedHotSearches,
  getCachedHeroConfig,
  getCachedBrandDisplayIds,
  getCachedFeaturedBrandIds,
  getCachedTrustedBrands,
  getCachedBrandCount,
  getCachedActiveCategoryCount,
} from "@/lib/homepage-cached-queries";

type TickerBrand = {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  nameEn?: string | null;
  listingCount?: number;
};

export const dynamic = "force-dynamic";


export default async function HomePage() {
  const stageTimer = createHomepageStageTimer();
  // PERFORMANCE: Merge batch 1 and batch 2 into a single Promise.all.
  // Previously these were 2 separate await calls (2 sequential PPG
  // round-trips). On Cloudflare Workers, each Promise.all batch takes
  // ~3s due to the Prisma Postgres Gateway adapter. Merging reduces
  // the sequential round-trips from 3 to 2 (batch 3 depends on
  // results from batch 1+2, so it must remain separate).
  //
  // The verified-section query runs in batch 2, after the admin setting
  // is known. It fetches exactly one configured set (verified-only by
  // default, or all published listings when the setting is disabled), with
  // take:8 at the DB level. This preserves the deterministic result while
  // avoiding the previous pair of near-duplicate listing queries.
  // T1/T2 content and configuration are cache-backed. The dependent live
  // Listing bundle is fetched together with the other second-stage reads so
  // the request-scoped PPG adapter only has two sequential query batches.
  const [allBrands, allCategories, homeCategoryConfigRow, siteSettings,
    brandCount, categoryCount, requestRows, articleRows, hotSearchRows, homeSections, heroConfig,
  ] = await Promise.all([
    withHomepageQueryDiagnostics("brand.top", getCachedTopBrands),
    withHomepageQueryDiagnostics("category.catalog", getCachedCatalogCategories),
    withHomepageQueryDiagnostics("config.home-category", getCachedHomeCategoryConfig),
    withHomepageQueryDiagnostics("config.site-settings", getCachedSiteSettings),
    withHomepageQueryDiagnostics("brand.active-count", getCachedBrandCount),
    withHomepageQueryDiagnostics("category.active-count", getCachedActiveCategoryCount),
    withHomepageQueryDiagnostics("request.active", getCachedActiveRequests),
    withHomepageQueryDiagnostics("article.published", getCachedArticles),
    withHomepageQueryDiagnostics("search.hot", getCachedHotSearches),
    withHomepageQueryDiagnostics("homepage.sections", getCachedHomePageSections),
    withHomepageQueryDiagnostics("homepage.hero-config", getCachedHeroConfig),
  ]);
  stageTimer.mark("batch1");

  const categoryListingCounts = aggregateCategoryListingCounts(allCategories.map((category) => ({
    id: category.id,
    parentId: category.parentId,
    listingCount: category._count.listings,
  })));
  const getCategoryListingCount = (categoryId: string) => categoryListingCounts.get(categoryId) ?? 0;

  const homeCategoryConfig = {
    generation: homeCategoryConfigRow?.homeCategoryGeneration ?? 1,
    parentId: homeCategoryConfigRow?.homeCategoryParentId ?? null,
  };
  const verifiedOnlyFlag = siteSettings?.verifiedSectionVerifiedOnly ?? true;
  const resolvedHomeSections = mergeHomepageSections(homeSections);
  const heroCardListingIds = [
    heroConfig?.cardServicesListingId,
    heroConfig?.cardFeaturedListingId,
    heroConfig?.cardExclusiveListingId,
  ].filter((id): id is string => typeof id === "string" && id.length > 0);
  stageTimer.mark("transform1");

  const [listingBundle, machineCategoryCards, trustedBrandRows] = await Promise.all([
    getHomepageListingBundle(heroCardListingIds),
    withHomepageQueryDiagnostics("category.machine-cards", async (): Promise<MachineCategoryCard[]> => {
      const machinery = allCategories.find((category) => category.slug === "machinery");
      if (!machinery) return [];
      const parentId =
        homeCategoryConfig.generation === 2 && homeCategoryConfig.parentId
          ? homeCategoryConfig.parentId
          : machinery.id;
      const rows = parentId === machinery.id
        ? allCategories
            .filter((category) => category.parentId === parentId)
            .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "fa"))
            .slice(0, 12)
        : await withHomepageQueryDiagnostics("category.l1-children", () => getCachedL1Children(parentId));

      return rows.map((category) => ({
        id: category.id,
        name: category.name,
        nameEn: category.nameEn,
        slug: category.slug,
        icon: category.icon,
        imageUrl: category.imageUrl,
        description: category.description,
        listingCount: getCategoryListingCount(category.id),
      }));
    }),
    withHomepageQueryDiagnostics("brand.trusted", async () => {
      const [displayBrands, featuredBrands] = await Promise.all([
        withHomepageQueryDiagnostics("brand.display-ids", getCachedBrandDisplayIds),
        withHomepageQueryDiagnostics("brand.featured-ids", getCachedFeaturedBrandIds),
      ]);
      const explicitDisplayIds = new Set(displayBrands.map((display) => display.brandId));
      const ids = Array.from(new Set<string>([
        ...displayBrands.filter((display) => display.showOnHomepage).map((display) => display.brandId),
        ...featuredBrands.filter((brand) => !explicitDisplayIds.has(brand.id)).map((brand) => brand.id),
      ]));
      return ids.length
        ? withHomepageQueryDiagnostics("brand.trusted-by-ids", () => getCachedTrustedBrands(ids))
        : [];
    }),
  ]);
  stageTimer.mark("batch2");

  const {
    featuredRows,
    verifiedStrictRows,
    verifiedInclusiveRows,
    latestRows,
    listingStatsRows,
    heroCardListingRows,
  } = listingBundle;
  const verifiedRows = selectVerifiedListings(verifiedStrictRows, verifiedInclusiveRows, verifiedOnlyFlag);
  const activeListings = listingStatsRows.reduce((sum, row) => sum + row._count._all, 0);
  const featuredCount = listingStatsRows.find((row) => row.featured)?._count._all ?? 0;
  const activeStats = getActiveStats({ listings: activeListings, brands: brandCount, categories: categoryCount });
  const trustedBrands: TrustedBrand[] = trustedBrandRows.map((b) => ({
    id: b.id,
    name: b.name,
    slug: b.slug,
    nameEn: b.nameEn,
    logoUrl: b.logoUrl,
    country: b.country,
    listingCount: b._count.listings,
  }));

  // Map data
  const categories: CategoryWithCount[] = allCategories.map((c) => ({
    id: c.id,
    name: c.name,
    nameEn: c.nameEn,
    slug: c.slug,
    icon: c.icon,
    imageUrl: c.imageUrl,
    featured: c.featured,
    parentId: c.parentId,
    listingCount: getCategoryListingCount(c.id),
  }));


  const mapListing = (l: HomeListingRow) => ({
    id: l.id,
    slug: l.slug,
    title: l.title,
    shortDesc: l.shortDesc,
    description: l.description,
    brandName: l.brand?.name ?? null,
    price: l.price,
    priceType: l.priceType,
    image: l.images[0]?.url ?? null,
    icon: l.category?.icon ?? null,
    year: l.year,
    city: l.city,
    province: l.province,
    workingHours: l.workingHours,
    condition: l.condition,
    featured: l.featured,
    verified: l.verified,
    viewCount: l.viewCount,
    publishedAt: l.publishedAt?.toISOString() ?? null,
  });

  const featuredListings: FeaturedListing[] = featuredRows.map(mapListing);
  const verifiedListings: FeaturedListing[] = verifiedRows.map(mapListing);
  const latestAds: LatestAd[] = latestRows.map(mapListing);

  const activeRequests: ActiveRequest[] = requestRows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    categoryName: r.categoryRef?.name ?? null,
    brandPref: r.brandPref,
    brandName: r.brandRef?.name ?? null,
    modelName: r.modelName ?? r.modelRef?.name ?? null,
    serviceTypeName: r.serviceTypeRef?.nameFa ?? null,
    transaction: r.transaction,
    intent: r.intent,
    quantity: r.quantity,
    budgetMin: r.budgetMin ?? null,
    budgetMax: r.budgetMax ?? null,
    city: r.city,
    province: r.province,
    deadline: r.deadline ?? null,
    verified: r.verified,
    publishedAt: r.publishedAt ?? null,
    image: r.images[0] ?? null,
  }));

  const knowledgeCards: KnowledgeCard[] = articleRows.map((a) => ({
    id: a.id,
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt,
    category: a.category,
    coverImage: a.coverImage,
    viewCount: a.viewCount,
  }));

  const hotSearches: HotSearchItem[] = hotSearchRows.map((h) => ({
    id: h.id,
    term: h.term,
    link: h.link,
    count: h.count,
    sortOrder: h.sortOrder,
  }));

  const heroStats: HeroStat[] =
    activeStats.length > 0
      ? activeStats.slice(0, 4).map((s) => ({ value: s.value, label: s.labelFa }))
      : [
          { value: `${toFa(activeListings)}+`, label: "آگهی فعال" },
          { value: `${toFa(brandCount)}+`, label: "برند معتبر" },
          { value: `${toFa(categoryCount)}`, label: "دسته‌بندی" },
          { value: `${toFa(featuredCount)}`, label: "آگهی ویژه" },
        ];

  // Only display configured, real statistics. Never manufacture business figures.
  const statItems: StatItem[] =
    activeStats.length > 0
      ? activeStats.map((s) => ({ value: s.value, label: s.labelFa }))
      : heroStats.map((s) => ({ value: s.value, label: s.label }));


  const liveCount = toFa(activeListings);

  /* FIX-LISTINGS-HERO — fetch the listings referenced by the hero's tilted
     cards so the homepage hero can render real listing data (image + title
     + price + link) instead of a static image. Each lookup is defensive: a
     deleted/non-PUBLISHED listing is silently dropped (the Hero component
     then falls back to the static card image). */

  const mapHeroCardListing = (id: string | null | undefined): HeroCardListing | null => {
    if (!id) return null;
    const l = heroCardListingRows.find((r) => r.id === id);
    if (!l) return null;
    return {
      slug: l.slug,
      title: l.title,
      price: l.price ? l.price.toString() : null,
      priceType: l.priceType,
      image: l.images[0]?.url ?? null,
      brandName: l.brand?.name ?? null,
    };
  };
  const heroCardServicesListing = mapHeroCardListing(heroConfig?.cardServicesListingId);
  const heroCardFeaturedListing = mapHeroCardListing(heroConfig?.cardFeaturedListingId);
  const heroCardExclusiveListing = mapHeroCardListing(heroConfig?.cardExclusiveListingId);

  const heroCfg = heroConfig ? {
    badge: heroConfig.badge,
    title1: heroConfig.title1,
    highlight: heroConfig.highlight,
    subtitle: heroConfig.subtitle,
    buttonText: heroConfig.buttonText,
    buttonLink: heroConfig.buttonLink,
    secondBtnText: heroConfig.secondBtnText,
    secondBtnLink: heroConfig.secondBtnLink,
    slide1: heroConfig.slide1,
    slide2: heroConfig.slide2,
    slide3: heroConfig.slide3,
    cardServicesImg: heroConfig.cardServicesImg,
    cardFeaturedImg: heroConfig.cardFeaturedImg,
    cardExclusiveImg: heroConfig.cardExclusiveImg,
    cardServicesListingId: heroConfig.cardServicesListingId,
    cardFeaturedListingId: heroConfig.cardFeaturedListingId,
    cardExclusiveListingId: heroConfig.cardExclusiveListingId,
    animationType: heroConfig.animationType,
    statsWidth: heroConfig.statsWidth,
    cardHeight: heroConfig.cardHeight,
    cardWidth: heroConfig.cardWidth,
    titleFontSize: heroConfig.titleFontSize,
    badgeAlign: heroConfig.badgeAlign,
    titleAlign: heroConfig.titleAlign,
    highlightAlign: heroConfig.highlightAlign,
    subtitleAlign: heroConfig.subtitleAlign,
    buttonAlign: heroConfig.buttonAlign,
    statsWidthCustom: heroConfig.statsWidthCustom,
    statsPaddingCustom: heroConfig.statsPaddingCustom,
    statsGapCustom: heroConfig.statsGapCustom,
    cardWidthCustom: heroConfig.cardWidthCustom,
    cardHeightCustom: heroConfig.cardHeightCustom,
    cardGapCustom: heroConfig.cardGapCustom,
    cardRadiusCustom: heroConfig.cardRadiusCustom,
    titleFontSizeCustom: heroConfig.titleFontSizeCustom,
    subtitleFontSizeCustom: heroConfig.subtitleFontSizeCustom,
    badgeFontSizeCustom: heroConfig.badgeFontSizeCustom,
    buttonPaddingYCustom: heroConfig.buttonPaddingYCustom,
    buttonPaddingXCustom: heroConfig.buttonPaddingXCustom,
    heroMinHeightCustom: heroConfig.heroMinHeightCustom,
    contentMaxWidthCustom: heroConfig.contentMaxWidthCustom,
    contentGapCustom: heroConfig.contentGapCustom,
    slideOpacityCustom: heroConfig.slideOpacityCustom,
    slideIntervalCustom: heroConfig.slideIntervalCustom,
    overlayColorCustom: heroConfig.overlayColorCustom,
  } : null;
  stageTimer.mark("transform2");
  stageTimer.emit();

  return (
    <div className="site-theme flex min-h-screen flex-col bg-[#0b0b0b]">
      <Header
        categories={categories}
        siteSettings={
          siteSettings
            ? {
                logoUrl: siteSettings.logoUrl,
                logoAnimationDurationMs: siteSettings.logoAnimationDurationMs,
              }
            : undefined
        }
      />
      <main className="flex-1">
        {resolvedHomeSections
          .filter((s) => s.active)
          .sort((a, b) => a.order - b.order)
          .map((section) => {
            const key = section.key as string;
            const cms = {
              title: section.title,
              subtitle: section.subtitle ?? undefined,
              description: section.description ?? undefined,
            };
            const content = (() => {
              switch (key) {
              case "hero":
                return (
                  <div key={section.id}>
                    {heroConfig?.activeTemplate === "cinematic-industrial" ? (
                      <>
                        <CinematicIndustrialHero
                          stats={heroStats}
                          config={parseCinematicHeroConfig(heroConfig.cinematicConfig)}
                        />
                        {parseCinematicHeroConfig(heroConfig.cinematicConfig).showSearch !== false && (
                          <HeroSearch
                            categories={categories.map((c) => ({
                              id: c.id,
                              name: c.name,
                              slug: c.slug,
                              parentId: c.parentId,
                            }))}
                            brands={allBrands.map((b) => ({ id: b.id, name: b.name, slug: b.slug }))}
                            liveCount={liveCount}
                          />
                        )}
                      </>
                    ) : (
                      <>
                        <Hero
                          stats={heroStats}
                          config={heroCfg}
                          cardServicesListing={heroCardServicesListing}
                          cardFeaturedListing={heroCardFeaturedListing}
                          cardExclusiveListing={heroCardExclusiveListing}
                        />
                        <HeroSearch
                          categories={categories.map((c) => ({
                            id: c.id,
                            name: c.name,
                            slug: c.slug,
                            parentId: c.parentId,
                          }))}
                          brands={allBrands.map((b) => ({ id: b.id, name: b.name, slug: b.slug }))}
                          liveCount={liveCount}
                        />
                      </>
                    )}
                  </div>
                );
              case "categories":
                return (
                  <ScrollReveal key={section.id}>
                    <MachineCategoriesSection
                      categories={machineCategoryCards}
                      config={homeCategoryConfig}
                      cmsConfig={cms}
                    />
                  </ScrollReveal>
                );
              case "hot-searches":
                return hotSearches.length > 0 ? (
                  <ScrollReveal key={section.id} delay={80}>
                    <HotSearchesSection items={hotSearches} cmsConfig={cms} />
                  </ScrollReveal>
                ) : null;
              case "stats":
                return (
                  <ScrollReveal key={section.id} delay={100}>
                    <StatsSection items={statItems} cmsConfig={cms} />
                  </ScrollReveal>
                );
              case "recommendations":
                return (
                  <ScrollReveal key={section.id} delay={120}>
                    <RecommendationsSection />
                  </ScrollReveal>
                );
              case "verified-machines":
                return verifiedListings.length > 0 ? (
                  <ScrollReveal key={section.id} delay={120}>
                    <VerifiedMachinesCarousel
                      listings={verifiedListings}
                      cmsConfig={cms}
                      limit={siteSettings?.verifiedSectionLimit ?? undefined}
                    />
                  </ScrollReveal>
                ) : null;
              case "featured-machines":
                return featuredListings.length > 0 ? (
                  <ScrollReveal key={section.id} delay={150}>
                    <FeaturedMachinesSection listings={featuredListings} cmsConfig={cms} />
                  </ScrollReveal>
                ) : null;
              case "active-requests":
                return activeRequests.length > 0 ? (
                  <ScrollReveal key={section.id} delay={100}>
                    <ActiveRequestsSection requests={activeRequests} cmsConfig={cms} />
                  </ScrollReveal>
                ) : null;
              case "exclusive-sale":
                return (
                  <ScrollReveal key={section.id} delay={100}>
                    <ExclusiveSaleSection cmsConfig={cms} />
                  </ScrollReveal>
                );
              case "services":
                return (
                  <ScrollReveal key={section.id} delay={100}>
                    <ServicesSection cmsConfig={cms} />
                  </ScrollReveal>
                );
              case "latest-ads":
                return latestAds.length > 0 ? (
                  <ScrollReveal key={section.id} delay={100}>
                    <LatestAdsSection ads={latestAds} cmsConfig={cms} />
                  </ScrollReveal>
                ) : null;
              case "sell7":
                return (
                  <ScrollReveal key={section.id} id="sell7">
                    <Sell7Section cmsConfig={cms} />
                  </ScrollReveal>
                );
              case "why-us":
                return (
                  <ScrollReveal key={section.id} id="about" delay={100}>
                    <WhyUsSection cmsConfig={cms} />
                  </ScrollReveal>
                );
              case "brands":
                // Legacy duplicate brands section is intentionally suppressed; the trusted-brands section is the single canonical homepage brands display.
                return null;
              case "trusted-brands":
                return trustedBrands.length > 0 ? (
                  <TrustedBrandsSection
                    key={section.id}
                    brands={trustedBrands}
                    totalBrands={brandCount}
                    title={siteSettings?.trustedBrandsTitle ?? undefined}
                    subtitle={siteSettings?.trustedBrandsSubtitle ?? undefined}
                    description={siteSettings?.trustedBrandsDescription ?? undefined}
                    tickerSpeed={
                      siteSettings?.trustedBrandsTickerSpeed ?? undefined
                    }
                  />
                ) : null;
              case "knowledge":
                return knowledgeCards.length > 0 ? (
                  <ScrollReveal key={section.id} delay={100}>
                    <KnowledgeSection articles={knowledgeCards} cmsConfig={cms} />
                  </ScrollReveal>
                ) : null;
              case "cta":
                return (
                  <ScrollReveal key={section.id} delay={100}>
                    <CtaSection cmsConfig={cms} />
                  </ScrollReveal>
                );
              default:
                return null;
              }
            })();
            // Skip inactive-data sections instead of emitting empty CMS frames.
            if (!content) return null;
            return (
              <HomepageSectionFrame key={section.id} sectionKey={key} config={section.config}>
                {content}
              </HomepageSectionFrame>
            );
          })}
      </main>
      <Footer
        settings={
          siteSettings
            ? {
                about: siteSettings.about,
                phone: siteSettings.phone,
                email: siteSettings.email,
                address: siteSettings.address,
                workingHours: siteSettings.workingHours,
                copyright: siteSettings.copyright,
                newsletterEnabled: siteSettings.newsletterEnabled,
                footerLogoUrl: siteSettings.footerLogoUrl,
                footerLogoHeight: siteSettings.footerLogoHeight ?? 48,
                footerLogoPosition: siteSettings.footerLogoPosition ?? "center",
                footerHeavixLogoUrl: siteSettings.footerHeavixLogoUrl,
                footerMekanixLogoUrl: siteSettings.footerMekanixLogoUrl,
                footerAriaLogoUrl: siteSettings.footerAriaLogoUrl,
              }
            : null
        }
      />
    </div>
  );
}