"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Copy, CreditCard, Loader2, UploadCloud } from "lucide-react";

type Payload = {
  ok: boolean;
  payment: { id: string; listingId: string | null; type: string; amount: string; currency: string; status: string; planCode: string | null; billingPeriod: string | null; receiptUrl: string | null; receiptSubmittedAt: string | null; trackingCode: string | null; rejectionReason: string | null };
  card: { number: string | null; holder: string | null } | null;
};

export default function ManualPaymentPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [data, setData] = useState<Payload | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [trackingCode, setTrackingCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(() => fetch(`/api/payments/manual/${encodeURIComponent(id)}`, { cache: "no-store" })
    .then(async (r) => { const d = await r.json(); if (!r.ok || !d.ok) throw new Error(d.error || "پرداخت یافت نشد."); setData(d); setTrackingCode(d.payment.trackingCode || ""); })
    .catch((e) => setError(e instanceof Error ? e.message : "دریافت اطلاعات ناموفق بود."))
    .finally(() => setLoading(false)), [id]);

  useEffect(() => { if (id) void load(); }, [id, load]);

  const upload = async () => {
    if (!file) { setError("ابتدا تصویر رسید را انتخاب کنید."); return; }
    setUploading(true); setError(null); setMessage(null);
    try {
      const body = new FormData(); body.append("file", file); body.append("trackingCode", trackingCode);
      const response = await fetch(`/api/payments/manual/${encodeURIComponent(id)}/receipt`, { method: "POST", body });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw new Error(result.error || "ارسال رسید ناموفق بود.");
      setMessage("رسید شما ثبت شد و برای بررسی مدیر ارسال گردید.");
      setFile(null);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : "ارسال رسید ناموفق بود."); }
    finally { setUploading(false); }
  };

  if (loading) return <main dir="rtl" className="min-h-screen bg-zinc-950 p-8 text-white"><Loader2 className="mx-auto animate-spin" /></main>;
  if (!data) return <main dir="rtl" className="min-h-screen bg-zinc-950 p-8 text-white"><p>{error || "پرداخت یافت نشد."}</p><Link href="/dashboard" className="mt-4 inline-block text-orange-400">بازگشت به داشبورد</Link></main>;
  const paid = data.payment.status === "PAID";
  const canUpload = (data.payment.status === "PENDING" || (data.payment.status === "FAILED" && !!data.payment.rejectionReason)) && !!data.card?.number && !!data.card?.holder;
  return (
    <main dir="rtl" className="min-h-screen bg-zinc-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-2xl space-y-5">
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-white/60"><ArrowRight className="h-4 w-4" /> داشبورد</Link>
        <section className="rounded-3xl border border-white/10 bg-[#111] p-6 sm:p-8">
          <h1 className="text-2xl font-black">{data.payment.type === "FEATURED_LISTING" ? "ویژه‌سازی آگهی با کارت‌به‌کارت" : "پرداخت اشتراک با کارت‌به‌کارت"}</h1>
          <p className="mt-2 text-sm text-white/55">{data.payment.type === "FEATURED_LISTING" ? "این پرداخت فقط برای ویژه‌سازی همین آگهی است؛ مبلغ واریزی باید دقیقاً با مبلغ زیر برابر باشد." : "مبلغ واریزی باید دقیقاً با مبلغ زیر برابر باشد."}</p>
          <div className="mt-6 rounded-2xl border border-orange-500/30 bg-orange-500/[0.06] p-5">
            <div className="text-xs text-white/50">مبلغ قابل پرداخت</div>
            <div className="mt-1 text-3xl font-black text-orange-300">{Number(data.payment.amount).toLocaleString("fa-IR")} تومان</div>
          </div>
          {data.card ? <div className="mt-5 space-y-3 rounded-2xl border border-white/10 p-5">
            <div className="flex items-center gap-2 text-sm font-bold"><CreditCard className="h-4 w-4 text-orange-400" /> اطلاعات کارت مقصد</div>
            <div className="flex items-center justify-between gap-3"><span className="text-xs text-white/50">شماره کارت</span><button type="button" onClick={() => navigator.clipboard.writeText(data.card!.number || "")} className="font-mono text-lg font-bold tracking-wider">{data.card.number} <Copy className="inline h-4 w-4" /></button></div>
            <div className="flex items-center justify-between"><span className="text-xs text-white/50">صاحب کارت</span><strong>{data.card.holder}</strong></div>
          </div> : <p className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">اطلاعات کارت در حال حاضر در دسترس نیست؛ با پشتیبانی تماس بگیرید.</p>}
          {paid ? <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-200"><CheckCircle2 className="mb-2 h-6 w-6" />پرداخت تأیید شده است.</div> :
            <div className="mt-6 space-y-4">
              {data.payment.status === "FAILED" && data.payment.rejectionReason && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">رسید قبلی رد شده است: {data.payment.rejectionReason} می‌توانید رسید اصلاح‌شده را دوباره ارسال کنید.</div>}
              {data.payment.receiptSubmittedAt && data.payment.status === "PENDING" && <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">رسید در تاریخ {new Date(data.payment.receiptSubmittedAt).toLocaleString("fa-IR")} ثبت شده و در انتظار بررسی مدیر است. در صورت نیاز می‌توانید رسید جدید ارسال کنید.</div>}
              <div><label className="mb-2 block text-xs text-white/60">شماره پیگیری بانکی (اختیاری)</label><input value={trackingCode} onChange={(e) => setTrackingCode(e.target.value)} className="h-11 w-full rounded-xl border border-white/10 bg-black/40 px-3 text-sm" /></div>
              <div><label className="mb-2 block text-xs text-white/60">تصویر رسید پرداخت (JPG / PNG / WEBP، حداکثر ۵ مگابایت)</label><input data-testid="manual-payment-receipt-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] || null)} className="block w-full text-sm text-white/70 file:ml-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-white" /></div>
              <button data-testid="manual-payment-receipt-submit" onClick={upload} disabled={!canUpload || uploading || !file} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 font-bold disabled:opacity-40">{uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />} ثبت و ارسال رسید</button>
            </div>}
          {message && <p className="mt-4 text-sm text-emerald-300">{message}</p>}
          {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
          {data.payment.listingId && <Link href={`/dashboard/listings/${data.payment.listingId}/preview`} className="mt-5 inline-flex rounded-xl border border-white/15 px-4 py-2 text-sm font-bold text-white/80">مشاهده پیش‌نمایش خصوصی آگهی</Link>}
          <p className="mt-6 text-xs leading-6 text-white/40">پس از بررسی رسید توسط مدیر، وضعیت پرداخت به‌روزرسانی می‌شود. انتشار آگهی همچنان منوط به تأیید جداگانه محتوای آن است.</p>
        </section>
      </div>
    </main>
  );
}
