/**
 * Canonical HEAVIX admin navigation definitions.
 * Shared by the idempotent DB seed and the read-only API fallback.
 */
type Item = { titleFa: string; href: string; permissionKey?: string; icon?: string };
type Group = { key: string; titleFa: string; icon: string; sortOrder: number; items: Item[] };
type Standalone = { key: string; titleFa: string; href: string; icon: string; sortOrder: number; permissionKey?: string };

// ── Groups (with children) ──────────────────────────────────
export const ADMIN_NAVIGATION_GROUPS: Group[] = [
  {
    key: 'home', titleFa: 'صفحه اصلی', icon: 'MonitorSmartphone', sortOrder: 1,
    items: [
      { titleFa: 'بخش‌های صفحه', href: '/admin/home', permissionKey: 'admin.homepage.manage' },
      { titleFa: 'چیدمان صفحه اصلی', href: '/admin/homepage-layout', permissionKey: 'admin.homepage.manage' },
      { titleFa: 'هیرو', href: '/admin/home/hero', permissionKey: 'admin.homepage.manage' },
      { titleFa: 'دسته‌بندی صفحه اصلی', href: '/admin/home/categories', permissionKey: 'admin.homepage.manage' },
      { titleFa: 'ماشین‌آلات تأییدشده', href: '/admin/home/verified-machines', permissionKey: 'admin.homepage.manage' },
      { titleFa: 'خدمات', href: '/admin/services', permissionKey: 'service.manage' },
      { titleFa: 'هدر', href: '/admin/home/header', permissionKey: 'admin.homepage.manage' },
      { titleFa: 'فوتر', href: '/admin/home/footer', permissionKey: 'admin.homepage.manage' },
      { titleFa: 'آمار سایت', href: '/admin/site-stats', permissionKey: 'admin.settings.manage' },
      { titleFa: 'منو', href: '/admin/menu', permissionKey: 'admin.navigation.manage' },
      { titleFa: 'کتابخانه رسانه', href: '/admin/media', permissionKey: 'media.manage' },
    ],
  },
  {
    key: 'taxonomy', titleFa: 'تاکسونومی', icon: 'FolderTree', sortOrder: 4,
    items: [
      { titleFa: 'هاب تاکسونومی', href: '/admin/taxonomy', permissionKey: 'taxonomy.read' },
      { titleFa: 'دسته‌ها', href: '/admin/categories', permissionKey: 'taxonomy.read' },
      { titleFa: 'محصولات', href: '/admin/products', permissionKey: 'product.read' },
      { titleFa: 'گراف سازگاری', href: '/admin/compatibility', permissionKey: 'taxonomy.read' },
      { titleFa: 'گراف دانش', href: '/admin/knowledge-graph', permissionKey: 'knowledge.read' },
      { titleFa: 'ویژگی‌ها', href: '/admin/taxonomy/attributes', permissionKey: 'taxonomy.read' },
      { titleFa: 'انواع معامله', href: '/admin/taxonomy/transactions', permissionKey: 'taxonomy.read' },
      { titleFa: 'انواع خدمت', href: '/admin/taxonomy/services', permissionKey: 'taxonomy.read' },
      { titleFa: 'صنایع کاربرد', href: '/admin/taxonomy/industries', permissionKey: 'taxonomy.read' },
      { titleFa: 'مکان‌ها', href: '/admin/taxonomy/locations', permissionKey: 'taxonomy.read' },
    ],
  },
  {
    key: 'market', titleFa: 'بازار و تحلیل', icon: 'Activity', sortOrder: 5,
    items: [
      { titleFa: 'تحلیل و آمار', href: '/admin/analytics', permissionKey: 'analytics.read' },
      { titleFa: 'هوش بازار', href: '/admin/market-intelligence', permissionKey: 'analytics.read' },
      { titleFa: 'نقشه حرارتی بازار', href: '/admin/market-heatmap', permissionKey: 'analytics.read' },
      { titleFa: 'هوش قیمتی', href: '/admin/price-intelligence', permissionKey: 'price.read' },
      { titleFa: 'موتور قیمت‌گذاری', href: '/admin/pricing', permissionKey: 'price.read' },
      { titleFa: 'موتور تقاضا', href: '/admin/demand-engine', permissionKey: 'analytics.read' },
      { titleFa: 'رادار فرصت‌ها', href: '/admin/opportunity-radar', permissionKey: 'analytics.read' },
      { titleFa: 'موتور فرصت‌ها', href: '/admin/opportunities', permissionKey: 'analytics.read' },
      { titleFa: 'تحلیل‌گر هوش مصنوعی', href: '/admin/ai-analyst', permissionKey: 'ai.execute' },
      { titleFa: 'سیگنال‌های تقاضا (هوش مصنوعی)', href: '/admin/demand-signals', permissionKey: 'analytics.read' },
      { titleFa: 'موتور مقایسه', href: '/admin/compare', permissionKey: 'analytics.read' },
      { titleFa: 'سلامت کاتالوگ', href: '/admin/catalog-health', permissionKey: 'taxonomy.read' },
    ],
  },
  {
    key: 'transactions', titleFa: 'معاملات', icon: 'Wallet', sortOrder: 6,
    items: [
      { titleFa: 'معاملات', href: '/admin/resources/deals', permissionKey: 'deal.read' },
      { titleFa: 'اتاق‌های معامله', href: '/admin/deal-rooms', permissionKey: 'deal.read' },
      { titleFa: 'کارشناسی', href: '/admin/inspections', permissionKey: 'inspection.read' },
      { titleFa: 'حمل‌ونقل', href: '/admin/transport', permissionKey: 'transport.read' },
      { titleFa: 'پیشنهادها', href: '/admin/offers', permissionKey: 'offer.read' },
      { titleFa: 'درخواست‌های خرید', href: '/admin/requests', permissionKey: 'request.read' },
      { titleFa: 'درخواست قیمت و تأمین', href: '/admin/rfq', permissionKey: 'rfq.read' },
      { titleFa: 'مزایده ماشین‌آلات', href: '/admin/auctions', permissionKey: 'auction.read' },
      { titleFa: 'فروش در ۷ روز', href: '/admin/sell-in-7-days', permissionKey: 'listing.read' },
      { titleFa: 'ردیابی آگهی', href: '/admin/rejections', permissionKey: 'listing.read' },
    ],
  },
  {
    key: 'content', titleFa: 'محتوا', icon: 'BookOpen', sortOrder: 7,
    items: [
      { titleFa: 'هویکس دانش', href: '/admin/articles', permissionKey: 'content.read' },
      { titleFa: 'پایه دانش', href: '/admin/knowledge', permissionKey: 'knowledge.read' },
      { titleFa: 'دیکشنری صنعتی', href: '/admin/dictionary', permissionKey: 'taxonomy.read' },
      { titleFa: 'جستجوهای داغ', href: '/admin/hot-searches', permissionKey: 'content.read' },
      { titleFa: 'سئو', href: '/admin/seo', permissionKey: 'seo.read' },
      { titleFa: 'ریلز شبکه‌های اجتماعی', href: '/admin/reels', permissionKey: 'media.manage' },
    ],
  },
  {
    key: 'moderation', titleFa: 'نظرات و نظارت', icon: 'ShieldAlert', sortOrder: 8,
    items: [
      { titleFa: 'مدیریت محتوا', href: '/admin/moderation', permissionKey: 'moderation.read' },
    ],
  },
  {
    key: 'system', titleFa: 'سیستم و هوش مصنوعی', icon: 'Brain', sortOrder: 11,
    items: [
      { titleFa: 'پرچم‌های ویژگی', href: '/admin/feature-flags', permissionKey: 'system.manage' },
      { titleFa: 'دروازه هوش مصنوعی', href: '/admin/ai-gateway', permissionKey: 'ai.manage' },
      { titleFa: 'بودجه هوش مصنوعی', href: '/admin/ai-budget', permissionKey: 'ai.manage' },
      { titleFa: 'ایجنت‌های هوش مصنوعی', href: '/admin/ai-agents', permissionKey: 'ai.manage' },
      { titleFa: 'موتور رشد', href: '/admin/growth-engine', permissionKey: 'system.manage' },
      { titleFa: 'فازهای راه‌اندازی', href: '/admin/launch-phases', permissionKey: 'system.manage' },
      { titleFa: 'اسکرپر هوش مصنوعی', href: '/admin/ai-scraper', permissionKey: 'ai.execute' },
      { titleFa: 'کارهای پس‌زمینه', href: '/admin/jobs', permissionKey: 'system.manage' },
    ],
  },
  // ── STEP 11.82: Store group — unified navigation for all store admin pages ──
  // Previously, only 3 of 15 store pages were in navigation (as scattered standalone
  // items). This group consolidates ALL store admin pages under a single "فروشگاه"
  // (Store) section, making the full store manageable from the admin sidebar.
  // sortOrder: 3.5 — placed between companies (sortOrder: 3) and taxonomy (sortOrder: 4).
  {
    key: 'store', titleFa: 'فروشگاه', icon: 'Package', sortOrder: 3.5,
    items: [
      { titleFa: 'داشبورد فروشگاه', href: '/admin/store', permissionKey: 'store.read' },
      { titleFa: 'قطعات', href: '/admin/store/parts', permissionKey: 'part.read' },
      { titleFa: 'برندها', href: '/admin/store/brands', permissionKey: 'brand.read' },
      { titleFa: 'مدل خودرو', href: '/admin/store/car-models', permissionKey: 'store.read' },
      { titleFa: 'دسته‌بندی', href: '/admin/store/categories', permissionKey: 'store.read' },
      { titleFa: 'موجودی', href: '/admin/store/inventory', permissionKey: 'inventory.read' },
      { titleFa: 'سفارشات', href: '/admin/store/orders', permissionKey: 'order.read' },
      { titleFa: 'پرداخت‌ها', href: '/admin/store/payments', permissionKey: 'payment.read' },
      { titleFa: 'مشتریان', href: '/admin/store/customers', permissionKey: 'store.read' },
      { titleFa: 'مکانیک‌ها', href: '/admin/store/mechanics', permissionKey: 'store.read' },
      { titleFa: 'تأمین‌کنندگان', href: '/admin/store/suppliers', permissionKey: 'store.read' },
      { titleFa: 'تأمین سازمانی', href: '/admin/resources/procurement', permissionKey: 'procurement.read' },
      { titleFa: 'اجاره‌ها', href: '/admin/resources/rentals', permissionKey: 'store.read' },
      { titleFa: 'ارائه‌دهندگان خدمات', href: '/admin/resources/services', permissionKey: 'store.read' },
      { titleFa: 'انبارها', href: '/admin/store/warehouses', permissionKey: 'store.read' },
      { titleFa: 'محموله‌ها', href: '/admin/store/shipments', permissionKey: 'shipping.read' },
      { titleFa: 'مرتجعات', href: '/admin/store/returns', permissionKey: 'returns.read' },
      { titleFa: 'ارز', href: '/admin/store/currency', permissionKey: 'store.read' },
      { titleFa: 'اسکرپر فروشگاه', href: '/admin/store/ai-scraper', permissionKey: 'ai.execute' },
    ],
  },
];

