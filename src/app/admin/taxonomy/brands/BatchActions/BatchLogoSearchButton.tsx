"use client";

import { useRef, useState } from "react";
import {
  Sparkles, Loader2, X, CheckCircle2, AlertCircle, Pause, Play, RefreshCw,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type Status = "idle" | "loading" | "running" | "paused" | "done";
type RowStatus = "pending" | "searching" | "saved" | "no-result" | "error" | "paused" | "review";
type RowState = {
  id: string;
  name: string;
  status: RowStatus;
  error?: string;
};

const MAX_BRANDS_PER_BATCH = 5;

export default function BatchLogoSearchButton() {
  const [status, setStatus] = useState<Status>("idle");
  const [modalOpen, setModalOpen] = useState(false);
  const [rows, setRows] = useState<RowState[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const pauseRequested = useRef(false);
  const { toast } = useToast();

  const loadBrands = async () => {
    if (status === "running" || status === "loading") return;
    setStatus("loading");
    setModalOpen(true);
    setLoadingError(null);
    try {
      const response = await fetch("/api/admin/brands/without-logos?limit=200", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error ?? "بارگذاری برندها ناموفق بود.");
      const brands: Array<{ id: string; name: string }> = Array.isArray(data?.brands) ? data.brands : [];
      setRows(brands.map((brand) => ({ id: brand.id, name: brand.name, status: "pending" })));
      setSelectedIds(brands.slice(0, MAX_BRANDS_PER_BATCH).map((brand) => brand.id));
      setStatus("idle");
      if (brands.length === 0) toast({ title: "همه برندها لوگو دارند." });
    } catch (error) {
      setLoadingError(error instanceof Error ? error.message : "خطای شبکه");
      setStatus("idle");
    }
  };

  const updateRow = (id: string, patch: Partial<RowState>) => {
    setRows((current) => current.map((row) => row.id === id ? { ...row, ...patch } : row));
  };

  const runSelected = async (ids: string[] = selectedIds, includeFailed = false) => {
    if (status === "running" || status === "loading") return;
    const isPrimaryBatch = ids === selectedIds;
    const queue = rows.filter((row) =>
      ids.includes(row.id) && (["pending", "paused"].includes(row.status) || (includeFailed && ["error", "no-result", "review"].includes(row.status))),
    ).slice(0, MAX_BRANDS_PER_BATCH);

    if (queue.length === 0) {
      toast({ title: "برند آماده‌ای برای پردازش انتخاب نشده است." });
      return;
    }

    pauseRequested.current = false;
    setStatus("running");
    let saved = 0;
    let noResult = 0;
    let review = 0;
    let errors = 0;
    let workerPaused = false;

    for (let index = 0; index < queue.length; index++) {
      const brand = queue[index];
      if (pauseRequested.current) {
        setRows((current) => current.map((row) =>
          queue.slice(index).some((item) => item.id === row.id) && row.status === "pending"
            ? { ...row, status: "paused" }
            : row,
        ));
        break;
      }

      updateRow(brand.id, { status: "searching", error: undefined });
      try {
        const searchResponse = await fetch(`/api/admin/brands/${brand.id}/search-logo`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        const searchData = await searchResponse.json().catch(() => null);
        if (searchResponse.status === 503) {
          workerPaused = true;
          errors++;
          updateRow(brand.id, {
            status: "error",
            error: "محدودیت CPU در Worker؛ این برند را بعداً دوباره اجرا کنید.",
          });
          setRows((current) => current.map((row) =>
            queue.slice(index + 1).some((item) => item.id === row.id) && row.status === "pending"
              ? { ...row, status: "paused" }
              : row,
          ));
          break;
        }
        if (!searchResponse.ok || !searchData?.ok) {
          throw new Error(searchData?.error ?? "جستجوی لوگو ناموفق بود.");
        }

        const candidates: Array<{ url?: string }> = Array.isArray(searchData.results) ? searchData.results : [];
        const firstUrl = String(candidates[0]?.url ?? "");
        if (!firstUrl) {
          noResult++;
          updateRow(brand.id, { status: "no-result" });
          continue;
        }
        if (firstUrl.includes("google.com/s2/favicons")) {
          review++;
          updateRow(brand.id, {
            status: "review",
            error: "فقط favicon سایت پیدا شد؛ تأیید دستی لازم است.",
          });
          continue;
        }

        const saveResponse = await fetch(`/api/admin/brands/${brand.id}/logo`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ logoUrl: firstUrl, source: "AI_SEARCH" }),
        });
        const saveData = await saveResponse.json().catch(() => null);
        if (!saveResponse.ok || !saveData?.ok) {
          throw new Error(saveData?.error ?? "ذخیره لوگو ناموفق بود.");
        }
        saved++;
        updateRow(brand.id, { status: "saved" });
      } catch (error) {
        errors++;
        updateRow(brand.id, {
          status: "error",
          error: error instanceof Error ? error.message : "خطای ناشناخته",
        });
      }
    }

    const paused = workerPaused || pauseRequested.current;
    setStatus(paused ? "paused" : "done");
    if (!paused && isPrimaryBatch) setSelectedIds([]);
    toast({
      title: paused ? "پردازش مکث شد" : "پایان این نوبت",
      description: `${saved} لوگو ذخیره شد، ${noResult} بدون نتیجه، ${review} نیازمند بررسی دستی، ${errors} خطا. هر برند مستقل قابل تکرار است.`,
    });
  };

  const retryOne = async (id: string) => {
    const row = rows.find((item) => item.id === id);
    if (!row || status === "running" || status === "loading") return;
    await runSelected([id], true);
  };

  const toggleSelected = (id: string) => {
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((value) => value !== id);
      if (current.length >= MAX_BRANDS_PER_BATCH) return current;
      return [...current, id];
    });
  };

  const savedCount = rows.filter((row) => row.status === "saved").length;
  const noResultCount = rows.filter((row) => row.status === "no-result").length;
  const reviewCount = rows.filter((row) => row.status === "review").length;
  const errorCount = rows.filter((row) => row.status === "error").length;
  const pausedCount = rows.filter((row) => row.status === "paused").length;
  const doneCount = savedCount + noResultCount + reviewCount + errorCount + pausedCount;
  const isBusy = status === "running" || status === "loading";

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (rows.length > 0 && (status === "paused" || status === "done")) {
            setModalOpen(true);
            return;
          }
          void loadBrands();
        }}
        disabled={isBusy}
        className="inline-flex items-center gap-2 rounded-xl border border-purple-300 bg-purple-50 px-4 py-2.5 text-sm font-bold text-purple-700 transition hover:bg-purple-100 disabled:opacity-50"
      >
        {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        انتخاب برندها برای جستجوی لوگو (هر نوبت حداکثر ۵)
      </button>

      {modalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl" dir="rtl">
            <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-4">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-black text-zinc-900">
                  <Sparkles className="h-5 w-5 text-purple-600" /> مدیریت جستجوی لوگوی برندها
                </h2>
                <p className="mt-1 text-xs text-zinc-500">برندها را تکی یا در دسته‌های حداکثر ۵تایی انتخاب کنید؛ نتیجه و خطای هر برند جداگانه ثبت می‌شود.</p>
              </div>
              <button type="button" disabled={status === "running"} onClick={() => setModalOpen(false)} className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 disabled:opacity-40" aria-label="بستن">
                <X className="h-5 w-5" />
              </button>
            </div>

            {loadingError && <p className="m-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{loadingError}</p>}
            {status === "loading" && <div className="p-8 text-center text-sm text-zinc-500"><Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" />در حال دریافت فهرست برندها…</div>}

            {status !== "loading" && rows.length > 0 && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 bg-zinc-50 px-5 py-3 text-xs">
                  <span className="font-bold text-zinc-700">انتخاب‌شده: {selectedIds.length} از {MAX_BRANDS_PER_BATCH}</span>
                  <span className="text-zinc-500">ذخیره {savedCount} · بدون نتیجه {noResultCount} · بررسی {reviewCount} · خطا {errorCount} · مکث {pausedCount}</span>
                </div>
                <div className="max-h-[52vh] overflow-y-auto p-4">
                  <div className="mb-3 flex flex-wrap gap-2">
                    <button type="button" disabled={isBusy} onClick={() => setSelectedIds(rows.filter((row) => ["pending", "paused"].includes(row.status)).slice(0, MAX_BRANDS_PER_BATCH).map((row) => row.id))} className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-bold text-zinc-600 disabled:opacity-40">انتخاب ۵ مورد بعدی</button>
                    <button type="button" disabled={isBusy} onClick={() => setSelectedIds([])} className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-bold text-zinc-600 disabled:opacity-40">پاک‌کردن انتخاب</button>
                  </div>
                  <ul className="space-y-2">
                    {rows.map((row, index) => (
                      <li key={row.id} className="flex items-center gap-3 rounded-xl border border-zinc-100 p-3">
                        <input type="checkbox" checked={selectedIds.includes(row.id)} disabled={isBusy || (!selectedIds.includes(row.id) && selectedIds.length >= MAX_BRANDS_PER_BATCH) || row.status === "saved"} onChange={() => toggleSelected(row.id)} aria-label={`انتخاب ${row.name}`} />
                        <span className="w-6 text-xs text-zinc-400">{index + 1}.</span>
                        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-zinc-800">{row.name}</span>
                        {row.status === "pending" && <span className="text-xs text-zinc-400">در انتظار</span>}
                        {row.status === "searching" && <Loader2 className="h-4 w-4 animate-spin text-purple-600" />}
                        {row.status === "saved" && <span className="inline-flex items-center gap-1 text-xs text-emerald-600"><CheckCircle2 className="h-4 w-4" /> ذخیره شد</span>}
                        {row.status === "no-result" && <span className="text-xs text-amber-600">بدون نتیجه</span>}
                        {row.status === "review" && <span className="text-xs text-amber-600" title={row.error}>بررسی دستی</span>}
                        {row.status === "paused" && <span className="text-xs text-zinc-500">مکث‌شده</span>}
                        {row.status === "error" && <span className="inline-flex items-center gap-1 text-xs text-rose-600" title={row.error}><AlertCircle className="h-4 w-4" /> خطا</span>}
                        {["error", "no-result", "review"].includes(row.status) && (
                          <button type="button" disabled={isBusy} onClick={() => retryOne(row.id)} className="rounded-lg border border-zinc-200 px-2 py-1 text-[11px] font-bold text-zinc-600 hover:bg-zinc-50 disabled:opacity-40">تلاش مجدد</button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 px-5 py-4">
                  <span className="text-xs text-zinc-500">پیشرفت: {doneCount} از {rows.length}</span>
                  <div className="flex gap-2">
                    {status === "running" ? (
                      <button type="button" onClick={() => { pauseRequested.current = true; }} className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-700"><Pause className="h-4 w-4" /> مکث پس از مورد جاری</button>
                    ) : (
                      <button type="button" onClick={() => runSelected()} disabled={isBusy || selectedIds.length === 0} className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">
                        {status === "paused" ? <Play className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                        {status === "paused" ? "ادامه پردازش" : "شروع نوبت انتخاب‌شده"}
                      </button>
                    )}
                    {status === "done" && (
                      <button type="button" onClick={() => window.location.reload()} className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 px-4 py-2 text-sm font-bold text-zinc-700"><RefreshCw className="h-4 w-4" /> بازخوانی برندها</button>
                    )}
                  </div>
                </div>
              </>
            )}

            {status !== "loading" && rows.length === 0 && !loadingError && (
              <div className="p-8 text-center text-sm text-zinc-500">برندی بدون لوگو پیدا نشد.</div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
