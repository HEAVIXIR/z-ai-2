import { db } from "@/lib/db";
import type { CSSProperties } from "react";
import { unstable_cache } from "next/cache";
import { HOMEPAGE_CACHE_TAGS } from "@/lib/homepage-cache-tags";
import { serializeHomepageListingForCache } from "@/lib/homepage-listing-cache-serialization";
import { SUPPLY_LISTING_TYPES } from "@/lib/transaction-type-routing";
import { PUBLIC_HOME_LISTING_FILTER } from "@/lib/homepage-listing-visibility";
import type { Prisma } from "@prisma/client";
import { toFa } from "@/lib/format";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { validateLayout } from "@/lib/admin/page-builder/widget-registry";
import { PageRenderer } from "@/components/page-renderer/page-renderer";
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
import HomepageMotionObserver from "@/components/home/HomepageMotionObserver";
import { mergeHomepageSections } from "@/lib/homepage/sections";
import { markFeaturedExpiryColumnUnavailable, sanitizeHomepageQueryError, shouldSkipFeaturedExpiryColumnQuery, withHomepageQueryDiagnostics } from "@/lib/homepage-query-diagnostics";
import { createHomepageStageTimer } from "@/lib/homepage-stage-diagnostics";
import { aggregateCategoryListingCounts } from "@/lib/category-listing-counts";
import { getHomepageGlobalSpacingStyle } from "@/lib/homepage-spacing";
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
  getCachedListingStats,
  getCachedHomepageLayoutSettings,
} from "@/lib/homepage-cached-queries";

type TickerBrand = {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  nameEn?: string | null;
  listingCount?: number;
};

export const revalidate = 30;

/** Keep optional homepage sections from taking down the entire public landing page. */
async function withHomepageFallback<T>(
  queryName: string,
  operation: () => T | PromiseLike<T>,
  fallback: Awaited<T>,
): Promise<Awaited<T>> {
  try {
    return await withHomepageQueryDiagnostics(queryName, operation);
  } catch {
    // withHomepageQueryDiagnostics already emits a privacy-safe failure record.
    console.warn("[homepage-section-fallback]", { query: queryName });
    return fallback;
  }
}

const listingSelect = {
  id: true,
  slug: true,
  title: true,
  shortDesc: true,
  description: true,
  price: true,
  priceType: true,
  year: true,
  city: true,
  province: true,
  workingHours: true,
  condition: true,
  featured: true,
  verified: true,
  viewCount: true,
  publishedAt: true,
  brand: { select: { name: true } },
  category: { select: { icon: true } },
  images: {
    orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
    take: 1,
    select: { url: true, alt: true },
  },
} satisfies Prisma.ListingSelect;

type PrismaHomeListingRow = Prisma.ListingGetPayload<{
  select: typeof listingSelect;
}>;

type HomeListingRow = Omit<PrismaHomeListingRow, "price" | "publishedAt"> & {
  price: string | null;
  publishedAt: string | null;
};

const serializeHomeListingRows = (rows: PrismaHomeListingRow[]): HomeListingRow[] =>
  rows.map((row) => ({
    ...serializeHomepageListingForCache(row),
    publishedAt: row.publishedAt?.toISOString() ?? null,
  }));

const getCachedFeaturedHomepageRows = unstable_cache(
  async (): Promise<HomeListingRow[]> => serializeHomeListingRows(await db.listing.findMany({
    where: {
      ...PUBLIC_HOME_LISTING_FILTER,
      status: "PUBLISHED",
      featured: true,
      OR: [{ featuredUntil: null }, { featuredUntil: { gt: new Date() } }],
      listingType: { in: [...SUPPLY_LISTING_TYPES] },
    },
    orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }],
    take: 8,
    select: listingSelect,
  })),
  ["homepage-featured-listings-v1", "listing-select-v1", "supply-types-v1"],
  { revalidate: 30, tags: [HOMEPAGE_CACHE_TAGS.listings] },
);

