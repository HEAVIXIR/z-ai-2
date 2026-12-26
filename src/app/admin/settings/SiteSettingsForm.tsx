"use client";

import { useState, useEffect } from "react";
import {
  Loader2, Save, FileText, Phone, Newspaper, AlertCircle, CreditCard, ShieldCheck,
} from "lucide-react";

type SiteSettings = {
  about: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  workingHours: string | null;
  copyright: string | null;
  newsletterEnabled: boolean;
  manualPaymentEnabled: boolean;
  manualPaymentCardNumber: string | null;
  manualPaymentCardholder: string | null;
  zarinpalEnabled: boolean;
  zarinpalConfigured: boolean;
};

const DEFAULTS: SiteSettings = {
  about: null, phone: null, email: null, address: null, workingHours: null,
  copyright: null, newsletterEnabled: true, manualPaymentEnabled: true,
  manualPaymentCardNumber: null, manualPaymentCardholder: null,
  zarinpalEnabled: false, zarinpalConfigured: false,
};

export default function SiteSettingsForm() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULTS);
  const [merchantId, setMerchantId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/site-settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) setSettings({ ...DEFAULTS, ...d.settings });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const set = (k: keyof SiteSettings, v: string | boolean) =>
    setSettings((s) => ({ ...s, [k]: v }));

  const save = async () => {
    setSaving(true); setMsg(null); setError(null);
    try {
      const res = await fetch("/api/admin/site-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...settings, zarinpalMerchantId: merchantId.trim() || undefined }),
      });
      const d = await res.json();
      if (d.ok) {
        setMsg("تنظیمات پرداخت با موفقیت ذخیره شد.");
        if (d.settings) setSettings({ ...DEFAULTS, ...d.settings });
        if (merchantId.trim()) setMerchantId("");
      } else setError(d.error || "ذخیره تنظیمات ناموفق بود.");
    } catch { setError("خطای شبکه"); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-[#F58220]" /></div>;

  const inputCls = "h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-800 outline-none focus:border-[#F58220]";
  const labelCls = "mb-1.5 block text-xs font-bold text-zinc-500";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-zinc-900">تنظیمات سایت و پرداخت</h2>
          <p className="mt-1 text-sm text-zinc-500">اطلاعات عمومی، کارت‌به‌کارت و اتصال درگاه زرین‌پال.</p>
        </div>
        <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#F58220] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} ذخیره
        </button>
      </div>
      {msg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-700">{msg}</div>}
      {error && <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700"><AlertCircle className="h-4 w-4" />{error}</div>}

      <div className="grid gap-5 md:grid-cols-2">
        <Section icon={FileText} title="درباره ما و کپی‌رایت">
          <div><label className={labelCls}>متن درباره‌ما</label><textarea value={settings.about || ""} onChange={(e) => set("about", e.target.value)} className={`${inputCls} h-28 resize-none py-2`} /></div>
          <div><label className={labelCls}>کپی‌رایت</label><input value={settings.copyright || ""} onChange={(e) => set("copyright", e.target.value)} className={inputCls} /></div>
        </Section>
        <Section icon={Phone} title="اطلاعات تماس">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className={labelCls}>تلفن</label><input value={settings.phone || ""} onChange={(e) => set("phone", e.target.value)} className={inputCls} dir="ltr" /></div>
            <div><label className={labelCls}>ایمیل</label><input value={settings.email || ""} onChange={(e) => set("email", e.target.value)} className={inputCls} dir="ltr" /></div>
          </div>
          <div><label className={labelCls}>نشانی</label><input value={settings.address || ""} onChange={(e) => set("address", e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>ساعات کاری</label><input value={settings.workingHours || ""} onChange={(e) => set("workingHours", e.target.value)} className={inputCls} /></div>
        </Section>

        <Section icon={CreditCard} title="کارت‌به‌کارت آگهی‌ها">
          <Toggle checked={settings.manualPaymentEnabled} onChange={(v) => set("manualPaymentEnabled", v)} title="فعال‌بودن پرداخت کارت‌به‌کارت" description="کاربران می‌توانند رسید انتقال وجه را برای بررسی مدیر ارسال کنند." />
          <div><label className={labelCls}>شماره کارت مقصد (۱۶ رقم)</label><input inputMode="numeric" dir="ltr" maxLength={19} value={settings.manualPaymentCardNumber || ""} onChange={(e) => set("manualPaymentCardNumber", e.target.value)} placeholder="شماره کارت را وارد کنید" className={inputCls} /></div>
          <div><label className={labelCls}>نام صاحب کارت</label><input value={settings.manualPaymentCardholder || ""} onChange={(e) => set("manualPaymentCardholder", e.target.value)} placeholder="نام و نام خانوادگی صاحب کارت" className={inputCls} /></div>
          {!settings.manualPaymentCardNumber || !settings.manualPaymentCardholder ? <p className="text-xs leading-6 text-amber-700">تا زمانی که شماره کارت و نام صاحب کارت تکمیل نشود، پرداخت کارت‌به‌کارت برای کاربران در دسترس نخواهد بود.</p> : null}
        </Section>

        <Section icon={ShieldCheck} title="درگاه زرین‌پال">
          <div className="flex items-center justify-between rounded-xl border border-zinc-100 bg-zinc-50 p-3">
            <div><div className="text-sm font-bold text-zinc-800">وضعیت اتصال</div><div className="mt-1 text-xs text-zinc-500">{settings.zarinpalConfigured ? "شناسه پذیرنده ثبت شده است" : "هنوز شناسه پذیرنده ثبت نشده است"}</div></div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${settings.zarinpalEnabled && settings.zarinpalConfigured ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{settings.zarinpalEnabled && settings.zarinpalConfigured ? "فعال" : "در حال راه‌اندازی"}</span>
          </div>
          <div><label className={labelCls}>Merchant ID / شناسه پذیرنده</label><input value={merchantId} onChange={(e) => setMerchantId(e.target.value)} dir="ltr" autoComplete="off" placeholder={settings.zarinpalConfigured ? "برای جایگزینی، شناسه جدید را وارد کنید" : "شناسه پذیرنده زرین‌پال"} className={inputCls} /></div>
          <p className="text-xs leading-6 text-zinc-500">شناسه فقط هنگام ذخیره به‌صورت رمزنگاری‌شده ثبت می‌شود و پس از ذخیره دوباره نمایش داده نخواهد شد. با ثبت شناسه معتبر، درگاه به‌طور خودکار آماده فعال‌شدن می‌شود؛ اولین درخواست واقعی نیز پاسخ پذیرنده را بررسی می‌کند.</p>
          <Toggle checked={settings.zarinpalEnabled} onChange={(v) => set("zarinpalEnabled", v)} title="فعال‌سازی زرین‌پال پس از ثبت شناسه" description="تا پیش از ثبت شناسه پذیرنده، این گزینه امکان فعال‌شدن ندارد." />
        </Section>

        <Section icon={Newspaper} title="خبرنامه">
          <Toggle checked={settings.newsletterEnabled} onChange={(v) => set("newsletterEnabled", v)} title="نمایش فرم خبرنامه در فوتر" description="در صورت فعال‌بودن، فرم عضویت در خبرنامه در فوتر سایت نمایش داده می‌شود." />
        </Section>
      </div>
    </div>
  );
}

function Toggle({ checked, onChange, title, description }: { checked: boolean; onChange: (value: boolean) => void; title: string; description: string }) {
  return <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-100 bg-zinc-50/60 p-4"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-4 w-4 accent-[#F58220]" /><span><span className="block text-sm font-bold text-zinc-800">{title}</span><span className="mt-1 block text-xs leading-5 text-zinc-500">{description}</span></span></label>;
}

function Section({ icon: Icon, title, children }: { icon: any; title: string; children: React.ReactNode }) {
  return <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"><h3 className="mb-4 flex items-center gap-2 text-sm font-black text-zinc-700"><Icon className="h-4 w-4 text-[#F58220]" />{title}</h3><div className="space-y-4">{children}</div></div>;
}
