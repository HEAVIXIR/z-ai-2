"use client";

import { useState } from "react";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";

type BrandOption = { id: string; name: string };
type Mode = "all" | "count" | "selected";

export default function BrandBulkFeatureControl({
  totalBrands,
  brandOptions,
}: {
  totalBrands: number;
  brandOptions: BrandOption[];
}) {
  const [mode, setMode] = useState<Mode>("all");
  const [count, setCount] = useState("20");
  const [featured, setFeatured] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function apply() {
    if (busy) return;
    const parsedCount = Number(count);
    if (
      mode === "count" &&
      (!Number.isSafeInteger(parsedCount) || parsedCount < 0 || parsedCount > 10_000)
    ) {
      toast.error("تعداد باید عدد صحیح بین صفر تا ۱۰٬۰۰۰ باشد.");
      return;
    }
    if (mode === "selected" && selectedIds.length === 0) {
      toast.error("حداقل یک برند را انتخاب کنید.");
      return;
    }

    const scope =
      mode === "all"
        ? `تمام ${totalBrands.toLocaleString("fa-IR")} برند کاتالوگ`
        : mode === "count"
          ? featured
            ? `تعداد نهایی برندهای ویژه دقیقاً ${parsedCount.toLocaleString("fa-IR")} شود`
            : `${parsedCount.toLocaleString("fa-IR")} برند ویژه از فهرست خارج شوند`
          : `${selectedIds.length.toLocaleString("fa-IR")} برند انتخاب‌شده`;
    const action = featured ? "ویژه شوند" : "از حالت ویژه خارج شوند";
    if (
      !window.confirm(
        `آیا ${scope}؟ این تغییر فقط وضعیت «ویژه» را تغییر می‌دهد.`,
      )
    ) {
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/admin/taxonomy/brands/bulk-feature", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          count: mode === "count" ? parsedCount : undefined,
          ids: mode === "selected" ? selectedIds : undefined,
          featured,
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        const available =
          typeof payload?.available === "number"
            ? ` موجود: ${payload.available.toLocaleString("fa-IR")}.`
            : "";
        throw new Error((payload?.error ?? `HTTP ${response.status}`) + available);
      }

      const changed = Number(payload.data?.changed ?? 0);
      const finalFeatured = Number(payload.data?.featuredCount ?? 0);
      toast.success("عملیات ویژه‌سازی انجام شد", {
        description: `${changed.toLocaleString("fa-IR")} تغییر؛ ${finalFeatured.toLocaleString("fa-IR")} برند اکنون ویژه است.`,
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
        <p className="text-xs leading-5 text-zinc-600">
          موجودی کل: {totalBrands.toLocaleString("fa-IR")} برند. فقط فیلد ویژه تغییر می‌کند؛ وضعیت فعال و تأیید برندها دست‌نخورده می‌ماند.
        </p>
      </div>
      <label className="min-w-[145px] text-xs font-bold text-zinc-600">
        دامنه عملیات
        <select
          value={mode}
          onChange={(event) => setMode(event.target.value as Mode)}
          className="mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-white px-3"
          disabled={busy}
        >
          <option value="all">همهٔ برندها</option>
          <option value="count">تعداد مشخص</option>
          <option value="selected">انتخاب از صفحهٔ جاری</option>
        </select>
      </label>
      {mode === "selected" && (
        <details className="min-w-[220px] max-w-[360px] rounded-xl border border-zinc-200 bg-white p-2 text-xs">
          <summary className="cursor-pointer font-bold text-zinc-700">
            انتخاب برندها ({selectedIds.length.toLocaleString("fa-IR")} انتخاب)
          </summary>
          <div className="mt-2 max-h-40 space-y-1 overflow-y-auto">
            {brandOptions.map((brand) => (
              <label key={brand.id} className="flex items-center gap-2 rounded px-2 py-1 hover:bg-zinc-50">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(brand.id)}
                  onChange={(event) =>
                    setSelectedIds((previous) =>
                      event.target.checked
                        ? [...previous, brand.id]
                        : previous.filter((id) => id !== brand.id),
                    )
                  }
                  disabled={busy}
                />
                <span className="truncate">{brand.name}</span>
              </label>
            ))}
          </div>
        </details>
      )}
      {mode === "count" && (
        <label className="w-36 text-xs font-bold text-zinc-600">
          {featured ? "تعداد نهایی ویژه" : "تعداد برای لغو ویژه"}
          <input
            type="number"
            min={0}
            max={10_000}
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
