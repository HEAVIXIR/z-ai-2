/**
 * HEAVIX — STEP 15-B.5.4-C.3: Cached Homepage Queries
 *
 * Per-query unstable_cache wrappers for T1 (TTL=3600s), T2 (TTL=300s), and
 * public T3 listing cards (TTL=30s) with mutation-tag invalidation. The T3
 * page-local wrappers live in src/app/page.tsx beside the shared typed select.
 *
 * Semantic equivalence: each cached function performs the EXACT same Prisma query
 * as the inline code it replaces — same predicate, same ordering, same select/include.
 * The only difference: the result is cached with TTL + tag-based invalidation.
 *
 * force-dynamic on the page is RETAINED — unstable_cache works at the data level,
 * independent of the page's dynamic setting. T3 freshness is bounded to 30 seconds and listing writes invalidate the shared tag.
 */

import { unstable_cache } from 'next/cache';
import { db } from '@/lib/db';
import { SUPPLY_LISTING_TYPES } from '@/lib/transaction-type-routing';
import { HOMEPAGE_CACHE_TAGS } from '@/lib/homepage-cache-tags';
import { PUBLIC_HOME_LISTING_FILTER } from '@/lib/homepage-listing-visibility';
import { serializeHomepageRequestForCache } from '@/lib/homepage-request-cache-serialization';

// ═══════════════════════════════════════════════════════════════
// T1 QUERIES (TTL=3600s, nearly-constant data)
// ═══════════════════════════════════════════════════════════════

// Q3: homeCategoryConfig.findUnique({ where: { id: "main" } })
export const getCachedHomeCategoryConfig = unstable_cache(
  async () => {
    return db.homeCategoryConfig.findUnique({ where: { id: 'main' } });
  },
  ['homeCategoryConfig', 'main'],
  { revalidate: 3600, tags: [HOMEPAGE_CACHE_TAGS.catConfig] },
);

// Q4: siteSettings.findUnique({ where: { id: "main" } })
export const getCachedSiteSettings = unstable_cache(
  async () => {
    return db.siteSettings.findUnique({ where: { id: 'main' } });
  },
  ['siteSettings', 'main'],
  { revalidate: 3600, tags: [HOMEPAGE_CACHE_TAGS.settings] },
);

// Q14: article.findMany({ where: { status: "PUBLISHED" }, orderBy: publishedAt DESC NULLS LAST, take: 4, select: ... })
export const getCachedArticles = unstable_cache(
  async () => {
    return db.article.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { publishedAt: { sort: 'desc', nulls: 'last' } },
      take: 4,
      select: { id: true, slug: true, title: true, excerpt: true, category: true, coverImage: true, viewCount: true },
    });
  },
  ['article', 'published', '4'],
  { revalidate: 3600, tags: [HOMEPAGE_CACHE_TAGS.articles] },
);

// Q15: hotSearch.findMany({ where: { active: true }, orderBy: sortOrder ASC, take: 9 })
export const getCachedHotSearches = unstable_cache(
  async () => {
    return db.hotSearch.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
      take: 9,
    });
  },
  ['hotSearch', 'active', '9'],
  { revalidate: 3600, tags: [HOMEPAGE_CACHE_TAGS.hotSearches] },
);

// Q16: homePageSection.findMany({ orderBy: order ASC })
// Keep inactive rows: mergeHomepageSections needs them to preserve admin-disabled sections.
export const getCachedHomePageSections = unstable_cache(
  async () => {
    return db.homePageSection.findMany({
      orderBy: { order: 'asc' },
    });
  },
  ['homePageSection', 'active'],
  { revalidate: 3600, tags: [HOMEPAGE_CACHE_TAGS.sections] },
);

// Q17: heroConfig.findUnique({ where: { id: "main" } })
export const getCachedHeroConfig = unstable_cache(
  async () => {
    return db.heroConfig.findUnique({ where: { id: 'main' } });
  },
  ['heroConfig', 'main'],
  { revalidate: 3600, tags: [HOMEPAGE_CACHE_TAGS.hero] },
);

