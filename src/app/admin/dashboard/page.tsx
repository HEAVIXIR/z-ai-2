import Link from "next/link";
import AdminQuickAccess from "@/components/admin/AdminQuickAccess";
import {
  Activity,
  BookMarked,
  Brain,
  Building2,
  ClipboardList,
  Flag,
  FolderTree,
  Gavel,
  HeartPulse,
  Megaphone,
  Settings,
  Sparkles,
  TrendingUp,
  Users,
  Wrench,
} from "lucide-react";

export const dynamic = "force-dynamic";

/**
 * Keep the first authenticated Admin landing request independent from
 * database aggregation. Metrics belong in dedicated analytics/report pages;
 * this route must remain a cheap, reliable navigation entry point on Workers.
 *
 * Authorization is enforced by src/app/admin/layout.tsx.
 */
const quickLinks = [
  { title: "آگهی‌ها", href: "/admin/listings", icon: Megaphone, color: "text-orange-600" },
  { title: "درخواست‌های خرید و تأمین", href: "/admin/requests", icon: ClipboardList, color: "text-blue-600" },
  { title: "مزایده‌ها", href: "/admin/auctions", icon: Gavel, color: "text-amber-600" },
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

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-black text-zinc-900">مرکز فرماندهی</h1>
        <p className="mt-2 text-sm text-zinc-500">
          دسترسی مستقیم به بخش‌های مدیریتی هویکس
        </p>
      </header>

      <section
        aria-label="وضعیت داشبورد"
        className="rounded-2xl border border-zinc-200 bg-white p-4 text-sm leading-7 text-zinc-600"
      >
        برای جلوگیری از فشار غیرضروری بر Worker، آمار تجمیعی در صفحهٔ ورود مدیریت
        اجرا نمی‌شود. گزارش‌ها و آمار تفصیلی باید از بخش تحلیل و گزارش‌گیری باز شوند.
      </section>

      <AdminQuickAccess quickLinks={quickLinks} />

      <nav aria-label="دسترسی‌های اصلی بازار" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Link href="/admin/requests" className="rounded-2xl border border-zinc-200 bg-white p-4 font-bold text-zinc-800 transition hover:border-blue-300">
          مدیریت درخواست‌های خرید و تأمین
        </Link>
        <Link href="/admin/auctions" className="rounded-2xl border border-zinc-200 bg-white p-4 font-bold text-zinc-800 transition hover:border-amber-300">
          مدیریت مزایده‌ها
        </Link>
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
