import Link from "next/link";
import { unstable_cache } from "next/cache";
import { toFa } from "@/lib/format";
import AdminQuickAccess from "@/components/admin/AdminQuickAccess";
import { getAdminDashboardSnapshot } from "@/lib/admin/dashboard-snapshot";
import {
  Activity,
  BookMarked,
  Brain,
  Building2,
  Flag,
  FolderTree,
  HeartPulse,
  Megaphone,
  Settings,
  Sparkles,
  TrendingUp,
  Users,
  Wrench,
} from "lucide-react";

export const dynamic = "force-dynamic";

// Admin-wide aggregates are identical for every authorized administrator.
// Cache the already-bounded one-query snapshot briefly to reduce repeat DB work.
const getCachedAdminDashboardSnapshot = unstable_cache(
  getAdminDashboardSnapshot,
  ["admin-dashboard-snapshot-v3"],
  { revalidate: 30 },
);

/**
 * The dashboard uses one bounded PostgreSQL snapshot instead of issuing
 * separate Prisma aggregate/count queries. Transaction destinations remain
 * exclusively in the permission-filtered Transactions quick-access group.
 *
 * Authorization is enforced by src/app/admin/layout.tsx.
 */
const quickLinks = [
  { title: "آگهی‌ها", href: "/admin/listings", icon: Megaphone, color: "text-orange-600" },
  { title: "خدمات", href: "/admin/services", icon: Wrench, color: "text-emerald-600" },
  { title: "برندها", href: "/admin/brands", icon: Building2, color: "text-violet-600" },
  { title: "دسته‌بندی‌ها", href: "/admin/categories", icon: FolderTree, color: "text-blue-600" },
  { title: "پرچم‌های ویژگی", href: "/admin/feature-flags", icon: Flag, color: "text-orange-600" },
  { title: "دیکشنری صنعتی", href: "/admin/dictionary", icon: BookMarked, color: "text-indigo-600" },
  { title: "دروازه هوش مصنوعی", href: "/admin/ai-gateway", icon: Brain, color: "text-rose-600" },
  { title: "تحلیل‌گر بازار", href: "/admin/ai-analyst", icon: Sparkles, color: "text-fuchsia-600" },
  { title: "سلامت کاتالوگ", href: "/admin/catalog-health", icon: HeartPulse, color: "text-red-600" },
  { title: "موتور رشد", href: "/admin/growth-engine", icon: TrendingUp, color: "text-emerald-600" },
  { title: "فازهای راه‌اندازی", href: "/admin/launch-phases", icon: Activity, color: "text-blue-600" },
  { title: "کاربران", href: "/admin/users", icon: Users, color: "text-zinc-600" },
  { title: "مقالات", href: "/admin/articles", icon: BookMarked, color: "text-purple-600" },
  { title: "تنظیمات", href: "/admin/settings", icon: Settings, color: "text-zinc-600" },
];

export default async function DashboardPage() {
  const snapshot = await getCachedAdminDashboardSnapshot();
  const liveStats = [
    { label: "کل آگهی‌ها", value: snapshot.totalListings, href: "/admin/listings" },
    { label: "منتشرشده", value: snapshot.publishedListings, href: "/admin/listings?status=PUBLISHED" },
    { label: "آگهی ویژه فعال", value: snapshot.featuredListings, href: "/admin/listings?status=PUBLISHED&featured=true" },
    { label: "کل برندها", value: snapshot.totalBrands, href: "/admin/taxonomy/brands" },
    { label: "دسته‌های ریشه", value: snapshot.totalCategories, href: "/admin/categories" },
    { label: "بازدید ثبت‌شده", value: snapshot.totalViews._sum.viewCount, href: "/admin/listings?sort=viewCount" },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-black text-zinc-900">مرکز فرماندهی</h1>
        <p className="mt-2 text-sm text-zinc-500">
          دسترسی مستقیم به بخش‌های مدیریتی هویکس
        </p>
      </header>

      <section aria-label="آمار سامانه" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-3">
        {liveStats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="rounded-2xl border border-zinc-200 bg-white p-4 transition hover:border-orange-300 hover:bg-orange-50/40">
            <div className="text-xs font-bold text-zinc-500">{stat.label}</div>
            <div className="mt-2 text-2xl font-black tabular-nums text-zinc-900">{toFa(stat.value.toLocaleString("en-US"))}</div>
          </Link>
        ))}
      </section>

      <section aria-label="فعالیت‌های اخیر" className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <h2 className="font-bold text-zinc-900">آخرین آگهی‌ها</h2>
          <ul className="mt-3 space-y-2">
            {snapshot.recentListings.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                <Link href="/admin/listings" className="min-w-0 truncate text-zinc-700 hover:text-orange-600">{item.title}</Link>
                <span className="shrink-0 text-xs text-zinc-400">{toFa(item.viewCount)}</span>
              </li>
            ))}
            {snapshot.recentListings.length === 0 && <li className="text-sm text-zinc-400">موردی ثبت نشده است.</li>}
          </ul>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <h2 className="font-bold text-zinc-900">آخرین درخواست‌های خرید و تأمین</h2>
          <ul className="mt-3 space-y-2">
            {snapshot.recentRequests.map((item) => (
              <li key={item.id} className="text-sm">
                <Link href={`/requests/${item.id}`} className="block truncate text-zinc-700 hover:text-orange-600">{item.title}</Link>
              </li>
            ))}
            {snapshot.recentRequests.length === 0 && <li className="text-sm text-zinc-400">درخواستی ثبت نشده است.</li>}
          </ul>
        </div>
      </section>

      <AdminQuickAccess quickLinks={quickLinks} />

      <nav aria-label="دسترسی‌های مدیریتی" className="grid gap-3 sm:grid-cols-2">
        <Link href="/admin/services" className="rounded-2xl border border-zinc-200 bg-white p-4 font-bold text-zinc-800 transition hover:border-emerald-300">
          مدیریت خدمات
        </Link>
        <Link href="/admin/analytics" className="rounded-2xl border border-zinc-200 bg-white p-4 font-bold text-zinc-800 transition hover:border-violet-300">
          تحلیل و گزارش‌گیری
        </Link>
      </nav>
    </div>
  );
}
