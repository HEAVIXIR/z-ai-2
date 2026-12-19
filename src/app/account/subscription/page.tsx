"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import DashboardNav from "@/components/dashboard/DashboardNav";

type Plan = {
  id: string;
  code: string;
  nameFa: string;
  description: string | null;
  priceMonthly: string;
  priceYearly: string | null;
  featuredCredits: number;
  monthlyOrdinaryListings: number;
  maxListings: number;
  popular: boolean;
};

const money = (value: string | null) => {
  if (value === null) return "—";
  try { return `${BigInt(value).toLocaleString("fa-IR")} تومان`; }
  catch { return "—"; }
}

export default function AccountSubscriptionPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [currentPlanCode, setCurrentPlanCode] = useState("BASIC");
  const [selectedPlanCode, setSelectedPlanCode] = useState("PRO");
  const [billingPeriod, setBillingPeriod] = useState<"MONTHLY" | "YEARLY">("MONTHLY");
  const [paymentMethod, setPaymentMethod] = useState<"MANUAL" | "ZARINPAL">("MANUAL");
  const [manualAvailable, setManualAvailable] = useState(false);
  const [subscriptionCheckoutEnabled, setSubscriptionCheckoutEnabled] = useState(false);
  const [subscriptionCheckoutMessage, setSubscriptionCheckoutMessage] = useState("خرید اشتراک پولی موقتاً غیرفعال است؛ ثبت آگهی پایه رایگان و ویژه‌سازی مستقل آگهی همچنان از مسیرهای مربوط در دسترس خواهند بود.");
  const [zarinpalAvailable, setZarinpalAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/subscription-plans", { cache: "no-store" }).then(async (r) => {
        const d = await r.json();
        if (!r.ok || !d.ok) throw new Error(d.error || "دریافت طرح‌های اشتراک ناموفق بود.");
        return d;
      }),
      fetch("/api/listings/quota", { cache: "no-store" }).then(async (r) => {
        const d = await r.json();
        if (!r.ok || !(d.ok === true || d.success === true)) throw new Error(d.error || "برای مدیریت اشتراک ابتدا وارد حساب شوید.");
        return d;
      }),
      fetch("/api/payments/options", { cache: "no-store" }).then(async (r) => {
        const d = await r.json();
        if (!r.ok || !d.ok) throw new Error(d.error || "دریافت روش‌های پرداخت ناموفق بود.");
        return d;
      }),
    ]).then(([catalogue, quota, options]) => {
      if (!active) return;
      const availablePlans = (catalogue.plans ?? []) as Plan[];
      setPlans(availablePlans);
      const activePlanCode = quota.planCode ?? "BASIC";
      setCurrentPlanCode(activePlanCode);
      const nextPlan = availablePlans.find((p) => p.code === activePlanCode) ??
        availablePlans.find((p) => p.code === "PRO") ??
        availablePlans.find((p) => p.code !== "BASIC");
      if (nextPlan) setSelectedPlanCode(nextPlan.code);
      const checkoutEnabled = options.subscriptionCheckout?.enabled === true;
      setSubscriptionCheckoutEnabled(checkoutEnabled);
      setSubscriptionCheckoutMessage(typeof options.subscriptionCheckout?.message === "string" && options.subscriptionCheckout.message
        ? options.subscriptionCheckout.message
        : "خرید اشتراک پولی موقتاً غیرفعال است؛ ثبت آگهی پایه رایگان و ویژه‌سازی مستقل آگهی همچنان از مسیرهای مربوط در دسترس خواهند بود.");
      const manual = options.methods?.manual?.available === true;
      const zarinpal = options.methods?.zarinpal?.available === true;
      setManualAvailable(manual);
      setZarinpalAvailable(zarinpal);
      if (!manual && zarinpal) setPaymentMethod("ZARINPAL");
    }).catch((e: unknown) => {
      if (active) setError(e instanceof Error ? e.message : "بارگذاری اطلاعات اشتراک ناموفق بود.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const selectedPlan = useMemo(() => plans.find((p) => p.code === selectedPlanCode) ?? null, [plans, selectedPlanCode]);
  const amount = selectedPlan
    ? billingPeriod === "YEARLY" ? selectedPlan.priceYearly : selectedPlan.priceMonthly
    : null;

  const purchase = async () => {
    if (!subscriptionCheckoutEnabled) {
      setError(subscriptionCheckoutMessage);
      return;
    }
    if (!selectedPlan || selectedPlan.code === "BASIC") {
      setError("برای خرید اشتراک، یکی از طرح‌های PRO یا PREMIUM را انتخاب کنید.");
      return;
    }
    if (billingPeriod === "YEARLY" && !selectedPlan.priceYearly) {
      setError("قیمت سالانه این طرح هنوز در پنل مدیریت تعریف نشده است.");
      return;
    }
    if (paymentMethod === "MANUAL" && !manualAvailable) {
      setError("پرداخت کارت‌به‌کارت هنوز پیکربندی نشده است.");
      return;
    }
    if (paymentMethod === "ZARINPAL" && !zarinpalAvailable) {
      setError("درگاه زرین‌پال هنوز فعال نشده است.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const key = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `s${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
      const endpoint = paymentMethod === "MANUAL" ? "/api/payments/manual/create" : "/api/payments/create";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": key },
        body: JSON.stringify({ planCode: selectedPlan.code, billingPeriod }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "ایجاد درخواست پرداخت ناموفق بود.");
      if (paymentMethod === "MANUAL" && result.paymentId) {
        window.location.assign(`/account/payments/manual/${encodeURIComponent(result.paymentId)}`);
        return;
      }
      if (result.gatewayUrl) {
        window.location.assign(result.gatewayUrl);
        return;
      }
      if (result.paid) {
        window.location.assign("/account/payments?payment=success");
        return;
      }
      throw new Error("پاسخ درگاه پرداخت معتبر نیست.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "پرداخت اشتراک ناموفق بود.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <DashboardNav />
      <main dir="rtl" className="mx-auto min-h-screen max-w-5xl px-4 py-10 text-zinc-900">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black">مدیریت اشتراک HEAVIX</h1>
            <p className="mt-2 text-sm text-zinc-500">خرید، ارتقا و تمدید اشتراک مستقل از ثبت هر آگهی انجام می‌شود.</p>
          </div>
          <Link href="/account/payments" className="text-sm font-bold text-orange-600 hover:underline">مشاهده پرداخت‌ها</Link>
        </div>

        <section className="mb-6 rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs text-zinc-500">اشتراک فعال حساب</p>
          <p className="mt-1 text-xl font-black">{currentPlanCode}</p>
          <p className="mt-2 text-sm leading-6 text-zinc-500">
            {currentPlanCode === "BASIC"
              ? "اشتراک پایه رایگان است و سقف آگهی عادی دارد. ویژه‌سازی هر آگهی پایه به‌صورت مستقل ۱۰۰٬۰۰۰ تومان هزینه دارد."
              : "آگهی‌های عادی از سهمیه عادی و آگهی‌های ویژه از اعتبار ویژه همین اشتراک استفاده می‌کنند. پس از اتمام اعتبار ویژه، خرید هر آگهی ویژه مازاد ۱۰۰٬۰۰۰ تومان است."}
          </p>
        </section>

        {loading ? <p className="rounded-xl bg-white p-6 text-sm text-zinc-500">در حال دریافت طرح‌ها و روش‌های پرداخت…</p> : (
          <>
            <div className="grid gap-3 md:grid-cols-3">
              {plans.map((plan) => (
                <button
                  type="button"
                  key={plan.id}
                  disabled={plan.code === "BASIC"}
                  onClick={() => { setSelectedPlanCode(plan.code); setError(null); }}
                  className={`rounded-2xl border p-5 text-right transition ${selectedPlanCode === plan.code ? "border-orange-500 bg-orange-50" : "border-zinc-200 bg-white"} disabled:cursor-default disabled:opacity-70`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black">{plan.nameFa}</span>
                    {currentPlanCode === plan.code && <span className="rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-bold text-emerald-700">اشتراک فعلی</span>}
                  </div>
                  <p className="mt-3 text-lg font-black text-orange-600">{plan.code === "BASIC" ? "رایگان" : money(plan.priceMonthly)}<span className="text-xs font-normal text-zinc-400"> / ماه</span></p>
                  <p className="mt-2 min-h-10 text-xs leading-5 text-zinc-500">{plan.description ?? ""}</p>
                  <div className="mt-4 space-y-1 text-xs text-zinc-600">
                    <p>آگهی عادی: {plan.monthlyOrdinaryListings} در ماه</p>
                    <p>اعتبار ویژه: {plan.featuredCredits} در ماه</p>
                    <p>آگهی فعال هم‌زمان: {plan.maxListings}</p>
                  </div>
                </button>
              ))}
            </div>

            {selectedPlan && selectedPlan.code !== "BASIC" && (
              <section className="mt-6 rounded-2xl border border-zinc-200 bg-white p-5">
                <h2 className="font-black">پرداخت {selectedPlan.nameFa}</h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setBillingPeriod("MONTHLY")} className={`rounded-lg px-4 py-2 text-sm font-bold ${billingPeriod === "MONTHLY" ? "bg-orange-500 text-white" : "bg-zinc-100 text-zinc-700"}`}>ماهانه</button>
                  <button type="button" disabled={!selectedPlan.priceYearly} onClick={() => setBillingPeriod("YEARLY")} className={`rounded-lg px-4 py-2 text-sm font-bold ${billingPeriod === "YEARLY" ? "bg-orange-500 text-white" : "bg-zinc-100 text-zinc-700"} disabled:opacity-40`}>سالانه</button>
                </div>
                <p className="mt-4 text-2xl font-black text-orange-600">{money(amount)}{billingPeriod === "MONTHLY" ? " / ماه" : " / سال"}</p>
                {!subscriptionCheckoutEnabled && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-800">{subscriptionCheckoutMessage}</p>}
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <button type="button" disabled={!subscriptionCheckoutEnabled || !manualAvailable} onClick={() => setPaymentMethod("MANUAL")} className={`rounded-xl border p-4 text-right ${paymentMethod === "MANUAL" ? "border-orange-500 bg-orange-50" : "border-zinc-200"} disabled:opacity-40`}>
                    <span className="block font-bold">کارت‌به‌کارت</span>
                    <span className="mt-1 block text-xs text-zinc-500">{manualAvailable ? "واریز و ارسال تصویر رسید" : "اطلاعات کارت توسط مدیر ثبت نشده است"}</span>
                  </button>
                  <button type="button" disabled={!subscriptionCheckoutEnabled || !zarinpalAvailable} onClick={() => setPaymentMethod("ZARINPAL")} className={`rounded-xl border p-4 text-right ${paymentMethod === "ZARINPAL" ? "border-orange-500 bg-orange-50" : "border-zinc-200"} disabled:opacity-40`}>
                    <span className="block font-bold">زرین‌پال</span>
                    <span className="mt-1 block text-xs text-zinc-500">{zarinpalAvailable ? "پرداخت آنلاین" : "پس از فعال‌سازی درگاه در دسترس خواهد بود"}</span>
                  </button>
                </div>
                <button type="button" onClick={purchase} disabled={!subscriptionCheckoutEnabled || submitting || (paymentMethod === "MANUAL" ? !manualAvailable : !zarinpalAvailable)} className="mt-5 flex h-12 w-full items-center justify-center rounded-xl bg-orange-500 font-black text-white hover:bg-orange-600 disabled:opacity-40">
                  {submitting ? "در حال ایجاد پرداخت…" : "ادامه و پرداخت اشتراک"}
                </button>
              </section>
            )}
          </>
        )}
        {error && <p role="alert" className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
      </main>
    </>
  );
}
