"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Send, X } from "lucide-react";

type Candidate = {
  userId: string;
  name: string;
  companyName: string | null;
  score: number;
  reasons: string[];
  sources: string[];
};

export default function PrivateAuctionInviteManager({
  auctionId,
  title,
  onClose,
}: {
  auctionId: string;
  title: string;
  onClose: () => void;
}) {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auctions/" + auctionId + "/invitation-candidates", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "دریافت مخاطبان ناموفق بود");
        if (active) setCandidates(payload.candidates || []);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "خطا در دریافت مخاطبان");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [auctionId]);

  const selectionLimit = Math.min(candidates.length, 100);
  const allSelected = useMemo(
    () => selectionLimit > 0 && selected.length === selectionLimit,
    [selectionLimit, selected.length],
  );

  const toggle = (id: string) => {
    setSelected((current) => current.includes(id)
      ? current.filter((value) => value !== id)
      : current.length < 100 ? [...current, id] : current);
  };

  const send = async () => {
    if (!selected.length) return;
    setSending(true);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch("/api/admin/auctions/" + auctionId + "/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userIds: selected }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "ارسال دعوت‌نامه ناموفق بود");
      setSuccess("دعوت‌نامه جدید: " + payload.created + " · تمدیدشده: " + payload.refreshed);
      setSelected([]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "خطا در ارسال دعوت‌نامه");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/60 p-4">
      <section className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-start justify-between border-b border-zinc-100 p-5">
          <div>
            <h2 className="font-black text-zinc-900">مدیریت دعوت‌نامه‌های مزایده خصوصی</h2>
            <p className="mt-1 text-xs text-zinc-500">{title}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100" aria-label="بستن">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-5 py-3">
          <p className="text-xs text-zinc-500">مخاطبان از درخواست‌های خرید ۹۰ روز اخیر و دیلرهای تأییدشده با عضویت فعال انتخاب شده‌اند.</p>
          <button type="button" onClick={() => setSelected(allSelected ? [] : candidates.slice(0, 100).map((candidate) => candidate.userId))} disabled={!candidates.length} className="shrink-0 text-xs font-bold text-orange-600 disabled:opacity-40">
            {allSelected ? "لغو انتخاب همه" : "انتخاب همه"}
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-orange-500" /></div>
          ) : candidates.length === 0 ? (
            <p className="py-12 text-center text-sm text-zinc-500">مخاطب واجد شرایطی برای این آگهی پیدا نشد.</p>
          ) : (
            <div className="space-y-2">
              {candidates.map((candidate) => (
                <label key={candidate.userId} className="flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-100 p-3 hover:border-orange-200">
                  <input type="checkbox" checked={selected.includes(candidate.userId)} onChange={() => toggle(candidate.userId)} className="mt-1 accent-orange-500" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 text-sm font-bold text-zinc-800">
                      {candidate.name}
                      {candidate.companyName && <span className="text-xs font-normal text-zinc-500">{candidate.companyName}</span>}
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] text-zinc-500">امتیاز {candidate.score}</span>
                    </span>
                    <span className="mt-1 block text-[11px] leading-5 text-zinc-500">{candidate.reasons.join(" · ")}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 p-5">
          <div className="text-xs text-zinc-500">انتخاب‌شده: {selected.length} از حداکثر ۱۰۰ نفر</div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-bold text-zinc-600">بستن</button>
            <button type="button" onClick={send} disabled={!selected.length || sending} className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              ارسال دعوت‌نامه
            </button>
          </div>
        </footer>
        {(error || success) && <div className={error ? "border-t border-red-100 bg-red-50 px-5 py-3 text-xs text-red-600" : "border-t border-emerald-100 bg-emerald-50 px-5 py-3 text-xs text-emerald-700"}>{error || success}</div>}
      </section>
    </div>
  );
}
