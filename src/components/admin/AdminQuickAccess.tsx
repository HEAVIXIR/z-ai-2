"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowDown,
  BookOpen,
  ClipboardCheck,
  FileText,
  Flag,
  FolderTree,
  Gavel,
  Handshake,
  Loader2,
  PackageSearch,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";

type QuickLink = {
  title: string;
  href: string;
  icon: LucideIcon;
  color: string;
};

type NavigationItem = {
  key: string;
  titleFa: string;
  href: string;
  icon?: string | null;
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
  const [transactionItems, setTransactionItems] = useState<NavigationItem[]>([]);
  const [loadingTransactions, setLoadingTransactions] = useState(true);
  const [navigationError, setNavigationError] = useState(false);

  useEffect(() => {
    let active = true;

    fetch("/api/admin/navigation", { credentials: "include" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((payload) => {
        if (!active) return;
        if (!payload?.ok || !Array.isArray(payload?.data?.groups)) {
          throw new Error("Invalid navigation response");
        }
        const group = payload.data.groups.find(
          (item: { key?: string }) => item.key === "transactions",
        );
        setTransactionItems(Array.isArray(group?.items) ? group.items : []);
      })
      .catch(() => {
        if (active) setNavigationError(true);
      })
      .finally(() => {
        if (active) setLoadingTransactions(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-black text-zinc-900">دسترسی سریع</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {(loadingTransactions || navigationError || transactionItems.length > 0) && (
          <details className="group col-span-2 overflow-hidden rounded-xl border border-orange-200 bg-orange-50/60">
            <summary className="flex min-h-24 cursor-pointer list-none items-center justify-center gap-3 p-4 text-center marker:hidden">
              <Handshake className="h-7 w-7 shrink-0 text-orange-600" />
              <span className="text-sm font-black text-zinc-800">معاملات</span>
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
                  {transactionItems.map((item) => {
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

        {quickLinks.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group flex min-h-24 flex-col items-center justify-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-center transition hover:border-orange-400 hover:bg-orange-50"
          >
            <item.icon className={`h-6 w-6 ${item.color}`} />
            <span className="text-xs font-bold text-zinc-700 group-hover:text-orange-700">
              {item.title}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
