"use client";
import { useCallback, useEffect, useState } from "react";
type PaymentItem = {
  id: string; amount: string; currency: string; type: string; status: string;
  gateway: string | null; listingId: string | null; receiptUrl: string | null;
  receiptSubmittedAt: string | null; rejectionReason: string | null; createdAt: string;
  user?: { id: string; firstName: string | null; lastName: string | null; mobile: string | null; email: string | null };
};
type PaymentListResponse = { payments?: PaymentItem[]; error?: string };
const approvalReason = "رسید بانکی، مبلغ و اطلاعات پرداخت بررسی و تأیید شد.";
function formatAmount(value: string) {
  try { return `${BigInt(value).toLocaleString("fa-IR")} تومان`; } catch { return `${value} تومان`; }
}
function paymentLabel(type: string) { return type === "FEATURED_LISTING" ? "ویژه‌سازی آگهی" : "اشتراک"; }

export function ManualPaymentReview() {
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const responses = await Promise.all(["SUBSCRIPTION", "FEATURED_LISTING"].map((type) =>
        fetch(`/api/admin/payments?status=PENDING&type=${type}&take=500`, { cache: "no-store", credentials: "include" }),
      ));
      const payloads = await Promise.all(responses.map(async (response) => {
        const data = await response.json().catch(() => ({})) as PaymentListResponse;
        if (!response.ok) throw new Error(data.error || `دریافت پرداخت‌ها ناموفق بود (HTTP ${response.status}).`);
        return data;
      }));
      const rows = payloads.flatMap((payload) => payload.payments ?? [])
        .filter((payment) => payment.gateway === "MANUAL" && Boolean(payment.receiptSubmittedAt))
        .sort((a, b) => new Date(b.receiptSubmittedAt ?? b.createdAt).getTime() - new Date(a.receiptSubmittedAt ?? a.createdAt).getTime());
      setPayments(rows);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "دریافت صف رسیدهای پرداخت ناموفق بود.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const review = async (payment: PaymentItem, decision: "APPROVE" | "REJECT") => {
    const reason = (reasons[payment.id] ?? (decision === "APPROVE" ? approvalReason : "")).trim();
    if (reason.length < 5) { setError("برای رد رسید، دلیل حداقل ۵ نویسه‌ای وارد کنید."); return; }
    setBusyId(payment.id); setError(null); setMessage(null);
    try {
      const response = await fetch(`/api/admin/payments/${encodeURIComponent(payment.id)}/review`, {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ decision, reason }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw new Error(result.error || `بررسی رسید ناموفق بود (HTTP ${response.status}).`);
      setMessage(decision === "APPROVE"
        ? "پرداخت تأیید شد؛ فعال‌سازی اشتراک یا اعتبار ویژه در همان تراکنش ثبت شد."
        : "رسید رد شد؛ کاربر می‌تواند رسید اصلاح‌شده ارسال کند.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "بررسی رسید ناموفق بود.");
    } finally { setBusyId(null); }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-zinc-900">رسیدهای کارت‌به‌کارت در انتظار بررسی</h2>
          <p className="mt-1 text-xs text-zinc-500">تأیید پرداخت از این بخش انجام می‌شود؛ انتشار آگهی همچنان فرایند مستقل مدیریت محتواست.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading || busyId !== null}
          className="rounded-lg border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-700 hover:border-orange-400 disabled:opacity-50">تازه‌سازی</button>
      </div>
      {message && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      {loading ? <p className="rounded-lg bg-zinc-50 p-6 text-center text-sm text-zinc-500">در حال دریافت رسیدها…</p>
        : payments.length === 0 ? <p className="rounded-lg bg-zinc-50 p-6 text-center text-sm text-zinc-500">رسید کارت‌به‌کارتِ قابل بررسی وجود ندارد.</p>
        : <div className="space-y-3">
          {payments.map((payment) => {
            const userName = [payment.user?.firstName, payment.user?.lastName].filter(Boolean).join(" ") || "کاربر";
            const canReview = Boolean(payment.receiptUrl);
            return (
              <article key={payment.id} className="rounded-xl border border-zinc-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700">{paymentLabel(payment.type)}</span>
                      <span className="font-black text-zinc-900">{formatAmount(payment.amount)}</span>
                    </div>
                    <p className="mt-2 text-sm font-bold text-zinc-800">{userName}</p>
                    <p className="mt-1 text-xs text-zinc-500">{payment.user?.mobile || payment.user?.email || "اطلاعات تماس ثبت نشده"}</p>
                    <p className="mt-1 text-xs text-zinc-500">ثبت رسید: {payment.receiptSubmittedAt ? new Date(payment.receiptSubmittedAt).toLocaleString("fa-IR") : "—"}</p>
                    {payment.listingId && <a className="mt-2 inline-block text-xs font-bold text-orange-700 hover:underline" href={`/admin/resources/listings/${encodeURIComponent(payment.listingId)}`}>مشاهده آگهی مرتبط</a>}
                  </div>
                  {payment.receiptUrl
                    ? <a href={payment.receiptUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-700 hover:border-orange-400 hover:text-orange-700">مشاهده رسید خصوصی</a>
                    : <span className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">فایل رسید در دسترس نیست</span>}
                </div>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input value={reasons[payment.id] ?? ""} onChange={(event) => setReasons((current) => ({ ...current, [payment.id]: event.target.value }))}
                    placeholder="دلیل رد رسید (فقط هنگام رد الزامی است)" aria-label={`دلیل بررسی پرداخت ${payment.id}`}
                    className="h-10 min-w-0 flex-1 rounded-lg border border-zinc-200 px-3 text-xs outline-none focus:border-orange-400" />
                  <button type="button" disabled={!canReview || busyId !== null} onClick={() => void review(payment, "APPROVE")}
                    className="rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-40">
                    {busyId === payment.id ? "در حال بررسی…" : "تأیید رسید"}
                  </button>
                  <button type="button" disabled={!canReview || busyId !== null} onClick={() => void review(payment, "REJECT")}
                    className="rounded-lg border border-rose-200 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-40">رد رسید</button>
                </div>
                {!canReview && <p className="mt-2 text-xs text-rose-600">به‌دلیل نبود فایل رسید، عملیات تأیید یا رد از این صفحه غیرفعال است.</p>}
              </article>
            );
          })}
        </div>}
    </section>
  );
}