// ── Standalone items (no group) ─────────────────────────────
export const ADMIN_NAVIGATION_STANDALONES: Standalone[] = [
  { key: 'dashboard', titleFa: 'داشبورد', href: '/admin/dashboard', icon: 'LayoutDashboard', sortOrder: 0, permissionKey: 'admin.dashboard.read' },
  { key: 'listings', titleFa: 'آگهی‌ها', href: '/admin/listings', icon: 'Megaphone', sortOrder: 2, permissionKey: 'listing.read' },
  { key: 'companies', titleFa: 'شرکت‌ها', href: '/admin/companies', icon: 'Building2', sortOrder: 3, permissionKey: 'company.read' },
  { key: 'brand-center', titleFa: 'مدیریت برندها', href: '/admin/brands', icon: 'Building2', sortOrder: 4, permissionKey: 'brand.read' },
  { key: 'subscriptions', titleFa: 'اشتراک‌ها', href: '/admin/subscriptions', icon: 'Crown', sortOrder: 9, permissionKey: 'subscription.read' },
  { key: 'users', titleFa: 'کاربران', href: '/admin/users', icon: 'Users', sortOrder: 10, permissionKey: 'user.read' },
  { key: 'sellers', titleFa: 'فروشندگان', href: '/admin/sellers', icon: 'Store', sortOrder: 10.25, permissionKey: 'user.read' },
  { key: 'disputes', titleFa: 'اختلافات', href: '/admin/resources/disputes', icon: 'Gavel', sortOrder: 10.5, permissionKey: 'dispute.read' },
  { key: 'conversations', titleFa: 'مکالمات', href: '/admin/conversations', icon: 'MessagesSquare', sortOrder: 10.3, permissionKey: 'conversation.read' },
  // ── T-B: Marketplace Partials Completion — verification trust-center ──
  // Standalone page that lists ALL CompanyVerification rows (not embedded
  // in /admin/companies/[id]). Uses the canonical `company.verify` gate.
  { key: 'verifications', titleFa: 'تأییدها', href: '/admin/verifications', icon: 'BadgeCheck', sortOrder: 10.35, permissionKey: 'company.verify' },
  { key: 'matching', titleFa: 'تطابق', href: '/admin/matching', icon: 'Sparkles', sortOrder: 10.4, permissionKey: 'matching.read' },
  // ── Wave 2B: Matching Deep — results admin page ──
  // Standalone page that lists recent match-run AuditLog rows
  // (action='marketplace.matching.run' or 'matching.run').
  // Uses the canonical `matching.read` gate (the API route
  // /api/admin/matching/results enforces matching.read).
  { key: 'matching-results', titleFa: 'نتایج تطابق', href: '/admin/matching/results', icon: 'Target', sortOrder: 10.45, permissionKey: 'matching.read' },
  // ── T8: AI Control Plane — unified AI control plane hub ──
  // Standalone page that aggregates AIAgent + AIGatewayLog + AITaskPolicy +
  // AIBudget into one admin overview. Uses the canonical `ai.read` gate
  // (the API routes /api/admin/ai-* enforce ai.manage / ai.execute).
  { key: 'ai-control', titleFa: 'هوش مصنوعی', href: '/admin/ai', icon: 'Brain', sortOrder: 10.6, permissionKey: 'ai.read' },
  // ── T9: Analytics/Observability Control Plane — unified hub ──
  // Standalone page that aggregates business counts (users, listings,
  // orders, payments, deals, rfqs) + technical observability
  // (AIGatewayLog, AuditLog, process uptime, main+store DB health)
  // into one admin overview. Uses the canonical `analytics.read` gate
  // (the API routes /api/analytics/* + /api/admin/site-stats enforce
  // analytics.read / analytics.manage).
  { key: 'observability', titleFa: 'مشاهده‌پذیری', href: '/admin/observability', icon: 'Gauge', sortOrder: 10.7, permissionKey: 'analytics.read' },
  { key: 'audit-log', titleFa: 'لاگ ممیزی', href: '/admin/audit-log', icon: 'ShieldCheck', sortOrder: 12, permissionKey: 'audit.read' },
  { key: 'settings', titleFa: 'تنظیمات', href: '/admin/settings', icon: 'Settings', sortOrder: 13, permissionKey: 'system.manage' },

  // ── T-A: Store Domain Completion — store admin sub-pages ──
  // STEP 11.82: These 3 standalone items have been MOVED to the 'store' GROUP
  // above. They are commented out here to avoid duplicate navigation entries.
  // The seed is idempotent (upsert by key), so old items remain in DB but are
  // set to active=false by the seed's update logic if they're not in the array.
  // { key: 'store-inventory', titleFa: 'موجودی', href: '/admin/store/inventory', icon: 'Boxes', sortOrder: 14.1, permissionKey: 'inventory.read' },
  // { key: 'store-returns', titleFa: 'مرتجعات', href: '/admin/store/returns', icon: 'Undo2', sortOrder: 14.2, permissionKey: 'returns.read' },
  // { key: 'store-shipments', titleFa: 'محموله‌ها', href: '/admin/store/shipments', icon: 'Truck', sortOrder: 14.3, permissionKey: 'shipping.read' },
  // ── Wave 3A: Media Infrastructure — canonical media library ──
  // New canonical media library backed by src/lib/media-service.ts
  // (filesystem + sidecar JSON metadata). Differs from the legacy
  // /admin/media browser: stores alt text, entityType/entityId,
  // uploader id; supports per-asset delete via /api/admin/media/[id].
  // Uses the canonical `media.upload` gate (the API routes
  // /api/admin/media + /api/admin/media/[id] enforce media.upload /
  // media.manage). ADMIN gets them via the [...PERMISSIONS] spread.
  { key: 'media-library', titleFa: 'کتابخانه رسانه', href: '/admin/media-library', icon: 'Images', sortOrder: 14.5, permissionKey: 'media.upload' },
  // ── Phase 3-3C: Content Engine — canonical articles admin ──
  // Standalone nav entry pointing to the /admin/articles content
  // engine. Uses the canonical `content.manage` permission gate
  // (the API routes /api/admin/articles + /api/admin/articles/[id]
  // enforce content.manage; ADMIN gets it via the [...PERMISSIONS]
  // spread). Icon: FileText (added to AdminSidebarNav ICON_MAP).
  { key: 'articles', titleFa: 'مقالات', href: '/admin/articles', icon: 'FileText', sortOrder: 14.6, permissionKey: 'content.manage' },
];


