"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  console.error("[admin/store/procurement-orders] route error:", error);
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
      <p className="text-sm text-white/60">خطا در بارگذاری صفحه</p>
      <button
        onClick={reset}
        className="rounded-lg border border-white/20 px-4 py-2 text-xs font-bold text-white/70 transition hover:bg-white/5"
      >
        تلاش مجدد
      </button>
    </div>
  );
}
