"use client";

import { useState } from "react";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";

export default function BrandBulkFeatureControl({ totalBrands }: { totalBrands: number }) {
  const [mode, setMode] = useState<"all" | "count">("all");
  const [count, setCount] = useState("20");
  const [featured, setFeatured] = useState(true);
  const [busy, setBusy] = useState(false);

  async function apply() {
    if (busy) return;
    const parsedCount = Number(count);
    if (mode === "count" && (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 10000)) {
      toast.error("تعداد باید بین ۱ تا ۱۰۰۰۰ باشد.");
      return;
    }

    const scope = mode === "all" ? `تمام ${totalBrands.toLocaleString("fa-IR")} برند کاتالوگ` : `حداکثر ${parsedCount.toLocaleString("fa-IR")} برند واجد شرایط`;
    const action = featured ? "ویژه شوند" : "از حالت ویژه خارج شوند";
    if (!window.confirm(`آیا ${scope} ${action}؟ این تغییر فقط وضعیت «ویژه» را تغییر می‌دهد.`)) return;

    setBusy(true);
    try {
      const res = await fetch("/api/admin/taxonomy/brands/bulk-feature", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, count: mode === "count" ? parsedCount : undefined, featured }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) throw new Error(json?.error || `HTTP ${res.status}`);
      const changed = Number(json.data?.changed ?? 0);
      toast.success("عملیات ویژه‌سازی انجام شد", {
        description: `${changed.toLocaleString("fa-IR")} برند تغییر کرد.`,
      });
      window.location.reload();
    } catch (error) {
      toast.error("عملیات انجام نشد", {
        description: error instanceof Error ? error.message : "خطای نامشخص",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-wrap items-end gap-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
      <div className="min-w-[180px] flex-1">
        <p className="mb-1 flex items-center gap-2 text-sm font-black text-zinc-800">
          <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
          ویژه‌سازی گروهی برندها
        </p>
        <p className="text-xs leading-5 text-zinc-600">موجودی کل: {totalBrands.toLocaleString("fa-IR")} برند. فقط فیلد ویژه تغییر می‌کند؛ وضعیت فعال و تأیید برندها دست‌نخورده می‌ماند.</p>
      </div>
      <label className="min-w-[145px] text-xs font-bold text-zinc-600">
        دامنه عملیات
        <select
          value={mode}
          onChange={(event) => setMode(event.target.value as "all" | "count")}
          className="mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-white px-3"
          disabled={busy}
        >
          <option value="all">همهٔ برندها</option>
          <option value="count">تعداد مشخص</option>
        </select>
      </label>
      {mode === "count" && (
        <label className="w-32 text-xs font-bold text-zinc-600">
          تعداد
          <input
            type="number"
            min={1}
            max={10000}
            step={1}
            value={count}
            onChange={(event) => setCount(event.target.value)}
            className="mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-white px-3"
            disabled={busy}
          />
        </label>
      )}
      <label className="min-w-[150px] text-xs font-bold text-zinc-600">
        وضعیت ویژه
        <select
          value={featured ? "true" : "false"}
          onChange={(event) => setFeatured(event.target.value === "true")}
          className="mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-white px-3"
          disabled={busy}
        >
          <option value="true">ویژه کردن</option>
          <option value="false">برداشتن ویژه</option>
        </select>
      </label>
      <button
        type="button"
        onClick={apply}
        disabled={busy}
        className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#F58220] px-5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Star className="h-4 w-4" />}
        {busy ? "در حال اجرا…" : "اجرای عملیات"}
      </button>
    </section>
  );
}
