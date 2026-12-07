"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function AdminListingEditError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Keep the full diagnostic in the browser console without exposing
    // database details or internal exception text in the rendered page.
    console.error("[admin-listing-edit-boundary]", {
      digest: error.digest ?? null,
      message: error.message,
    });
  }, [error]);

  return (
    <main dir="rtl" className="flex min-h-[65vh] items-center justify-center bg-[#0b0b0b] px-5 py-16 text-white">
      <section role="alert" className="w-full max-w-xl rounded-3xl border border-red-500/20 bg-[#151515] p-8 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-red-400" />
        <h1 className="mt-5 text-xl font-black">بارگذاری ویرایش آگهی ناموفق بود</h1>
        <p className="mt-3 text-sm leading-7 text-white/55">
          خطا ثبت شد، اما اطلاعات داخلی سامانه در این صفحه نمایش داده نمی‌شود. دوباره تلاش کنید یا به فهرست آگهی‌ها برگردید.
        </p>
        {error.digest && (
          <p className="mt-5 rounded-xl border border-white/10 bg-black/30 px-3 py-2 font-mono text-xs text-white/45" dir="ltr">
            Error reference: {error.digest}
          </p>
        )}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => reset()} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F58220] px-5 text-sm font-bold text-white hover:bg-[#ff8c38]">
            <RefreshCw className="h-4 w-4" /> تلاش مجدد
          </button>
          <Link href="/admin/listings" className="inline-flex h-11 items-center rounded-xl border border-white/15 px-5 text-sm font-bold text-white/75 hover:bg-white/5">
            بازگشت به فهرست آگهی‌ها
          </Link>
        </div>
      </section>
    </main>
  );
}
