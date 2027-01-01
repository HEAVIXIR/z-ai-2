"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, Smartphone, ShieldCheck, Loader2, ArrowLeft } from "lucide-react";
import { TurnstileChallenge } from "@/components/auth/TurnstileChallenge";

export default function VerifyEmailRecoveryPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [emailDeliveryFailed, setEmailDeliveryFailed] = useState(false);
  const [verificationMethod, setVerificationMethod] = useState<"email" | "mobile">("email");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const inputClass =
    "h-12 w-full rounded-xl border border-white/10 bg-black/50 px-4 text-sm text-white outline-none focus:border-[#F58220] placeholder:text-white/30";

  async function requestCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json();
      if (data.alreadyVerified) {
        setVerified(true);
        setMessage("ایمیل این حساب قبلاً تأیید شده است؛ اکنون وارد شوید.");
      } else if (res.ok && data.ok) {
        setSent(true);
        setEmailDeliveryFailed(false);
        setVerificationMethod("email");
        setMessage(data.message || "اگر حساب تأییدنشده‌ای با این ایمیل وجود داشته باشد، کد تازه ارسال می‌شود.");
      } else {
        setEmailDeliveryFailed(true);
        setError(data.error || "ارسال کد انجام نشد. کمی بعد دوباره تلاش کنید.");
      }
    } catch {
      setEmailDeliveryFailed(true);
      setError("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
    } finally {
      setBusy(false);
    }
  }

  async function requestSmsCode() {
    if (!turnstileToken) {
      setError("ابتدا تأیید امنیتی را تکمیل کنید.");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/auth/send-mobile-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), turnstileToken }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        if (data.alreadyVerified) {
          setVerified(true);
          setMessage("شماره موبایل این حساب قبلاً تأیید شده است؛ اکنون وارد شوید.");
          return;
        }
        setSent(true);
        setVerificationMethod("mobile");
        setCode("");
        setMessage(data.message || "اگر حساب واجد شرایط باشد، کد به موبایل ثبت‌شده ارسال می‌شود.");
      } else {
        setError(data.error || "ارسال پیامک انجام نشد.");
      }
    } catch {
      setError("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
    } finally {
      setTurnstileToken(null);
      setTurnstileResetKey((value) => value + 1);
      setBusy(false);
    }
  }

  async function verifyCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(verificationMethod === "mobile" ? "/api/auth/verify-mobile" : "/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), code: code.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setVerified(true);
        setMessage(data.message || (verificationMethod === "mobile" ? "شماره موبایل تأیید شد و حساب فعال شد." : "ایمیل تأیید شد. اکنون وارد شوید."));
      } else {
        setError(data.error || "تأیید کد انجام نشد.");
      }
    } catch {
      setError("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main dir="rtl" className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b0b0b] px-4 py-12">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_50%_at_50%_30%,rgba(245,130,32,0.12),transparent_70%)]" />
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-gradient-to-b from-[#161616] to-[#0c0c0c] p-7 shadow-2xl">
        <div className="mb-5 flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F58220]/15">
            {verified ? <ShieldCheck className="h-7 w-7 text-[#F58220]" /> : verificationMethod === "mobile" ? <Smartphone className="h-7 w-7 text-[#F58220]" /> : <Mail className="h-7 w-7 text-[#F58220]" />}
          </div>
        </div>
        <h1 className="text-center text-xl font-black text-white">بازیابی تأیید حساب</h1>
        <p className="mt-2 text-center text-xs leading-6 text-white/50">
          همان ایمیلی را وارد کنید که هنگام ثبت‌نام استفاده کردید. نیازی به ثبت‌نام دوباره نیست.
        </p>

        {message && <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-center text-sm text-emerald-300">{message}</div>}
        {error && <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-300">{error}</div>}

        {!verified && (
          <form onSubmit={requestCode} className="mt-6 space-y-3">
            <label className="block text-xs font-bold text-white/60">ایمیل ثبت‌نام</label>
            <input type="email" required dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass + " text-left"} placeholder="you@example.com" />
            <button type="submit" disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F58220] text-sm font-bold text-white disabled:opacity-50">
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Mail className="h-4 w-4" />}
              {busy ? "در حال ارسال..." : sent && verificationMethod === "email" ? "ارسال دوباره کد ایمیل" : "ارسال کد تأیید ایمیل"}
            </button>
            {(emailDeliveryFailed || sent) && (
              <TurnstileChallenge onToken={setTurnstileToken} resetKey={turnstileResetKey} />
            )}
            {(emailDeliveryFailed || sent) && verificationMethod === "email" && (
              <button type="button" onClick={requestSmsCode} disabled={busy || !turnstileToken} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#F58220]/40 bg-[#F58220]/10 text-xs font-bold text-[#F58220] disabled:opacity-50">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Smartphone className="h-4 w-4" />}
                اگر کد ایمیل را دریافت نکردید، به موبایل ارسال کنید
              </button>
            )}
            {(emailDeliveryFailed || sent) && (
              <p className="mt-2 text-center text-[10px] text-white/40">
                ارسال پیامک ممکن است طبق تعرفهٔ SMS.ir هزینه داشته باشد.
              </p>
            )}
            {verificationMethod === "mobile" && (
              <button type="button" onClick={requestSmsCode} disabled={busy || !turnstileToken} className="flex h-10 w-full items-center justify-center gap-2 text-xs font-bold text-[#F58220] disabled:opacity-50">
                <Smartphone className="h-4 w-4" />
                ارسال مجدد کد پیامک
              </button>
            )}
          </form>
        )}

        {sent && !verified && (
          <form onSubmit={verifyCode} className="mt-5 space-y-3 border-t border-white/10 pt-5">
            <label className="block text-xs font-bold text-white/60">{verificationMethod === "mobile" ? "کد ۶ رقمی پیامک" : "کد ۶ رقمی ایمیل"}</label>
            <input value={code} onChange={(e) => setCode(e.target.value.replace(/[^0-9۰-۹٠-٩]/g, "").slice(0, 6))} required inputMode="numeric" dir="ltr" maxLength={6} className={inputClass + " text-center text-2xl font-black tracking-[0.5em]"} placeholder="------" />
            <button type="submit" disabled={busy || code.length !== 6} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#F58220]/50 bg-[#F58220]/10 text-sm font-bold text-white disabled:opacity-50">
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              تأیید و فعال‌سازی حساب
            </button>
          </form>
        )}

        {verified && <Link href="/login" className="mt-5 flex h-12 w-full items-center justify-center rounded-xl bg-[#F58220] text-sm font-bold text-white">رفتن به صفحه ورود</Link>}

        <div className="mt-6 flex items-center justify-center gap-4 text-xs">
          <Link href="/login" className="text-white/50 hover:text-[#F58220]">ورود</Link>
          <span className="text-white/20">|</span>
          <Link href="/" className="inline-flex items-center gap-1 text-white/50 hover:text-[#F58220]"><ArrowLeft className="h-3 w-3" /> بازگشت به سایت</Link>
        </div>
      </section>
    </main>
  );
}
