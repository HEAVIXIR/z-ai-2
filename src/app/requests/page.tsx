import Link from "next/link";
import { ArrowLeft, Clock, MapPin, Package, Tag } from "lucide-react";
import { listWanted } from "@/lib/wanted-service";
import { formatCompactPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

const INTENTS = [
  { value: "ALL", label: "همه درخواست‌ها" },
  { value: "SALE", label: "خرید" },
  { value: "RENT", label: "اجاره" },
  { value: "SALE_AND_RENT", label: "خرید یا اجاره" },
  { value: "SERVICE_REQUEST", label: "خدمات" },
] as const;

function intentLabel(intent: string | null, legacy: string): string {
  switch ((intent || legacy || "").toUpperCase()) {
    case "SALE": return "درخواست خرید";
    case "RENT": return "درخواست اجاره";
    case "SALE_AND_RENT": return "درخواست خرید یا اجاره";
    case "SERVICE_REQUEST": return "درخواست خدمات";
    default: return "درخواست بازار";
  }
}

export default async function MarketRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ intent?: string; page?: string }>;
}) {
  const params = await searchParams;
  const selectedIntent = INTENTS.some((item) => item.value === params.intent) ? params.intent! : "ALL";
  const pageSize = 24;
  const parsedPage = Number(params.page);
  const currentPage = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const { items: requests, total } = await listWanted({
    status: "ACTIVE",
    intent: selectedIntent === "ALL" ? null : selectedIntent,
    limit: pageSize,
    offset: (currentPage - 1) * pageSize,
  });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <main dir="rtl" className="min-h-screen bg-[#0b0b0b] px-4 py-12 text-white sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-bold tracking-widest text-[#F58220]">HEAVIX MARKET REQUESTS</p>
            <h1 className="text-3xl font-black">درخواست‌های بازار</h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-white/55">
              تقاضاهای منتشرشده خرید، اجاره و خدمات را ببینید و درخواست مناسب را پیگیری کنید.
            </p>
          </div>
          <Link href="/requests/new" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F58220] px-5 text-sm font-bold text-white hover:bg-[#ff8c38]">
            ثبت درخواست جدید <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        <nav aria-label="فیلتر نوع درخواست" className="mb-8 flex flex-wrap gap-2">
          {INTENTS.map((item) => (
            <Link
              key={item.value}
              href={item.value === "ALL" ? "/requests" : `/requests?intent=${item.value}`}
              aria-current={selectedIntent === item.value ? "page" : undefined}
              className={`rounded-full border px-4 py-2 text-xs font-bold transition ${selectedIntent === item.value ? "border-[#F58220] bg-[#F58220]/15 text-[#F58220]" : "border-white/10 bg-white/[0.03] text-white/60 hover:border-white/25"}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <p className="mb-4 text-xs text-white/40">{total.toLocaleString("fa-IR")} درخواست فعال · صفحه {currentPage.toLocaleString("fa-IR")} از {pageCount.toLocaleString("fa-IR")}</p>
        {requests.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center">
            <h2 className="text-lg font-bold">درخواستی در این گروه منتشر نشده است</h2>
            <p className="mt-2 text-sm text-white/45">می‌توانید درخواست خود را ثبت کنید تا پس از تأیید منتشر شود.</p>
            <Link href="/requests/new" className="mt-5 inline-flex rounded-xl bg-[#F58220] px-5 py-3 text-sm font-bold">ثبت درخواست</Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {requests.map((request) => (
              <Link key={request.id} href={`/requests/${encodeURIComponent(request.id)}`} className="group rounded-2xl border border-white/10 bg-gradient-to-br from-[#171717] to-[#0d0d0d] p-5 transition hover:-translate-y-1 hover:border-[#F58220]/40">
                <span className="inline-flex rounded-full bg-[#F58220]/15 px-3 py-1 text-[11px] font-bold text-[#F58220]">{intentLabel(request.intent, request.transaction)}</span>
                <h2 className="mt-4 line-clamp-2 text-base font-bold leading-7 transition group-hover:text-[#F58220]">{request.title}</h2>
                {request.description && <p className="mt-2 line-clamp-2 text-xs leading-6 text-white/45">{request.description}</p>}
                <div className="mt-4 flex flex-wrap gap-3 text-xs text-white/55">
                  {(request.categoryName || request.category) && <span className="inline-flex items-center gap-1"><Tag className="h-3 w-3 text-[#F58220]" />{request.categoryName || request.category}</span>}
                  {(request.brandName || request.brandPref || request.modelName) && <span className="inline-flex items-center gap-1"><Package className="h-3 w-3 text-[#F58220]" />{[request.brandName || request.brandPref, request.modelName].filter(Boolean).join(" · ")}</span>}
                  {(request.city || request.province) && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3 text-[#F58220]" />{[request.city, request.province].filter(Boolean).join("، ")}</span>}
                  {request.deadline && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3 text-[#F58220]" />مهلت: {request.deadline}</span>}
                  {request.quantity && <span>تعداد: {request.quantity.toLocaleString("fa-IR")}</span>}
                </div>
                {(request.budgetMin || request.budgetMax) && <p className="mt-4 border-t border-white/10 pt-3 text-sm font-bold text-[#F58220]">بودجه: {request.budgetMin ? formatCompactPrice(BigInt(request.budgetMin)) : "—"}{request.budgetMax ? ` تا ${formatCompactPrice(BigInt(request.budgetMax))}` : ""}</p>}
                <span className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#F58220]">مشاهده جزئیات <ArrowLeft className="h-3 w-3" /></span>
              </Link>
            ))}
          </div>
        )}
        {pageCount > 1 && (
          <nav aria-label="صفحه‌بندی درخواست‌ها" className="mt-8 flex items-center justify-center gap-3">
            {currentPage > 1 && (
              <Link href={`/requests?${selectedIntent === "ALL" ? "" : `intent=${selectedIntent}&`}page=${currentPage - 1}`} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:border-[#F58220]/40">صفحه قبل</Link>
            )}
            {currentPage < pageCount && (
              <Link href={`/requests?${selectedIntent === "ALL" ? "" : `intent=${selectedIntent}&`}page=${currentPage + 1}`} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:border-[#F58220]/40">صفحه بعد</Link>
            )}
          </nav>
        )}
      </div>
    </main>
  );
}
