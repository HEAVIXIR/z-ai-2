"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";

function normalizeDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

export default function RequestResponseForm({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("IRR");
  const [deliveryDays, setDeliveryDays] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(false);
    const normalizedPrice = normalizeDigits(price).replace(/[^\d]/g, "");
    if (!normalizedPrice || BigInt(normalizedPrice) <= 0n) {
      setError("مبلغ پیشنهادی باید بیشتر از صفر باشد.");
      return;
    }
    const days = deliveryDays.trim() ? Number(normalizeDigits(deliveryDays)) : null;
    if (days !== null && (!Number.isInteger(days) || days < 1 || days > 3650)) {
      setError("زمان تحویل باید عددی بین ۱ تا ۳۶۵۰ روز باشد.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`/api/wanted/${encodeURIComponent(requestId)}/responses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          price: normalizedPrice,
          currency,
          deliveryDays: days,
          notes: notes.trim(),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/requests/${requestId}`)}`);
        return;
      }
      if (!response.ok) {
        throw new Error(result.error || "ثبت پیشنهاد انجام نشد. دوباره تلاش کنید.");
      }
      setSuccess(true);
      setPrice("");
      setDeliveryDays("");
      setNotes("");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "خطای غیرمنتظره در ثبت پیشنهاد");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
      <label className="grid gap-2 text-xs font-bold text-white/65">
        مبلغ پیشنهادی
        <input
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          inputMode="numeric"
          autoComplete="off"
          placeholder="مثلاً ۲۵۰۰۰۰۰۰۰"
          required
          className="h-11 rounded-xl border border-white/10 bg-black/40 px-3 text-sm text-white outline-none focus:border-[#F58220]"
        />
      </label>
      <label className="grid gap-2 text-xs font-bold text-white/65">
        واحد پول
        <select value={currency} onChange={(event) => setCurrency(event.target.value)} className="h-11 rounded-xl border border-white/10 bg-[#151515] px-3 text-sm text-white outline-none focus:border-[#F58220]">
          <option value="IRR">ریال</option>
          <option value="USD">دلار آمریکا</option>
        </select>
      </label>
      <label className="grid gap-2 text-xs font-bold text-white/65">
        زمان تحویل (روز، اختیاری)
        <input
          value={deliveryDays}
          onChange={(event) => setDeliveryDays(event.target.value)}
          inputMode="numeric"
          type="number"
          min="1"
          max="3650"
          placeholder="مثلاً ۱۴"
          className="h-11 rounded-xl border border-white/10 bg-black/40 px-3 text-sm text-white outline-none focus:border-[#F58220]"
        />
      </label>
      <label className="grid gap-2 text-xs font-bold text-white/65 sm:col-span-2">
        توضیحات پیشنهاد
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="شرایط، مشخصات یا توضیحات تکمیلی پیشنهاد خود را بنویسید"
          className="rounded-xl border border-white/10 bg-black/40 px-3 py-3 text-sm text-white outline-none focus:border-[#F58220]"
        />
      </label>
      {error && <p role="alert" className="sm:col-span-2 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</p>}
      {success && <p role="status" className="sm:col-span-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">پیشنهاد شما ثبت شد و از طریق پنل کاربری قابل پیگیری است.</p>}
      <button type="submit" disabled={submitting} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#F58220] px-6 text-sm font-bold text-white transition hover:bg-[#ff8c38] disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2">
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {submitting ? "در حال ثبت پیشنهاد..." : "ارسال پیشنهاد"}
      </button>
    </form>
  );
}
