import { db } from "@/lib/db";
import { SUPPLY_LISTING_TYPES } from "@/lib/transaction-type-routing";
import type { Prisma } from "@prisma/client";
import { toFa } from "@/lib/format";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Hero, { type HeroStat, type HeroCardListing } from "@/components/home/Hero";
import HeroSearch from "@/components/home/HeroSearch";
import CinematicIndustrialHero, { parseCinematicHeroConfig } from "@/components/home/CinematicIndustrialHero";
import type { CategoryWithCount } from "@/components/home/CategoriesSection";
import MachineCategoriesSection, { type MachineCategoryCard } from "@/components/home/MachineCategoriesSection";
import BrandsSection from "@/components/home/BrandsSection";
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
import { selectVerifiedListings } from "@/lib/homepage/verified-selection";
import { withHomepageQueryDiagnostics } from "@/lib/homepage-query-diagnostics";
import { createHomepageStageTimer } from "@/lib/homepage-stage-diagnostics";
import {
  getCachedTopBrands,
  getCachedHomePageSections,
  getCachedCatalogCategories,
  getCachedHomeCategoryConfig,
  getCachedSiteSettings,
  getCachedBrandCount,
  getCachedActiveRequests,
  getCachedArticles,
  getCachedHotSearches,
  getCachedHeroConfig,
  getCachedMachineryRoot,
  getCachedL1Children,
  getCachedBrandDisplayIds,
  getCachedFeaturedBrandIds,
  getCachedTrustedBrands,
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

const listingInclude = {
  brand: { select: { name: true } },
  category: { select: { icon: true } },
  images: {
    orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
    take: 1,
  },
} satisfies Prisma.ListingInclude;

type HomeListingRow = Prisma.ListingGetPayload<{
  include: typeof listingInclude;
}>;

export default async function HomePage() {
  const stageTimer = createHomepageStageTimer();
  // PERFORMANCE: Merge batch 1 and batch 2 into a single Promise.all.
  // Previously these were 2 separate await calls (2 sequential PPG
  // round-trips). On Cloudflare Workers, each Promise.all batch takes
  // ~3s due to the Prisma Postgres Gateway adapter. Merging reduces
  // the sequential round-trips from 3 to 2 (batch 3 depends on
  // results from batch 1+2, so it must remain separate).
  //
  // DETERMINISTIC VERIFIED SECTION: The verified section uses TWO
  // parallel queries inside this Promise.all — one strict (verified:true,
  // take:8) and one inclusive (no verified filter, take:8). The admin
  // setting siteSettings.verifiedSectionVerifiedOnly selects which set
  // is rendered AFTER the Promise.all resolves. This preserves the
  // admin-configured behavior WITHOUT adding a sequential round-trip,
  // AND eliminates the prior pool-of-20 limitation where fewer than 8
  // verified listings could appear when the newest 20 published listings
  // were mostly unverified. Each query already constrains take:8 at the
  // DB level, so the result is deterministic.
  const [allBrands, allCategories, homeCategoryConfigRow, siteSettings,
    featuredRows, verifiedStrictRows, verifiedInclusiveRows, latestRows,
    listingStatsRows, brandCount,
    requestRows, articleRows, hotSearchRows, homeSections, heroConfig,
  ] = await Promise.all([
    withHomepageQueryDiagnostics("brand.top", getCachedTopBrands),
    withHomepageQueryDiagnostics("category.catalog", getCachedCatalogCategories),
    withHomepageQueryDiagnostics("config.home-category", getCachedHomeCategoryConfig),
    withHomepageQueryDiagnostics("config.site-settings", getCachedSiteSettings),
    withHomepageQueryDiagnostics("listing.featured", () => db.listing.findMany({
      where: { status: "PUBLISHED", featured: true, listingType: { in: [...SUPPLY_LISTING_TYPES] } },
      orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }],
      take: 8,
      include: listingInclude,
    })),
    // DETERMINISTIC verified section — two parallel queries replace the
    // fixed 20-row pool. The strict query filters verified:true at the DB
    // level (take:8); the inclusive query has no verified filter (take:8).
    // The admin setting selects which set is used after siteSettings
    // resolves (see selectVerifiedListings below) — no sequential
    // round-trip added. This eliminates the pool-of-20 limitation where
    // fewer than 8 verified listings appeared when the newest 20 were
    // mostly unverified.
    withHomepageQueryDiagnostics("listing.verified-strict", () => db.listing.findMany({
      where: { status: "PUBLISHED", verified: true, listingType: { in: [...SUPPLY_LISTING_TYPES] } },
      orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }],
      take: 8,
      include: listingInclude as any,
    })),
    withHomepageQueryDiagnostics("listing.verified-inclusive", () => db.listing.findMany({
      where: { status: "PUBLISHED", listingType: { in: [...SUPPLY_LISTING_TYPES] } },
      orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }],
      take: 8,
      include: listingInclude as any,
    })),
    withHomepageQueryDiagnostics("listing.latest", () => db.listing.findMany({
      where: { status: "PUBLISHED", showInLatest: true, listingType: { in: [...SUPPLY_LISTING_TYPES] } },
      orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
      take: 10,
      include: listingInclude as any,
    })),
    // One grouped read replaces the independent published + featured counts.
    // The category count is derived from the already-fetched active catalog rows.
    withHomepageQueryDiagnostics("listing.stats", () => db.listing.groupBy({
      by: ["featured"],
      where: { status: "PUBLISHED", listingType: { in: [...SUPPLY_LISTING_TYPES] } },
      _count: { _all: true },
    })),
    withHomepageQueryDiagnostics("brand.active-count", getCachedBrandCount),
    withHomepageQueryDiagnostics("request.active", getCachedActiveRequests),
    withHomepageQueryDiagnostics("article.published", getCachedArticles),
    withHomepageQueryDiagnostics("search.hot", getCachedHotSearches),
    withHomepageQueryDiagnostics("homepage.sections", getCachedHomePageSections),
    withHomepageQueryDiagnostics("homepage.hero-config", getCachedHeroConfig),
  ]);
  stageTimer.mark("batch1");
  // Derive homepage statistics from the grouped listing query and the
  // already-loaded active catalog. This avoids two extra PPG round trips.
  const activeListings = listingStatsRows.reduce((sum, row) => sum + row._count._all, 0);
  const featuredCount = listingStatsRows.find((row) => row.featured)?._count._all ?? 0;
  const categoryCount = allCategories.filter((category) => category.parentId === null).length;
  const tickerBrands: TickerBrand[] = allBrands.map((brand) => ({
    id: brand.id,
    name: brand.name,
    slug: brand.slug,
    logoUrl: brand.logoUrl,
    nameEn: brand.nameEn,
    listingCount: brand._count.listings,
  }));

  // Falls back to generation 1 when no admin configuration exists.
  const homeCategoryConfig = {
    generation: homeCategoryConfigRow?.homeCategoryGeneration ?? 1,
    parentId: homeCategoryConfigRow?.homeCategoryParentId ?? null,
  };
  const verifiedOnlyFlag = siteSettings?.verifiedSectionVerifiedOnly ?? true;
  // Select the deterministic verified-section listings based on the admin
  // setting. Both candidate sets were already fetched in parallel (batch 1)
  // and constrained to take:8 at the DB level — no JS filtering or slicing
  // is needed. This guarantees 8 cards (or fewer only when the DB genuinely
  // has fewer qualifying rows).
  const verifiedRowsTrimmed = selectVerifiedListings(
    verifiedStrictRows,
    verifiedInclusiveRows,
    verifiedOnlyFlag,
  );
  const resolvedHomeSections = mergeHomepageSections(homeSections);
  stageTimer.mark("transform1");

  /* Run all independent post-configuration reads concurrently.
     This includes category cards, trusted brands, configured statistics,
     and optional hero listing cards. */
  const heroCardListingIds = [
    heroConfig?.cardServicesListingId,
    heroConfig?.cardFeaturedListingId,
    heroConfig?.cardExclusiveListingId,
  ].filter((id): id is string => typeof id === "string" && id.length > 0);

  const [machineCategoryCards, trustedBrandRows, activeStats, heroCardListingRows] = await Promise.all([
    withHomepageQueryDiagnostics("category.machine-cards", async (): Promise<MachineCategoryCard[]> => {
      const machinery = await withHomepageQueryDiagnostics("category.machinery-root", getCachedMachineryRoot);
      if (!machinery) return [];
      const parentId =
        homeCategoryConfig.generation === 2 && homeCategoryConfig.parentId
          ? homeCategoryConfig.parentId
          : machinery.id;
      const rows = await withHomepageQueryDiagnostics("category.l1-children", () => getCachedL1Children(parentId));
      return rows.map((c) => ({
        id: c.id,
        name: c.name,
        nameEn: c.nameEn,
        slug: c.slug,
        icon: c.icon,
        imageUrl: c.imageUrl,
        description: c.description,
        listingCount: c._count.listings,
      }));
    }),
    withHomepageQueryDiagnostics("brand.trusted", async () => {
      const [displayBrands, featuredBrands] = await Promise.all([
        withHomepageQueryDiagnostics("brand.display-ids", getCachedBrandDisplayIds),
        withHomepageQueryDiagnostics("brand.featured-ids", getCachedFeaturedBrandIds),
      ]);
      const explicitDisplayIds = new Set(displayBrands.map((d) => d.brandId));
      const ids = Array.from(new Set<string>([
        ...displayBrands.filter((d) => d.showOnHomepage).map((d) => d.brandId),
        // Legacy `featured` is a fallback only until an admin explicitly
        // configures that brand homepage visibility.
        ...featuredBrands.filter((b) => !explicitDisplayIds.has(b.id)).map((b) => b.id),
      ]));
      return ids.length ? withHomepageQueryDiagnostics("brand.trusted-by-ids", () => getCachedTrustedBrands(ids)) : [];
    }),
    getActiveStats({ listings: activeListings, brands: brandCount }),
    heroCardListingIds.length > 0
      ? withHomepageQueryDiagnostics("listing.hero-cards", () => db.listing.findMany({
          where: { id: { in: heroCardListingIds }, status: "PUBLISHED", listingType: { in: [...SUPPLY_LISTING_TYPES] } },
          include: {
            brand: { select: { name: true } },
            images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] as const, take: 1 },
          },
        }))
      : Promise.resolve([]),
  ]);
  stageTimer.mark("batch2");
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
    listingCount: c._count.listings,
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

  // The shared listingInclude is validated against Prisma above. Narrow the
  // three Promise.all result arrays to that exact relation payload at this boundary.
  const featuredListings: FeaturedListing[] = (featuredRows as unknown as HomeListingRow[]).map(mapListing);
  const verifiedListings: FeaturedListing[] = (verifiedRowsTrimmed as unknown as HomeListingRow[]).map(mapListing);
  const latestAds: LatestAd[] = (latestRows as unknown as HomeListingRow[]).map(mapListing);

  const activeRequests: ActiveRequest[] = requestRows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    brandPref: r.brandPref,
    transaction: r.transaction,
    budgetMin: r.budgetMin ? r.budgetMin.toString() : null,
    budgetMax: r.budgetMax ? r.budgetMax.toString() : null,
    city: r.city,
    deadline: r.deadline,
    verified: r.verified,
    publishedAt: r.publishedAt?.toISOString() ?? null,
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
                return tickerBrands.length > 0 ? (
                  <ScrollReveal key={section.id} id="brands">
                    <BrandsSection brands={tickerBrands} totalBrands={brandCount} cmsConfig={cms} />
                  </ScrollReveal>
                ) : null;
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