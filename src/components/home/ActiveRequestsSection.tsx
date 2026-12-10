import Link from "next/link";
import { ArrowLeft, Clock, DollarSign, Flame, MapPin, Package, Tag } from "lucide-react";
import SectionTitle from "@/components/ui/SectionTitle";
import { formatCompactPrice } from "@/lib/format";

export type ActiveRequest = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  categoryName?: string | null;
  brandPref: string | null;
  brandName?: string | null;
  modelName?: string | null;
  serviceTypeName?: string | null;
  transaction: string;
  intent?: string | null;
  quantity?: number | null;
  budgetMin: string | null;
  budgetMax: string | null;
  city: string | null;
  province?: string | null;
  deadline: string | null;
  verified: boolean;
  publishedAt: string | null;
  image?: { url: string; alt: string | null } | null;
};

function requestIntentLabel(request: ActiveRequest): string {
  const intent = (request.intent || request.transaction || "").toUpperCase();
  switch (intent) {
    case "RENT": return "درخواست اجاره";
    case "SALE_AND_RENT": return "خرید یا اجاره";
    case "SERVICE_REQUEST": return "درخواست خدمات";
    case "PARTS_REQUEST": return "درخواست قطعات";
    case "SALE": return "درخواست خرید";
    default: return "درخواست بازار";
  }
}

export default function ActiveRequestsSection({
  requests,
  cmsConfig,
}: {
  requests: ActiveRequest[];
  cmsConfig?: { title?: string; subtitle?: string; description?: string };
}) {
  if (requests.length === 0) return null;

  return (
    <section className="relative overflow-hidden py-12" aria-labelledby="market-requests-title">
      <div className="mx-auto max-w-[1600px] px-6 lg:px-10">
        <SectionTitle
          align="center"
          subtitle={cmsConfig?.subtitle || "HEAVIX MARKET REQUESTS"}
          title={cmsConfig?.title || "درخواست‌های بازار"}
          description={cmsConfig?.description || "تقاضاهای واقعی خرید، اجاره و خدمات؛ مستقل از آگهی‌های فروش"}
        />
        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {requests.map((r) => {
            const category = r.categoryName || r.category;
            const brand = r.brandName || r.brandPref;
            const location = [r.city, r.province].filter(Boolean).join("، ");
            const budgetMin = r.budgetMin ? BigInt(r.budgetMin) : null;
            const budgetMax = r.budgetMax ? BigInt(r.budgetMax) : null;
            return (
              <Link
                key={r.id}
                href={`/requests/${encodeURIComponent(r.id)}`}
                className="group relative flex min-h-[220px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#141414] to-[#0a0a0a] p-5 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-[#F58220]/40 hover:shadow-[0_15px_50px_-12px_rgba(245,130,32,0.3)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F58220]"
              >
                <div className="absolute inset-x-0 top-0 h-0.5 origin-right scale-x-0 bg-gradient-to-r from-[#F58220] via-amber-400 to-[#F58220] transition-transform duration-500 group-hover:scale-x-100" />
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F58220]/15 px-2.5 py-1 text-[11px] font-bold text-[#F58220] ring-1 ring-[#F58220]/25">
                    <Tag className="h-3 w-3" />
                    {requestIntentLabel(r)}
                  </span>
                  {r.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/15 px-2 py-0.5 text-[10px] font-bold text-teal-400 ring-1 ring-teal-500/25">
                      تأییدشده
                    </span>
                  )}
                </div>

                <div className="flex flex-1 gap-3">
                  {r.image?.url && (
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-black/40">
                      <img src={r.image.url} alt={r.image.alt || r.title} loading="lazy" className="h-full w-full object-cover" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-2 min-h-[48px] text-base font-bold leading-6 text-white transition-colors group-hover:text-[#F58220]">{r.title}</h3>
                    {r.description && <p className="mt-1 line-clamp-2 text-xs leading-5 text-white/40">{r.description}</p>}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-white/55">
                  {category && <span className="inline-flex items-center gap-1"><Tag className="h-3 w-3 text-[#F58220]" />{category}</span>}
                  {brand && <span className="inline-flex items-center gap-1"><Package className="h-3 w-3 text-[#F58220]" />{brand}{r.modelName ? ` · ${r.modelName}` : ""}</span>}
                  {r.serviceTypeName && <span>{r.serviceTypeName}</span>}
                  {location && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3 text-[#F58220]" />{location}</span>}
                  {r.quantity && <span>تعداد: {r.quantity.toLocaleString("fa-IR")}</span>}
                  {r.deadline && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3 text-[#F58220]" />مهلت: {r.deadline}</span>}
                </div>

                {(budgetMin !== null || budgetMax !== null) && (
                  <div className="mt-3 flex items-center gap-1.5 border-t border-white/10 pt-3 text-sm">
                    <DollarSign className="h-4 w-4 text-[#F58220]" />
                    <span className="text-white/60">بودجه:</span>
                    <span className="font-bold text-[#F58220]">
                      {budgetMin !== null && formatCompactPrice(budgetMin)}
                      {budgetMin !== null && budgetMax !== null && " — "}
                      {budgetMax !== null && formatCompactPrice(budgetMax)}
                    </span>
                  </div>
                )}
                <span className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#F58220]">
                  مشاهده جزئیات و پاسخ به درخواست <ArrowLeft className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link href="/requests/new" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#F58220] px-8 text-sm font-bold text-white transition hover:bg-[#ff8c38]">
            <Flame className="h-4 w-4" />ثبت درخواست بازار
          </Link>
          <Link href="/requests" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-8 text-sm font-bold text-white transition hover:border-[#F58220]/30 hover:bg-white/10">
            همه درخواست‌ها<ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
