"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import BrandLiveSearch from "./BrandLiveSearch";
import { Building2, MapPin, Search, ShieldCheck, Star } from "lucide-react";
import { toFa } from "@/lib/format";
import { BRAND_TYPE_LABELS, VERIFICATION_LABELS, verificationBadgeClass } from "@/lib/brand-labels";

type BrandRow = {
  id: string;
  slug: string;
  name: string;
  nameEn: string | null;
  country: string | null;
  logoUrl: string | null;
  type: string | null;
  verification: string;
  featured: boolean;
  listingsCount: number;
};
type Filters = {
  industries: Array<{ key: string; nameFa: string }>;
  countries: Array<{ country: string | null }>;
  allTypes: Array<{ type: string | null }>;
};

export default function BrandDirectoryClient() {
  const [brands, setBrands] = useState<BrandRow[]>([]);
  const [filters, setFilters] = useState<Filters>({ industries: [], countries: [], allTypes: [] });
  const [industry, setIndustry] = useState("");
  const [country, setCountry] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const [filtersReady, setFiltersReady] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setIndustry(params.get("industry") ?? "");
    setCountry(params.get("country") ?? "");
    setType(params.get("type") ?? "");
    const requestedPage = Number.parseInt(params.get("page") ?? "1", 10);
    setPage(Number.isSafeInteger(requestedPage) ? Math.min(100, Math.max(1, requestedPage)) : 1);
    setFiltersReady(true);
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    const params = new URLSearchParams();
    if (industry) params.set("industry", industry);
    if (country) params.set("country", country);
    if (type) params.set("type", type);
    params.set("page", String(page));
    const query = params.toString();
    window.history.replaceState(null, "", query ? "/brands?" + query : "/brands");

    const controller = new AbortController();
    setLoading(true);
    setError(false);
    fetch("/api/brands/directory?" + params.toString(), { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("directory request failed");
        return response.json();
      })
      .then((payload) => {
        if (!payload?.ok || !Array.isArray(payload.brands)) throw new Error("invalid directory response");
        setBrands(payload.brands);
        setFilters(payload.filters ?? { industries: [], countries: [], allTypes: [] });
        setHasNextPage(Boolean(payload.hasNextPage));
      })
      .catch((cause) => {
        if (cause instanceof Error && cause.name === "AbortError") return;
        setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [industry, country, type, page, filtersReady, reloadToken]);

  const countryList = filters.countries.map((item) => item.country).filter((value): value is string => Boolean(value));
  const typeList = filters.allTypes.map((item) => item.type).filter((value): value is string => Boolean(value));
  const featuredCount = brands.filter((brand) => brand.featured).length;

  return (
    <div className="site-theme flex min-h-screen flex-col bg-[#0b0b0b]">
      <Header categories={[]} deferNonessentialDataUntilInteraction />
      <main className="flex-1 pt-28">
        <section className="relative overflow-hidden border-b border-white/[0.06] bg-gradient-to-b from-[#111] to-[#0b0b0b]">
          <div className="mx-auto max-w-[1400px] px-6 py-14 lg:px-10 lg:py-20">
            <nav className="mb-6 flex items-center gap-2 text-xs text-white/40">
              <Link href="/" className="hover:text-[#F58220]">خانه</Link>
              <span>‹</span>
              <span className="text-white/60">دایرکتوری برندها</span>
            </nav>
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#F58220]/20 bg-[#F58220]/[0.06] px-3 py-1 text-[11px] font-bold tracking-wider text-[#F58220]">
              <Star className="h-3 w-3 fill-current" /> HEAVIX BRAND DIRECTORY
            </span>
            <h1 className="text-4xl font-black leading-tight text-white lg:text-5xl">دایرکتوری برندهای صنعتی هویکس</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-white/50">
              مرجع برندهای ماشین‌آلات، قطعات و تجهیزات صنعتی؛ جستجو با نام فارسی، انگلیسی و نام‌های جایگزین.
            </p>
            <div className="mt-8 max-w-2xl"><BrandLiveSearch /></div>
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
              <div><p className="text-2xl font-black text-[#F58220]">{toFa(brands.length)}</p><p className="text-[11px] text-white/40">برند در این صفحه</p></div>
              <div><p className="text-2xl font-black text-[#F58220]">{toFa(filters.industries.length)}</p><p className="text-[11px] text-white/40">صنعت</p></div>
              <div><p className="text-2xl font-black text-[#F58220]">{toFa(countryList.length)}</p><p className="text-[11px] text-white/40">کشور</p></div>
              <div><p className="text-2xl font-black text-[#F58220]">{toFa(featuredCount)}</p><p className="text-[11px] text-white/40">برند ویژه در این صفحه</p></div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-[1400px] px-6 py-10 lg:px-10">
          <form onSubmit={(event) => { event.preventDefault(); setPage(1); }} className="mb-8 grid gap-4 rounded-3xl border border-white/10 bg-[#111] p-5 md:grid-cols-3">
            <label className="block">
              <span className="mb-2 block text-[11px] font-bold text-white/40">صنعت</span>
              <select value={industry} onChange={(event) => { setIndustry(event.target.value); setPage(1); }} className="h-11 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-sm text-white">
                <option value="">همه صنایع</option>
                {filters.industries.map((item) => <option key={item.key} value={item.key}>{item.nameFa}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-[11px] font-bold text-white/40">کشور</span>
              <select value={country} onChange={(event) => { setCountry(event.target.value); setPage(1); }} className="h-11 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-sm text-white">
                <option value="">همه کشورها</option>
                {countryList.map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-2 block text-[11px] font-bold text-white/40">نوع برند</span>
              <select value={type} onChange={(event) => { setType(event.target.value); setPage(1); }} className="h-11 w-full rounded-xl border border-white/10 bg-black/50 px-3 text-sm text-white">
                <option value="">همه انواع</option>
                {typeList.map((value) => <option key={value} value={value}>{BRAND_TYPE_LABELS[value] ?? value}</option>)}
              </select>
            </label>
            <div className="flex items-center gap-3 md:col-span-3">
              <button type="submit" className="rounded-full bg-[#F58220] px-5 py-2.5 text-xs font-black text-white">اعمال فیلترها</button>
              {(industry || country || type) && <button type="button" onClick={() => { setIndustry(""); setCountry(""); setType(""); setPage(1); }} className="text-xs font-bold text-white/55">حذف همه فیلترها</button>}
            </div>
          </form>

          <div className="mb-5 text-sm text-white/50"><span className="font-bold text-white">{toFa(brands.length)}</span> برند در این صفحه</div>
          {loading ? (
            <div className="rounded-3xl border border-white/10 bg-[#111] p-12 text-center text-sm text-white/50">در حال بارگذاری برندها…</div>
          ) : error ? (
            <div role="alert" className="rounded-3xl border border-rose-500/30 bg-[#111] p-12 text-center">
              <p className="text-sm text-rose-300">بارگذاری دایرکتوری برندها ناموفق بود.</p>
              <button type="button" onClick={() => setReloadToken((value) => value + 1)} className="mt-4 rounded-full bg-[#F58220] px-5 py-2 text-xs font-bold text-white">تلاش دوباره</button>
            </div>
          ) : brands.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-white/10 bg-[#111] p-12 text-center">
              <Search className="mx-auto mb-3 h-10 w-10 text-white/30" />
              <p className="text-sm text-white/40">برندی با این فیلترها یافت نشد.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {brands.map((brand) => <BrandCard key={brand.id} brand={brand} />)}
            </div>
          )}

          {(page > 1 || hasNextPage) && (
            <nav aria-label="صفحه‌بندی برندها" className="mt-8 flex items-center justify-center gap-3">
              {page > 1 && <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold text-white/70">صفحه قبل</button>}
              <span className="text-xs text-white/45">صفحه {toFa(page)}</span>
              {hasNextPage && <button type="button" onClick={() => setPage((value) => value + 1)} className="rounded-full border border-[#F58220]/40 bg-[#F58220]/10 px-4 py-2 text-xs font-bold text-[#F58220]">صفحه بعد</button>}
            </nav>
          )}
        </div>
      </main>
      <Footer settings={null} />
    </div>
  );
}

function BrandCard({ brand }: { brand: BrandRow }) {
  const verification = VERIFICATION_LABELS[brand.verification];
  const showVerification = verification && verification.level !== "none" && verification.label;
  const typeLabel = brand.type ? BRAND_TYPE_LABELS[brand.type] ?? null : null;
  return (
    <Link href={"/brands/" + encodeURIComponent(brand.slug)} className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111] p-5 transition-all hover:-translate-y-1 hover:border-[#F58220]/40">
      {brand.featured && <span className="absolute left-3 top-3 rounded-full bg-[#F58220] px-2 py-0.5 text-[9px] font-bold text-white">ویژه</span>}
      <div className="mb-3 flex h-16 w-full items-center justify-center overflow-hidden rounded-xl bg-white/5">
        {brand.logoUrl ? <img src={brand.logoUrl} alt={brand.name} width={160} height={80} loading="lazy" decoding="async" className="h-full w-full object-contain p-2" /> : <Building2 className="h-8 w-8 text-[#F58220]/60" />}
      </div>
      <h3 className="line-clamp-1 text-sm font-black text-white group-hover:text-[#F58220]">{brand.name}</h3>
      {brand.nameEn && <p className="line-clamp-1 text-[11px] text-white/35">{brand.nameEn}</p>}
      {brand.country && <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-white/45"><MapPin className="h-3 w-3 text-[#F58220]" />{brand.country}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {showVerification && <span className={"inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-bold " + verificationBadgeClass(verification.level)}><ShieldCheck className="h-2.5 w-2.5" />{verification.label}</span>}
        {typeLabel && <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] font-bold text-white/55">{typeLabel}</span>}
      </div>
      <div className="mt-3 border-t border-white/10 pt-2.5 text-[11px] text-white/55">{toFa(brand.listingsCount)} آگهی فعال</div>
    </Link>
  );
}