export const getCachedHomepageLayoutSettings = unstable_cache(
  async () => db.homepageLayoutSettings.findUnique({ where: { id: "main" } }),
  ["homepageLayoutSettings", "main"],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.layoutSettings] },
);

// ═══════════════════════════════════════════════════════════════
// T2 QUERIES (TTL=300s, semi-dynamic data)
// ═══════════════════════════════════════════════════════════════

// Q1: brand.findMany({ where: { active: true }, orderBy: [featured DESC, sortOrder ASC, name ASC], include: _count.listings, take: 20 })
export const getCachedTopBrands = unstable_cache(
  async () => {
    return db.brand.findMany({
      where: { active: true, status: "ACTIVE" },
      orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { listings: { where: { status: 'PUBLISHED' } } } } },
      take: 20,
    });
  },
  ['brand', 'topBrands', '20'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.brands] },
);

// Q2: category.findMany({ where: { active: true, layer: "CATALOG" }, orderBy: sortOrder ASC, include: _count.listings })
export const getCachedCatalogCategories = unstable_cache(
  async () => {
    return db.category.findMany({
      where: { active: true, layer: 'CATALOG' },
      orderBy: [{ sortOrder: 'asc' }],
      include: { _count: { select: { listings: { where: { status: 'PUBLISHED' } } } } },
    });
  },
  ['category', 'catalog'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.categories] },
);

// Q9: brand.count({ where: { active: true } })
export const getCachedBrandCount = unstable_cache(
  async () => {
    return db.brand.count({ where: { active: true, status: "ACTIVE" } });
  },
  ['brand', 'count', 'active'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.brands] },
);

// T2: aggregate counts are safe to cache independently of fresh listing cards.
// Listing mutations invalidate home:listings; the card queries remain T3/fresh.
export const getCachedListingStats = unstable_cache(
  async () => {
    return db.listing.groupBy({
      by: ['featured'],
      where: { ...PUBLIC_HOME_LISTING_FILTER, status: 'PUBLISHED', listingType: { in: [...SUPPLY_LISTING_TYPES] } },
      _count: { _all: true },
    });
  },
  ['listing', 'stats', 'published-supply'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.listings] },
);

// Public market demand feed: mirror listWanted's publication/expiry rules and
// select only fields safe for the public homepage (never requester contact/admin data).
export const getCachedActiveRequests = unstable_cache(
  async () => {
    const now = new Date();
    const rows = await db.buyRequest.findMany({
      where: {
        status: "ACTIVE",
        publishedAt: { lte: now },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: [
        { verified: "desc" },
        { publishedAt: { sort: "desc", nulls: "last" } },
        { createdAt: "desc" },
      ],
      take: 6,
      select: {
        id: true,
        title: true,
        description: true,
        category: true,
        brandPref: true,
        transaction: true,
        intent: true,
        quantity: true,
        modelName: true,
        budgetMin: true,
        budgetMax: true,
        city: true,
        province: true,
        deadline: true,
        verified: true,
        publishedAt: true,
        categoryRef: { select: { name: true } },
        brandRef: { select: { name: true } },
        modelRef: { select: { name: true } },
        serviceTypeRef: { select: { nameFa: true } },
        images: {
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          take: 1,
          select: { url: true, alt: true },
        },
      },
    });
    return rows.map((request) => serializeHomepageRequestForCache(request));
  },
  ["buyRequest", "public-market-requests", "6", "v2"],
  { revalidate: 60, tags: [HOMEPAGE_CACHE_TAGS.requests] },
);

// Q18: category.findFirst({ where: { slug: "machinery", active: true }, select: { id: true } })
export const getCachedMachineryRoot = unstable_cache(
  async () => {
    return db.category.findFirst({
      where: { slug: 'machinery', active: true },
      select: { id: true },
    });
  },
  ['category', 'machinery'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.categories] },
);

