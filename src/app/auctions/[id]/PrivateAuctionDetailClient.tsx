"use client";

import { useState } from "react";
import { formatFullPrice, faDate, toFa } from "@/lib/format";

type Offer = { amount: string; createdAt: string };
type RankedOffer = { rank: number; amount: string; createdAt: string };
type PrivateAuctionData = {
  reference: string;
  expiresAt: string;
  sellerExpectedPrice: string | null;
  technicalAttributes: Array<{ label: string; value: string; unit: string | null }>;
  status: string;
  canBid?: boolean;
  ownOffer?: Offer | null;
  rankedOffers?: RankedOffer[];
  canSellerDecide?: boolean;
  sellerDecision?: string;
};

export default function PrivateAuctionDetailClient({
  initial,
}: {
  initial: PrivateAuctionData;
}) {
  const [data, setData] = useState(initial);
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const submitOffer = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    const normalized = amount.replace(/[^\\d]/g, "");
    if (!normalized || BigInt(normalized) <= 0n) {
      setError("مبلغ پیشنهاد معتبر نیست.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`/api/auctions/${data.reference}/bids`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: normalized }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok || !payload?.bid?.amount) {
        throw new Error(payload?.error ?? "ثبت پیشنهاد محرمانه ناموفق بود.");
      }
      setData((current) => ({
        ...current,
        ownOffer: {
          amount: String(payload.bid.amount),
          createdAt: String(payload.bid.createdAt),
        },
      }));
      setAmount("");
      setSuccess("پیشنهاد محرمانه شما ثبت شد؛ مبلغ آن برای سایر شرکت‌کنندگان قابل مشاهده نیست.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "خطا در ثبت پیشنهاد.");
    } finally {
      setSubmitting(false);
    }
  };

  const submitDecision = async (decision: "ACCEPTED" | "REJECTED") => {
    setDecisionBusy(true);
    setDecisionError(null);
    try {
      const response = await fetch(`/api/auctions/${data.reference}/seller-decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error ?? "ثبت تصمیم فروشنده ناموفق بود.");
      }
      setData((current) => ({
        ...current,
        sellerDecision: decision,
        canSellerDecide: false,
      }));
    } catch (reason) {
      setDecisionError(reason instanceof Error ? reason.message : "خطا در ثبت تصمیم فروشنده.");
    } finally {
      setDecisionBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-10" dir="rtl">
      <header className="rounded-2xl border border-violet-200 bg-violet-50 p-5">
        <p className="text-xs font-black text-violet-800">HEAVIX · حراجی خصوصی محرمانه</p>
        <h1 className="mt-2 text-xl font-black text-zinc-900">
          پیشنهاد محرمانه برای دستگاه
        </h1>
        <p className="mt-2 text-xs leading-6 text-zinc-600">
          این صفحه فقط مشخصات فنی، قیمت مورد انتظار فروشنده و مهلت را نمایش می‌دهد. هویت فروشنده و پیشنهادهای دیگران در اختیار شرکت‌کنندگان نیست.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-white p-3">
            <p className="text-[11px] text-zinc-500">قیمت مورد انتظار فروشنده</p>
            <p className="mt-1 text-lg font-black text-zinc-900">
              {data.sellerExpectedPrice
                ? `${formatFullPrice(BigInt(data.sellerExpectedPrice))} تومان`
                : "اعلام نشده"}
            </p>
          </div>
          <div className="rounded-xl bg-white p-3">
            <p className="text-[11px] text-zinc-500">مهلت حراجی</p>
            <p className="mt-1 text-sm font-bold text-zinc-900">{faDate(data.expiresAt)}</p>
          </div>
        </div>
        <p className="mt-3 text-[10px] text-zinc-500">
          شناسه محرمانه: <span dir="ltr" className="font-mono">{data.reference}</span>
        </p>
      </header>

      <section className="rounded-2xl border border-zinc-200 bg-white p-5">
        <h2 className="text-base font-black text-zinc-900">مشخصات فنی دستگاه</h2>
        {data.technicalAttributes.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">مشخصات فنی قابل نمایش ثبت نشده است.</p>
        ) : (
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            {data.technicalAttributes.map((item, index) => (
              <div key={index} className="rounded-xl bg-zinc-50 p-3">
                <dt className="text-[11px] text-zinc-500">{item.label}</dt>
                <dd className="mt-1 text-sm font-bold text-zinc-900">
                  {item.value}{item.unit ? ` ${item.unit}` : ""}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {data.canBid && (
        <section className="rounded-2xl border border-violet-200 bg-white p-5">
          <h2 className="text-base font-black text-zinc-900">ثبت یا به‌روزرسانی پیشنهاد محرمانه</h2>
          {data.ownOffer && (
            <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              پیشنهاد فعلی شما: <strong>{formatFullPrice(BigInt(data.ownOffer.amount))} تومان</strong>
              {" "}· ثبت‌شده در {faDate(data.ownOffer.createdAt)}
            </p>
          )}
          <form onSubmit={submitOffer} className="mt-4 space-y-3">
            <label className="block text-xs font-bold text-zinc-700">
              مبلغ پیشنهاد شما (تومان)
              <input
                inputMode="numeric"
                dir="ltr"
                value={amount}
                onChange={(event) => setAmount(event.target.value.replace(/[^\\d]/g, ""))}
                className="mt-2 h-12 w-full rounded-xl border border-zinc-200 px-3 text-left text-base font-bold text-zinc-900 outline-none focus:border-violet-500"
                placeholder="مبلغ پیشنهادی"
                disabled={submitting}
              />
            </label>
            {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
            {success && <p role="status" className="text-xs text-emerald-700">{success}</p>}
            <button type="submit" disabled={submitting || !amount} className="h-11 w-full rounded-xl bg-violet-700 px-5 text-sm font-bold text-white disabled:opacity-50">
              {submitting ? "در حال ثبت…" : data.ownOffer ? "به‌روزرسانی پیشنهاد محرمانه" : "ثبت پیشنهاد محرمانه"}
            </button>
          </form>
        </section>
      )}

      {data.rankedOffers && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-5">
          <h2 className="text-base font-black text-zinc-900">پیشنهادهای رتبه‌بندی‌شده</h2>
          <p className="mt-2 text-xs text-zinc-500">پیشنهادها بدون نام و مشخصات هویتی شرکت‌کنندگان نمایش داده می‌شوند.</p>
          {data.rankedOffers.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-500">پیشنهادی برای بررسی ثبت نشده است.</p>
          ) : (
            <ol className="mt-4 space-y-2">
              {data.rankedOffers.map((offer) => (
                <li key={offer.rank} className="flex items-center justify-between gap-3 rounded-xl bg-zinc-50 p-3">
                  <div>
                    <p className="text-xs font-bold text-zinc-700">رتبه {toFa(offer.rank)}</p>
                    <p className="mt-1 text-[10px] text-zinc-500">{faDate(offer.createdAt)}</p>
                  </div>
                  <p className="text-sm font-black text-zinc-900">{formatFullPrice(BigInt(offer.amount))} تومان</p>
                </li>
              ))}
            </ol>
          )}
          {data.canSellerDecide && data.rankedOffers.length > 0 && (
            <div className="mt-5 border-t border-zinc-100 pt-4">
              <p className="text-xs leading-6 text-zinc-600">پذیرش یا رد پیشنهاد برتر فقط با تأیید صریح شما انجام می‌شود؛ هیچ معامله یا پرداختی خودکار ایجاد نخواهد شد.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={decisionBusy} onClick={() => submitDecision("ACCEPTED")} className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">پذیرش پیشنهاد برتر</button>
                <button type="button" disabled={decisionBusy} onClick={() => submitDecision("REJECTED")} className="rounded-xl border border-rose-300 px-4 py-2 text-xs font-bold text-rose-700 disabled:opacity-50">رد پیشنهاد برتر</button>
              </div>
              {decisionError && <p role="alert" className="mt-3 text-xs text-rose-600">{decisionError}</p>}
            </div>
          )}
          {data.sellerDecision && data.sellerDecision !== "PENDING" && (
            <p className="mt-4 rounded-lg bg-zinc-50 p-3 text-xs font-bold text-zinc-700">
              تصمیم فروشنده: {data.sellerDecision === "ACCEPTED" ? "پذیرفته شد" : "رد شد"}
            </p>
          )}
        </section>
      )}

      {!data.canBid && !data.rankedOffers && (
        <p className="rounded-xl border border-zinc-200 bg-white p-4 text-xs text-zinc-600">
          مهلت ثبت پیشنهاد فعال نیست یا دعوت معتبر شما برای این حراجی به پایان رسیده است.
        </p>
      )}
    </main>
  );
}
