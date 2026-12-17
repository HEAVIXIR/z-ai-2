"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, ArrowRight } from "lucide-react";

export default function ListingEditError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[seller-listing-edit] page failed to load", {
      message: error.message,
      digest: error.digest,
    });
  }, [error]);

  return (
    <main dir="rtl" className="flex min-h-[60vh] items-center justify-center bg-zinc-100 px-4 py-12 text-zinc-900">
      <section className="w-full max-w-lg rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold">بارگذاری صفحهٔ ویرایش ناموفق بود</h1>
        <p className="mt-2 text-sm leading-7 text-zinc-600">
          اطلاعات آگهی تغییر نکرده است. می‌توانید بارگذاری صفحه را دوباره امتحان کنید یا به فهرست آگهی‌های خود برگردید.
        </p>
        {error.digest && <p className="mt-3 text-xs text-zinc-400">کد پیگیری خطا: {error.digest}</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          <button onClick={() => reset()} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600">
            <RefreshCw className="h-4 w-4" /> تلاش مجدد
          </button>
          <Link href="/dashboard/listings" className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm hover:bg-zinc-50">
            <ArrowRight className="h-4 w-4" /> بازگشت به آگهی‌ها
          </Link>
        </div>
      </section>
    </main>
  );
}