const getCachedLatestHomepageRows = unstable_cache(
  async (): Promise<HomeListingRow[]> => serializeHomeListingRows(await db.listing.findMany({
    where: { ...PUBLIC_HOME_LISTING_FILTER, status: "PUBLISHED", showInLatest: true, listingType: { in: [...SUPPLY_LISTING_TYPES] } },
    orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    take: 10,
    select: listingSelect,
  })),
  ["homepage-latest-listings-v1", "listing-select-v1", "supply-types-v1"],
  { revalidate: 30, tags: [HOMEPAGE_CACHE_TAGS.listings] },
);

const getCachedVerifiedHomepageRows = unstable_cache(
  async (verifiedOnly: boolean): Promise<HomeListingRow[]> => serializeHomeListingRows(await db.listing.findMany({
    where: {
      ...PUBLIC_HOME_LISTING_FILTER,
      status: "PUBLISHED",
      ...(verifiedOnly ? { verified: true } : {}),
      listingType: { in: [...SUPPLY_LISTING_TYPES] },
    },
    orderBy: [{ publishedAt: { sort: "desc", nulls: "last" } }],
    take: 8,
    select: listingSelect,
  })),
  ["homepage-verified-listings-v1", "listing-select-v1", "supply-types-v1"],
  { revalidate: 30, tags: [HOMEPAGE_CACHE_TAGS.listings] },
);

const getCachedHeroCardHomepageRows = unstable_cache(
  async (ids: string[]) => {
    if (ids.length === 0) return [];
    const rows = await db.listing.findMany({
      where: { ...PUBLIC_HOME_LISTING_FILTER, id: { in: ids }, status: "PUBLISHED", listingType: { in: [...SUPPLY_LISTING_TYPES] } },
      select: {
        id: true,
        slug: true,
        title: true,
        price: true,
        priceType: true,
        brand: { select: { name: true } },
        images: {
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          take: 1,
          select: { url: true, alt: true },
        },
      },
    });
    return rows.map(serializeHomepageListingForCache);
  },
  ["homepage-hero-card-listings-v1", "supply-types-v1"],
  { revalidate: 30, tags: [HOMEPAGE_CACHE_TAGS.listings, HOMEPAGE_CACHE_TAGS.hero] },
);

// Featured promotions are temporarily suppressed after a confirmed missing
// expiry-column error. Public listing-card snapshots are shared for 30 seconds;
// listing mutations invalidate the shared tag so new/updated ads appear promptly.

const getCachedPublishedHomePageLayout = unstable_cache(
  async () => {
    const publishedHomePage = await db.adminPage.findFirst({
      where: { pageType: "HOME", status: "PUBLISHED" },
      select: { publishedVersionId: true },
    });
    if (!publishedHomePage?.publishedVersionId) return null;
    const publishedVersion = await db.adminPageVersion.findUnique({
      where: { id: publishedHomePage.publishedVersionId },
      select: { layout: true },
    });
    return publishedVersion?.layout ?? null;
  },
  ["homepage-published-admin-page-layout"],
  { revalidate: 30 },
);