/**
 * Build a permission-filtered canonical menu for the first server render.
 * The client provider may replace this with persisted DB customizations once
 * its API request completes; a failed client request never leaves the sidebar blank.
 */
export function buildCanonicalAdminNavigation(permissions: readonly string[]) {
  const allowed = new Set(permissions);
  const canSee = (permissionKey?: string | null) =>
    !permissionKey || allowed.has(permissionKey);

  const groups = ADMIN_NAVIGATION_GROUPS
    .map((group) => ({
      key: group.key,
      titleFa: group.titleFa,
      titleEn: group.key,
      icon: group.icon,
      sortOrder: group.sortOrder,
      items: group.items
        .map((item) => ({
          key: `${group.key}_${item.href.replace(/[^a-z0-9]/gi, "_")}`,
          titleFa: item.titleFa,
          titleEn: item.href,
          href: item.href,
          icon: item.icon ?? null,
          permissionKey: item.permissionKey ?? null,
        }))
        .filter((item) => canSee(item.permissionKey)),
    }))
    .filter((group) => group.items.length > 0)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const standalone = ADMIN_NAVIGATION_STANDALONES
    .filter((item) => canSee(item.permissionKey))
    .map((item) => ({
      key: item.key,
      titleFa: item.titleFa,
      titleEn: item.key,
      href: item.href,
      icon: item.icon,
      permissionKey: item.permissionKey ?? null,
    }));

  return {
    groups,
    standalone,
    mode: "rbac",
    source: "server-canonical-defaults",
  };
}