// Q19: category.findMany({ where: { parentId: <dynamic>, active: true }, orderBy: [sortOrder ASC, name ASC], take: 12, include: _count.listings })
// parentId is DYNAMIC — included in keyParts for cache key differentiation
export const getCachedL1Children = unstable_cache(
  async (parentId: string) => {
    return db.category.findMany({
      where: { parentId, active: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      take: 12,
      include: { _count: { select: { listings: { where: { status: 'PUBLISHED' } } } } },
    });
  },
  ['category', 'l1children'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.categories] },
);

// Q20a: brandDisplay.findMany({ where: { showOnHomepage: true }, select: { brandId: true } })
export const getCachedBrandDisplayIds = unstable_cache(
  async () => {
    return db.brandDisplay.findMany({
      select: { brandId: true, showOnHomepage: true },
    });
  },
  ['brandDisplay', 'showOnHomepage'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.brands] },
);

// Q20b: brand.findMany({ where: { featured: true, active: true }, select: { id: true } })
export const getCachedFeaturedBrandIds = unstable_cache(
  async () => {
    return db.brand.findMany({
      where: { featured: true, active: true },
      select: { id: true },
    });
  },
  ['brand', 'featured', 'ids'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.brands] },
);

// Q20c: brand.findMany({ where: { id: { in: <dynamic> }, active: true }, orderBy: [...], take: 20, include: _count.listings })
// ids is DYNAMIC — included in keyParts via the argument
export const getCachedTrustedBrands = unstable_cache(
  async (ids: string[]) => {
    if (ids.length === 0) return [];
    return db.brand.findMany({
      where: { id: { in: ids }, active: true, status: "ACTIVE" },
      orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { name: 'asc' }],
      take: 20,
      include: { _count: { select: { listings: { where: { status: 'PUBLISHED' } } } } },
    });
  },
  ['brand', 'trustedByIds'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.brands] },
);

// Q20d: siteStat.findMany({ where: { active: true }, orderBy: [sortOrder ASC, createdAt ASC] })
export const getCachedSiteStats = unstable_cache(
  async () => {
    return db.siteStat.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  },
  ['siteStat', 'active'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.stats] },
);

// Q23: category.count({ where: { parentId: null, active: true } })
export const getCachedCategoryCount = unstable_cache(
  async () => {
    return db.category.count({ where: { parentId: null, active: true } });
  },
  ['category', 'count', 'rootActive'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.categories] },
);

// Homepage KPI: count every active category, not only root categories.
export const getCachedActiveCategoryCount = unstable_cache(
  async () => {
    return db.category.count({ where: { active: true } });
  },
  ['category', 'count', 'allActive'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.categories] },
);

// Q24: province.count()
export const getCachedProvinceCount = unstable_cache(
  async () => {
    return db.province.count();
  },
  ['province', 'count'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.stats] },
);

// Cached metric counts for site-stats — eliminates N+1 when admin
// configures non-default stat metrics (models, companies, users, etc.)
// These were previously un-cached db.<model>.count() calls that fired
// a fresh PPG round-trip for every configured stat row on every request.
export const getCachedModelsCount = unstable_cache(
  async () => db.productModel.count(),
  ['productModel', 'count'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.stats] },
);

export const getCachedCompaniesCount = unstable_cache(
  async () => db.company.count(),
  ['company', 'count'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.stats] },
);

export const getCachedUsersCount = unstable_cache(
  async () => db.user.count(),
  ['user', 'count'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.stats] },
);

export const getCachedActiveAuctionsCount = unstable_cache(
  async () => db.auction.count({ where: { status: 'LIVE' } }),
  ['auction', 'count', 'live'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.stats] },
);

export const getCachedOpenRfqCount = unstable_cache(
  async () => db.rFQ.count({ where: { status: 'OPEN' } }),
  ['rfq', 'count', 'open'],
  { revalidate: 300, tags: [HOMEPAGE_CACHE_TAGS.stats] },
);

// ═══════════════════════════════════════════════════════════════
// T3 public listing cards use a short 30-second shared cache in page.tsx.
// The cache is invalidated by home:listings on listing mutations. No full-page
// ISR is enabled, so personalized/session-sensitive rendering is unaffected.
// ═══════════════════════════════════════════════════════════════
