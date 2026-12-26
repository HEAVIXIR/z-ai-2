"use client";

import { useEffect } from "react";

type DashboardErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function DashboardError({ error, reset }: DashboardErrorProps) {
  useEffect(() => {
    console.error("[admin-dashboard] snapshot failed", {
      name: error.name,
      digest: error.digest,
    });
  }, [error]);

  return (
    <section
      role="alert"
      className="mx-auto flex max-w-2xl flex-col items-center rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm"
    >
      <h2 className="text-lg font-black text-zinc-900">بارگذاری مرکز فرماندهی ناموفق بود</h2>
      <p className="mt-3 text-sm leading-7 text-zinc-600">
        دریافت آمار و فعالیت‌های مدیریتی موقتاً با مشکل روبه‌رو شد. اطلاعات عملیاتی شما تغییر نکرده است.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#F58220] px-6 text-sm font-bold text-white transition hover:bg-orange-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
      >
        تلاش مجدد
      </button>
    </section>
  );
}
