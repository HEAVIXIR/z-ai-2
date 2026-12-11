"use client";

import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";

const FIELDS = [
  ["homepageSectionPaddingTopDesktop", "بالا", "دسکتاپ"],
  ["homepageSectionPaddingBottomDesktop", "پایین", "دسکتاپ"],
  ["homepageSectionPaddingTopTablet", "بالا", "تبلت"],
  ["homepageSectionPaddingBottomTablet", "پایین", "تبلت"],
  ["homepageSectionPaddingTopMobile", "بالا", "موبایل"],
  ["homepageSectionPaddingBottomMobile", "پایین", "موبایل"],
] as const;

type Settings = Record<(typeof FIELDS)[number][0], number | null>;

const EMPTY: Settings = {
  homepageSectionPaddingTopDesktop: null,
  homepageSectionPaddingBottomDesktop: null,
  homepageSectionPaddingTopTablet: null,
  homepageSectionPaddingBottomTablet: null,
  homepageSectionPaddingTopMobile: null,
  homepageSectionPaddingBottomMobile: null,
};

export default function HomepageGlobalSpacingControls() {
  const [values, setValues] = useState<Settings>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/homepage-layout-settings", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("تنظیمات فاصله‌گذاری بارگذاری نشد.");
        const payload = await response.json();
        if (active && payload.data) setValues({ ...EMPTY, ...payload.data });
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "خطا در بارگذاری");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const save = async () => {
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const response = await fetch("/api/admin/homepage-layout-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "ذخیره تنظیمات ناموفق بود.");
      setValues({ ...EMPTY, ...payload.data });
      setSuccess(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ذخیره تنظیمات ناموفق بود.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-black text-zinc-900">فاصله عمومی سکشن‌ها</h2>
          <p className="mt-1 text-xs text-zinc-500">مقادیر بر حسب rem؛ کمترین حالت ۰ است. گام تغییر ۰٫۲۵ و حداکثر ۱۶ rem.</p>
        </div>
        <button type="button" onClick={save} disabled={loading || saving} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#F58220] px-4 text-sm font-bold text-white disabled:opacity-50">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          ذخیره فاصله‌ها
        </button>
      </div>
      {loading ? <p className="text-sm text-zinc-500">در حال بارگذاری…</p> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FIELDS.map(([key, side, breakpoint]) => (
            <label key={key} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-100 p-3 text-sm">
              <span className="font-medium text-zinc-700">{breakpoint} · فاصله {side}</span>
              <span className="flex items-center gap-2">
                <input
                  aria-label={`${breakpoint} ${side}`}
                  type="number"
                  min="0"
                  max="16"
                  step="0.25"
                  value={values[key] ?? ""}
                  onChange={(event) => {
                    const raw = event.target.value;
                    setValues((current) => ({ ...current, [key]: raw === "" ? null : Number(raw) }));
                  }}
                  className="w-24 rounded-lg border border-zinc-200 px-2 py-1.5 text-left tabular-nums"
                />
                <span className="text-xs text-zinc-400">rem</span>
              </span>
            </label>
          ))}
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      {success && <p role="status" className="mt-3 text-sm text-emerald-700">تنظیمات فاصله‌گذاری ذخیره شد.</p>}
    </section>
  );
}
