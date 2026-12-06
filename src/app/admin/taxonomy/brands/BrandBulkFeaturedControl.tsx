"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Star, CheckCircle2, AlertCircle } from "lucide-react";

type Mode = "all" | "count";

export default function BrandBulkFeaturedControl() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("all");
  const [count, setCount] = useState("50");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (busy) return;
    const parsedCount = Number(count);
    if (
      mode === "count" &&
      (!Number.isSafeInteger(parsedCount) || parsedCount < 0 || parsedCount > 10_000)
    ) {
      setError("تعداد باید عدد صحیح بین صفر تا ۱۰٬۰۰۰ باشد.");
      setMessage(null);
      return;
    }

    const confirmation =
      mode === "all"
        ? "تمام برندهای فعال و قابل‌نمایش ویژه شوند؟"
        : `تعداد نهایی برندهای ویژه دقیقاً ${parsedCount} عدد شود؟ وضعیت ویژه‌بودن فعلی برندهای قابل‌نمایش بازنویسی خواهد شد.`;
    if (!window.confirm(confirmation)) return;

    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/taxonomy/brands/bulk-featured", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(
          mode === "all"
            ? { mode: "all" }
            : { mode: "count", count: parsedCount },
        ),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        const eligible =
          typeof payload?.eligibleCount === "number"
            ? ` تعداد برندهای قابل‌نمایش: ${payload.eligibleCount}.`
            : "";
        throw new Error((payload?.error ?? "عملیات ناموفق بود.") + eligible);
      }

      const result = payload.data as {
        eligibleCount: number;
        featuredCount: number;
        mode: Mode;
      };
      setMessage(
        `انجام شد؛ ${result.featuredCount.toLocaleString("fa-IR")} برند از ${result.eligibleCount.toLocaleString("fa-IR")} برند قابل‌نمایش اکنون ویژه هستند.`,
      );
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "خطای نامشخص");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-[220px]">
          <h2 className="flex items-center gap-2 text-sm font-black text-zinc-900">
            <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
            ویژه‌سازی سریع برندها
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-6 text-zinc-600">
            می‌توانید همه برندهای فعال و قابل‌نمایش را ویژه کنید یا تعداد نهایی
            برندهای ویژه را دقیقاً تعیین کنید. در حالت تعداد مشخص، انتخاب بر اساس
            ترتیب اولویت و سپس نام برند انجام می‌شود.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex items-center gap-2 text-xs font-bold text-zinc-700">
            <input
              type="radio"
              name="brand-featured-mode"
              value="all"
              checked={mode === "all"}
              onChange={() => setMode("all")}
              disabled={busy}
            />
            همه برندهای قابل‌نمایش
          </label>
          <label className="flex items-center gap-2 text-xs font-bold text-zinc-700">
            <input
              type="radio"
              name="brand-featured-mode"
              value="count"
              checked={mode === "count"}
              onChange={() => setMode("count")}
              disabled={busy}
            />
            تعداد مشخص
          </label>
          {mode === "count" && (
            <label className="flex flex-col gap-1 text-[11px] font-bold text-zinc-600">
              تعداد نهایی
              <input
                type="number"
                min={0}
                max={10_000}
                step={1}
                value={count}
                onChange={(event) => setCount(event.target.value)}
                disabled={busy}
                className="h-10 w-28 rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-amber-500"
              />
            </label>
          )}
          <button
            type="button"
            onClick={submit}
            disabled={busy}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#F58220] px-4 text-xs font-black text-white transition hover:bg-[#e87512] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Star className="h-4 w-4" />
            )}
            اجرای ویژه‌سازی
          </button>
        </div>
      </div>

      {message && (
        <p role="status" className="mt-3 flex items-center gap-2 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 flex items-center gap-2 text-xs font-bold text-red-700">
          <AlertCircle className="h-4 w-4" />
          {error}
        </p>
      )}
    </section>
  );
}
