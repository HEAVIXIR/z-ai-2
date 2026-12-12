"use client";

import { useAdminNavigation } from "@/components/admin/AdminNavigationProvider";
import Link from "next/link";
import {
  Activity,
  ArrowDown,
  BookMarked,
  Brain,
  Building2,
  ClipboardCheck,
  FileText,
  Flag,
  FolderTree,
  Gavel,
  Handshake,
  HeartPulse,
  Loader2,
  Megaphone,
  PackageSearch,
  Settings,
  Sparkles,
  TrendingUp,
  Truck,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

const QUICK_LINK_ICONS: Record<string, LucideIcon> = {
  megaphone: Megaphone,
  wrench: Wrench,
  building: Building2,
  folderTree: FolderTree,
  flag: Flag,
  bookMarked: BookMarked,
  brain: Brain,
  sparkles: Sparkles,
  heartPulse: HeartPulse,
  trendingUp: TrendingUp,
  activity: Activity,
  users: Users,
  settings: Settings,
};

type QuickLink = {
  title: string;
  href: string;
  icon: keyof typeof QUICK_LINK_ICONS;
  color: string;
};

type Props = {
  quickLinks: QuickLink[];
};

const TRANSACTION_ICONS: Record<string, LucideIcon> = {
  "/admin/deal-rooms": Handshake,
  "/admin/inspections": ClipboardCheck,
  "/admin/transport": Truck,
  "/admin/offers": Users,
  "/admin/requests": PackageSearch,
  "/admin/rfq": FileText,
  "/admin/auctions": Gavel,
  "/admin/sell-in-7-days": Activity,
  "/admin/rejections": Flag,
};

export default function AdminQuickAccess({ quickLinks }: Props) {
  const { nav, loading, error } = useAdminNavigation();
  const transactionItems =
    nav?.groups.find((item) => item.key === "transactions")?.items ?? [];
  const dealItem = transactionItems.find((item) => item.href === "/admin/resources/deals");
  const sell7Item = transactionItems.find((item) => item.href === "/admin/sell-in-7-days");
  const otherTransactionItems = transactionItems.filter((item) => !["/admin/resources/deals", "/admin/sell-in-7-days"].includes(item.href));
  const loadingTransactions = loading;
  const navigationError = Boolean(error);

  return (
    <section aria-label="دسترسی سریع" className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-black text-zinc-900">دسترسی سریع</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {dealItem && (
          <Link
            href={dealItem.href}
            className="group flex min-h-24 flex-col items-center justify-center gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4 text-center transition hover:border-orange-400 hover:bg-orange-100"
          >
            <Handshake className="h-6 w-6 text-orange-600" />
            <span className="text-xs font-bold text-zinc-800 group-hover:text-orange-700">{dealItem.titleFa}</span>
          </Link>
        )}
        {sell7Item && (
          <Link
            href={sell7Item.href}
            className="group flex min-h-24 flex-col items-center justify-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center transition hover:border-emerald-400 hover:bg-emerald-100"
          >
            <Activity className="h-6 w-6 text-emerald-600" />
            <span className="text-xs font-bold text-zinc-800 group-hover:text-emerald-700">{sell7Item.titleFa}</span>
          </Link>
        )}
        {(loadingTransactions || navigationError || otherTransactionItems.length > 0) && (
          <details className="group col-span-2 overflow-hidden rounded-xl border border-orange-200 bg-orange-50/60">
            <summary className="flex min-h-24 cursor-pointer list-none items-center justify-center gap-3 p-4 text-center marker:hidden">
              <Handshake className="h-7 w-7 shrink-0 text-orange-600" />
              <span className="text-sm font-black text-zinc-800">ابزارهای معاملاتی</span>
              {loadingTransactions ? (
                <Loader2 className="h-4 w-4 animate-spin text-orange-600" />
              ) : (
                <ArrowDown className="h-4 w-4 text-orange-600 transition-transform group-open:rotate-180" />
              )}
            </summary>

            <div className="border-t border-orange-200 bg-white p-3">
              {navigationError ? (
                <p role="status" className="text-center text-xs text-rose-600">
                  زیرمنوی معاملات بارگذاری نشد؛ منوی اصلی کنترل پنل در دسترس است.
                </p>
              ) : loadingTransactions ? (
                <p className="text-center text-xs text-zinc-500">در حال دریافت دسترسی‌های مجاز…</p>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {otherTransactionItems.map((item) => {
                    const Icon = TRANSACTION_ICONS[item.href] ?? FolderTree;
                    return (
                      <Link
                        key={item.key || item.href}
                        href={item.href}
                        className="flex min-h-11 items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-right text-xs font-bold text-zinc-700 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
                      >
                        <Icon className="h-4 w-4 shrink-0 text-orange-600" />
                        <span>{item.titleFa}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </details>
        )}

        {quickLinks.map((item) => {
          const Icon = QUICK_LINK_ICONS[item.icon] ?? FolderTree;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex min-h-24 flex-col items-center justify-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-center transition hover:border-orange-400 hover:bg-orange-50"
            >
              <Icon className={`h-6 w-6 ${item.color}`} />
              <span className="text-xs font-bold text-zinc-700 group-hover:text-orange-700">
                {item.title}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
