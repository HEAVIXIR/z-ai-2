"use client";

import { useState } from "react";
import Link from "next/link";

type Plan = {
  id: string;
  code: string;
  nameFa: string;
  description: string | null;
  priceMonthly: string;
  priceYearly: string | null;
  currency: string;
  featuredCredits: number;
  monthlyOrdinaryListings: number;
  maxListings: number;
  maxImages: number;
  featuresJson: string | null;
  popular: boolean;
};

type Props = {
  plans: Plan[];
  authenticated: boolean;
  checkoutEnabled: boolean;
  zarinpalAvailable: boolean;
  activePlanCode: string;
  quotaExempt: boolean;
  subscriptionExpiresAt: string | null;
};

function toman(value: string | null) {
  if (!value) return "—";
  return `${Number(value).toLocaleString("fa-IR")} تومان`;
}

function featuresOf(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export default function PlansPageClient({
  plans,
  authenticated,
  checkoutEnabled,
  zarinpalAvailable,
  activePlanCode,
  quotaExempt,
  subscriptionExpiresAt,
}: Props) {
  const [period, setPeriod] = useState<"MONTHLY" | "YEARLY">("MONTHLY");
  const [pendingPlan, setPendingPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function purchase(plan: Plan) {
    if (!authenticated) {
      window.location.assign("/login");
      return;
    }
    if (!checkoutEnabled || !zarinpalAvailable || pendingPlan) return;
    setError(null);
    setPendingPlan(plan.code);
    try {
      const response = await fetch("/api/payments/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
        },
        body: JSON.stringify({ planCode: plan.code, billingPeriod: period }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload?.ok !== true || typeof payload?.gatewayUrl !== "string") {
        throw new Error(typeof payload?.error === "string" ? payload.error : "ایجاد درخواست خرید اشتراک ناموفق بود.");
      }
      window.location.assign(payload.gatewayUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "اتصال به درگاه پرداخت ناموفق بود.");
      setPendingPlan(null);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-10" dir="rtl">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-xs font-black tracking-widest text-[#F58220]">HEAVIX MEMBERSHIP</p>
        <h1 className="mt-3 text-3xl font-black text-white">طرح‌ها و اشتراک‌های هویکس</h1>
        <p className="mt-3 text-sm leading-7 text-white/60">
          سهمیهٔ آگهی عادی و ویژه بر اساس طرح فعال حساب شما محاسبه می‌شود. برای آگهی ویژهٔ خارج از سهمیه نیز می‌توانید فقط همان آگهی را با پرداخت یک‌باره ویژه کنید.
        </p>
      </div>

      <div className="mt-8 flex justify-center">
        <div className="inline-flex rounded-full border border-white/10 bg-white/[0.04] p-1">
          <button type="button" onClick={() => setPeriod("MONTHLY")} className={`rounded-full px-5 py-2 text-sm font-bold ${period === "MONTHLY" ? "bg-[#F58220] text-white" : "text-white/60"}`}>ماهانه</button>
          <button type="button" onClick={() => setPeriod("YEARLY")} className={`rounded-full px-5 py-2 text-sm font-bold ${period === "YEARLY" ? "bg-[#F58220] text-white" : "text-white/60"}`}>سالانه</button>
        </div>
      </div>

      {quotaExempt && (
        <p className="mx-auto mt-5 max-w-xl rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3 text-center text-xs text-emerald-200">
          حساب مالک / مدیر · دسترسی نامحدود به ثبت و ویژه‌سازی آگهی‌ها
        </p>
      )}

      {subscriptionExpiresAt && !quotaExempt && activePlanCode !== "BASIC" && (
        <p className="mx-auto mt-5 max-w-xl rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3 text-center text-xs text-emerald-200">
          اشتراک فعال شما: {activePlanCode} · پایان اعتبار: {new Date(subscriptionExpiresAt).toLocaleDateString("fa-IR")}
        </p>
      )}

      {error && <p role="alert" className="mx-auto mt-5 max-w-2xl rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">{error}</p>}

      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {plans.map((plan) => {
          const price = period === "YEARLY" ? plan.priceYearly : plan.priceMonthly;
          const isCurrent = authenticated && !quotaExempt && activePlanCode === plan.code;
          const features = featuresOf(plan.featuresJson);
          const isFree = Number(plan.priceMonthly) === 0;
          const canPurchase = authenticated && checkoutEnabled && zarinpalAvailable && !isFree && price !== null && Number(price) > 0;
          return (
            <section key={plan.id} className={`relative flex flex-col rounded-2xl border p-6 ${plan.popular ? "border-[#F58220] bg-[#F58220]/[0.06]" : "border-white/10 bg-white/[0.03]"}`}>
              {plan.popular && <span className="absolute -top-3 right-6 rounded-full bg-[#F58220] px-3 py-1 text-[10px] font-black text-white">پیشنهاد ویژه</span>}
              {isCurrent && <span className="absolute left-5 top-5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold text-emerald-200">طرح فعلی</span>}
              <h2 className="text-xl font-black text-white">{plan.nameFa}</h2>
              <p className="mt-2 min-h-10 text-xs leading-6 text-white/50">{plan.description}</p>
              <p className="mt-5 text-2xl font-black text-white">{isFree ? "رایگان" : toman(price)}</p>
              <p className="mt-1 text-[11px] text-white/40">{isFree ? "بدون هزینهٔ اشتراک" : period === "YEARLY" ? "برای یک سال" : "برای یک ماه"}</p>

              <div className="mt-5 space-y-3 rounded-xl bg-black/20 p-4 text-xs">
                <div className="flex items-center justify-between gap-3"><span className="text-white/55">آگهی عادی ماهانه</span><strong className="text-white">{plan.monthlyOrdinaryListings.toLocaleString("fa-IR")}</strong></div>
                <div className="flex items-center justify-between gap-3"><span className="text-white/55">آگهی ویژه ماهانه</span><strong className="text-white">{plan.featuredCredits.toLocaleString("fa-IR")}</strong></div>
                <div className="flex items-center justify-between gap-3"><span className="text-white/55">آگهی فعال هم‌زمان</span><strong className="text-white">{plan.maxListings.toLocaleString("fa-IR")}</strong></div>
                <div className="flex items-center justify-between gap-3"><span className="text-white/55">تصویر برای هر آگهی</span><strong className="text-white">{plan.maxImages.toLocaleString("fa-IR")}</strong></div>
              </div>

              {features.length > 0 && (
                <ul className="mt-5 flex-1 space-y-2">
                  {features.map((feature, index) => <li key={index} className="flex gap-2 text-xs leading-6 text-white/65"><span className="text-emerald-300">✓</span><span>{feature}</span></li>)}
                </ul>
              )}

              <div className="mt-6">
                {isFree ? (
                  <Link href={authenticated ? "/listings/new" : "/login"} className="block rounded-xl border border-white/15 px-4 py-3 text-center text-sm font-bold text-white hover:bg-white/5">{authenticated ? "استفاده از طرح پایه" : "ورود و شروع رایگان"}</Link>
                ) : !authenticated ? (
                  <Link href="/login" className="block rounded-xl bg-[#F58220] px-4 py-3 text-center text-sm font-bold text-white">ورود برای خرید اشتراک</Link>
                ) : !checkoutEnabled || !zarinpalAvailable ? (
                  <button type="button" disabled className="w-full cursor-not-allowed rounded-xl border border-white/10 px-4 py-3 text-sm font-bold text-white/35">پرداخت آنلاین فعلاً در دسترس نیست</button>
                ) : (
                  <button type="button" disabled={!canPurchase || pendingPlan !== null} onClick={() => purchase(plan)} className="w-full rounded-xl bg-[#F58220] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#ff913f] disabled:cursor-not-allowed disabled:opacity-50">
                    {pendingPlan === plan.code ? "در حال انتقال به درگاه…" : isCurrent ? "تمدید اشتراک" : "خرید اشتراک"}
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-xs leading-7 text-white/55">
        <p className="font-bold text-white">ویژه‌سازی تکی آگهی</p>
        <p>اگر طرح پایه دارید یا سهمیهٔ ویژهٔ پرو / پریمیوم شما تمام شده است، می‌توانید به‌جای ارتقای اشتراک، همان آگهی را با پرداخت یک‌بارهٔ ۱۰۰ هزار تومان ویژه کنید.</p>
        <p className="mt-2">سهمیه‌ها در ابتدای هر ماه میلادی بر اساس تقویم UTC از نو محاسبه می‌شوند و سهمیهٔ استفاده‌نشده به ماه بعد منتقل نمی‌شود.</p>
      </div>
    </main>
  );
}