export default async function HomePage() {
  // Published PageBuilder HOME is an explicit opt-in; keep the optimized canonical
  // Integration homepage as the default and safe fallback.
  let publishedHomeLayout: unknown = null;
  try {
    publishedHomeLayout = await getCachedPublishedHomePageLayout();
  } catch (error) {
    console.warn("[homepage-page-builder-fallback]", error instanceof Error ? error.name : "UnknownError");
  }
  const hasPublishedSections = Boolean(
    publishedHomeLayout && typeof publishedHomeLayout === "object" &&
    Array.isArray((publishedHomeLayout as { sections?: unknown }).sections) &&
    (publishedHomeLayout as { sections: unknown[] }).sections.length > 0,
  );
  if (hasPublishedSections && validateLayout(publishedHomeLayout).valid) {
    return (
      <>
        <Header />
        <main><PageRenderer layout={publishedHomeLayout} userId={null} /></main>
        <Footer />
      </>
    );
  }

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
  const [allBrands, allCategories, homeCategoryConfigRow, siteSettings,
    featuredRows, latestRows,
    listingStatsRows, brandCount, categoryCount,
    requestRows, articleRows, hotSearchRows, homeSections, heroConfig, homepageLayoutSettings,
  ] = await Promise.all([
    withHomepageFallback("brand.top", getCachedTopBrands, []),
    withHomepageFallback("category.catalog", getCachedCatalogCategories, []),
    withHomepageFallback("config.home-category", getCachedHomeCategoryConfig, null),
    withHomepageFallback("config.site-settings", getCachedSiteSettings, null),
    shouldSkipFeaturedExpiryColumnQuery()
      ? Promise.resolve([])
      : withHomepageQueryDiagnostics("listing.featured", getCachedFeaturedHomepageRows).catch((error) => {
          // Fail closed only for promotions when the Preview schema is behind.
          const diagnostic = sanitizeHomepageQueryError("listing.featured", error);
          if (diagnostic.databaseCode === "42703" && diagnostic.column === "Listing.featuredUntil") {
            markFeaturedExpiryColumnUnavailable();
            console.warn("[homepage-featured-unavailable]", { reason: "featured-expiry-column-missing" });
            return [];
          }
          throw error;
        }).catch(() => []),
    withHomepageFallback("listing.latest", getCachedLatestHomepageRows, []),
    // T2 aggregate counts retain their five-minute cache. Public T3 listing cards
    // use a short shared 30-second cache with mutation-tag invalidation.
    withHomepageFallback("listing.stats", getCachedListingStats, []),
    withHomepageFallback("brand.active-count", getCachedBrandCount, 0),
    withHomepageFallback("category.active-count", getCachedActiveCategoryCount, 0),
    withHomepageFallback("request.active", getCachedActiveRequests, []),
    withHomepageFallback("article.published", getCachedArticles, []),
    withHomepageFallback("search.hot", getCachedHotSearches, []),
    withHomepageFallback("homepage.sections", getCachedHomePageSections, []),
    withHomepageFallback("homepage.hero-config", getCachedHeroConfig, null),
    withHomepageFallback("homepage.layout-settings", getCachedHomepageLayoutSettings, null),
  ]);
  stageTimer.mark("batch1");
  // Derive homepage statistics from the grouped listing query and the
  // already-loaded active catalog. This avoids two extra PPG round trips.
  const activeListings = listingStatsRows.reduce((sum, row) => sum + row._count._all, 0);
  const featuredCount = listingStatsRows.find((row) => row.featured)?._count._all ?? 0;
  const categoryListingCounts = aggregateCategoryListingCounts(allCategories.map((category) => ({
    id: category.id,
    parentId: category.parentId,
    listingCount: category._count.listings,
  })));
  const getCategoryListingCount = (categoryId: string) => categoryListingCounts.get(categoryId) ?? 0;

  // Falls back to generation 1 when no admin configuration exists.
  const homeCategoryConfig = {
    generation: homeCategoryConfigRow?.homeCategoryGeneration ?? 1,
    parentId: homeCategoryConfigRow?.homeCategoryParentId ?? null,
  };
  const verifiedOnlyFlag = siteSettings?.verifiedSectionVerifiedOnly ?? true;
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

  const [machineCategoryCards, trustedBrandRows, activeStats, heroCardListingRows, verifiedRows] = await Promise.all([
    withHomepageFallback("category.machine-cards", async (): Promise<MachineCategoryCard[]> => {
      // The catalog query in batch 1 already contains the machinery root.
      // Reuse it instead of performing a separate root lookup.
      const machinery = allCategories.find((category) => category.slug === "machinery");
      if (!machinery) return [];
      const parentId =
        homeCategoryConfig.generation === 2 && homeCategoryConfig.parentId
          ? homeCategoryConfig.parentId
          : machinery.id;

      // Generation 1 is the machinery root's direct children, already present
      // in allCategories. Generation 2 may target a configured parent outside
      // the fetched catalog result, so retain the original scoped query there.
      const rows = parentId === machinery.id
        ? allCategories
            .filter((category) => category.parentId === parentId)
            .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "fa"))
            .slice(0, 12)
        : await withHomepageQueryDiagnostics("category.l1-children", () => getCachedL1Children(parentId));

      return rows.map((c) => ({
        id: c.id,
        name: c.name,
        nameEn: c.nameEn,
        slug: c.slug,
        icon: c.icon,
        imageUrl: c.imageUrl,
        description: c.description,
        listingCount: getCategoryListingCount(c.id),
      }));
    }, []),
    withHomepageFallback("brand.trusted", async () => {
      const [displayBrands, featuredBrands] = await Promise.all([
        withHomepageFallback("brand.display-ids", getCachedBrandDisplayIds, []),
        withHomepageFallback("brand.featured-ids", getCachedFeaturedBrandIds, []),
      ]);
      const explicitDisplayIds = new Set(displayBrands.map((d) => d.brandId));
      const ids = Array.from(new Set<string>([
        ...displayBrands.filter((d) => d.showOnHomepage).map((d) => d.brandId),
        // Legacy `featured` is a fallback only until an admin explicitly
        // configures that brand homepage visibility.
        ...featuredBrands.filter((b) => !explicitDisplayIds.has(b.id)).map((b) => b.id),
      ]));
      return ids.length ? await withHomepageFallback("brand.trusted-by-ids", () => getCachedTrustedBrands(ids), []) : [];
    }, []),
    withHomepageFallback("stats.active", () => getActiveStats({ listings: activeListings, brands: brandCount, categories: categoryCount }), []),
    heroCardListingIds.length > 0
      ? withHomepageFallback("listing.hero-cards", () => getCachedHeroCardHomepageRows(heroCardListingIds), [])
      : Promise.resolve([]),
    // Fetch only the verified-section variant selected by the admin setting.
    // This replaces two parallel listing reads with one read in the existing
    // dependent batch, preserving the same result and the same two-batch flow.
    withHomepageFallback("listing.verified-section", () => getCachedVerifiedHomepageRows(verifiedOnlyFlag), []),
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
    listingCount: getCategoryListingCount(c.id),
  }));


  const mapListing = (l: HomeListingRow) => ({
    id: l.id,
    slug: l.slug,
    title: l.title,
    shortDesc: l.shortDesc,
    description: l.description,
    brandName: l.brand?.name ?? null,
    price: l.price === null ? null : BigInt(l.price),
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
    publishedAt: l.publishedAt,
  });

  // The shared explicit listingSelect is validated against Prisma above. Narrow the
  // three Promise.all result arrays to that exact relation payload at this boundary.
  const featuredListings: FeaturedListing[] = (featuredRows as unknown as HomeListingRow[]).map(mapListing);
  const verifiedListings: FeaturedListing[] = (verifiedRows as unknown as HomeListingRow[]).map(mapListing);
  const latestAds: LatestAd[] = (latestRows as unknown as HomeListingRow[]).map(mapListing);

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
      <main className="homepage-root flex-1" style={getHomepageGlobalSpacingStyle(homepageLayoutSettings) as CSSProperties}>
        <HomepageMotionObserver />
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
                    <CtaSection
                      cmsConfig={cms}
                      trustIndicators={[
                        { value: "رایگان", label: "ثبت آگهی" },
                        { value: toFa(brandCount), label: "برند فعال" },
                        { value: toFa(activeListings), label: "آگهی منتشرشده" },
                      ]}
                    />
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