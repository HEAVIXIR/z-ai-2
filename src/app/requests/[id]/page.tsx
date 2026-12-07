import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Clock, MapPin, Package, Tag } from "lucide-react";
import { getWanted } from "@/lib/wanted-service";
import { formatCompactPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

function intentLabel(intent: string | null, legacy: string): string {
  switch ((intent || legacy || "").toUpperCase()) {
    case "SALE": return "درخواست خرید";
    case "RENT": return "درخواست اجاره";
    case "SALE_AND_RENT": return "درخواست خرید یا اجاره";
    case "SERVICE_REQUEST": return "درخواست خدمات";
    default: return "درخواست بازار";
  }
}

export default async function MarketRequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let request;
  try {
    request = await getWanted(id);
  } catch {
    notFound();
  }

  // A public detail URL must never disclose pending, rejected, unpublished,
  // or expired requests, even when a caller knows the record ID.
  const now = Date.now();
  if (
    request.status !== "ACTIVE" ||
    !request.publishedAt ||
    request.publishedAt.getTime() > now ||
    (request.expiresAt && request.expiresAt.getTime() <= now)
  ) {
    notFound();
  }

  const location = [request.city, request.province].filter(Boolean).join("، ");
  const budgetMin = request.budgetMin ? BigInt(request.budgetMin) : null;
  const budgetMax = request.budgetMax ? BigInt(request.budgetMax) : null;

  return (
    <main dir="rtl" className="min-h-screen bg-[#0b0b0b] px-4 py-12 text-white sm:px-8">
      <article className="mx-auto max-w-5xl">
        <Link href="/requests" className="mb-8 inline-flex items-center gap-2 text-sm text-white/55 transition hover:text-[#F58220]">
          <ArrowRight className="h-4 w-4" /> بازگشت به درخواست‌های بازار
        </Link>
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#171717] to-[#0d0d0d] p-6 sm:p-9">
          <span className="inline-flex rounded-full bg-[#F58220]/15 px-3 py-1 text-xs font-bold text-[#F58220]">
            {intentLabel(request.intent, request.transaction)}
          </span>
          {request.verified && <span className="mr-2 inline-flex rounded-full bg-teal-500/15 px-3 py-1 text-xs font-bold text-teal-400">درخواست تأییدشده</span>}
          <h1 className="mt-5 text-2xl font-black leading-relaxed sm:text-3xl">{request.title}</h1>
          {request.description && <p className="mt-5 whitespace-pre-line text-sm leading-8 text-white/65">{request.description}</p>}

          {request.images.length > 0 && (
            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {request.images.map((image) => (
                <div key={image.id} className="aspect-[4/3] overflow-hidden rounded-xl border border-white/10 bg-black/30">
                  <img src={image.url} alt={image.alt || request.title} loading="lazy" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
          )}

          <div className="mt-8 grid gap-4 border-t border-white/10 pt-6 sm:grid-cols-2">
            {(request.categoryName || request.category) && <div className="flex items-start gap-3"><Tag className="mt-1 h-4 w-4 text-[#F58220]" /><div><p className="text-xs text-white/40">دسته‌بندی</p><p className="mt-1 text-sm font-bold">{request.categoryName || request.category}</p></div></div>}
            {(request.brandName || request.brandPref || request.modelName) && <div className="flex items-start gap-3"><Package className="mt-1 h-4 w-4 text-[#F58220]" /><div><p className="text-xs text-white/40">برند و مدل</p><p className="mt-1 text-sm font-bold">{[request.brandName || request.brandPref, request.modelName].filter(Boolean).join(" · ")}</p></div></div>}
            {request.serviceTypeName && <div><p className="text-xs text-white/40">نوع خدمات</p><p className="mt-1 text-sm font-bold">{request.serviceTypeName}</p></div>}
            {request.quantity && <div><p className="text-xs text-white/40">تعداد موردنیاز</p><p className="mt-1 text-sm font-bold">{request.quantity.toLocaleString("fa-IR")}</p></div>}
            {location && <div className="flex items-start gap-3"><MapPin className="mt-1 h-4 w-4 text-[#F58220]" /><div><p className="text-xs text-white/40">محدوده درخواست</p><p className="mt-1 text-sm font-bold">{location}</p></div></div>}
            {request.deadline && <div className="flex items-start gap-3"><Clock className="mt-1 h-4 w-4 text-[#F58220]" /><div><p className="text-xs text-white/40">مهلت پاسخ</p><p className="mt-1 text-sm font-bold">{request.deadline}</p></div></div>}
          </div>

          {(budgetMin !== null || budgetMax !== null) && (
            <div className="mt-7 rounded-2xl border border-[#F58220]/20 bg-[#F58220]/[0.06] p-5">
              <p className="text-xs text-white/45">بودجه اعلام‌شده</p>
              <p className="mt-2 text-xl font-black text-[#F58220]">
                {budgetMin !== null ? formatCompactPrice(budgetMin) : "بدون حداقل"}
                {budgetMin !== null && budgetMax !== null ? " تا " : ""}
                {budgetMax !== null ? formatCompactPrice(budgetMax) : ""}
              </p>
            </div>
          )}

          <div className="mt-8 rounded-2xl border border-white/10 bg-black/20 p-5">
            <h2 className="text-base font-bold">پاسخ به این درخواست</h2>
            <p className="mt-2 text-sm leading-7 text-white/50">برای حفظ حریم خصوصی، اطلاعات تماس درخواست‌دهنده در صفحه عمومی نمایش داده نمی‌شود. ارتباط باید از مسیر امن حساب کاربری و سامانه پاسخ‌گویی انجام شود.</p>
            <Link href="/login" className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-[#F58220] px-6 text-sm font-bold text-white transition hover:bg-[#ff8c38]">ورود برای پیگیری درخواست</Link>
          </div>
        </div>
      </article>
    </main>
  );
}
