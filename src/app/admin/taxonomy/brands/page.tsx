import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { canAll, hasPermission } from "@/lib/rbac";
import BrandManagementNav from "@/components/admin/BrandManagementNav";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { toFa } from "@/lib/format";
import {
  Building2,
  Globe,
  FolderTree,
  Cog,
  Star,
  CheckCircle2,
  XCircle,
  Edit,
} from "lucide-react";
import { BrandListFilters } from "./BrandListFilters";
import { normalizeAliasValue } from "@/lib/brand-alias";
import BatchLogoSearchButton from "./BatchActions/BatchLogoSearchButton";
import BrandBulkFeatureControl from "./BrandBulkFeatureControl";

export const dynamic = "force-dynamic";

export const metadata = { title: "برندها — هویکس" };

// Canonical 5 type options (from src/lib/brand-labels.ts)
import { CANONICAL_BRAND_TYPES, CANONICAL_BRAND_STATUSES } from "@/lib/brand-labels";
const TYPE_OPTIONS = [...CANONICAL_BRAND_TYPES];

// Canonical 4 status options
const STATUS_OPTIONS = [...CANONICAL_BRAND_STATUSES];

// 5 verification options
const VERIFICATION_OPTIONS = [
  "UNVERIFIED", "PENDING", "VERIFIED", "DISPUTED", "REJECTED",
];

export default async function TaxonomyBrandsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const sessionUser = await getCurrentUser();
  if (!sessionUser || !(await hasPermission(sessionUser.id, "brand.read"))) notFound();
  const canManageBrands = await hasPermission(sessionUser.id, "brand.update");
  const canCreateBrands = await hasPermission(sessionUser.id, "brand.create");
  const canManageBrandLogos = await canAll(sessionUser.id, ["brand.read", "brand.update"]);
  const statusFilter = STATUS_OPTIONS.find((value) => value === sp.status) ?? "";
  const typeFilter = TYPE_OPTIONS.find((value) => value === sp.type) ?? "";
  const verificationFilter = VERIFICATION_OPTIONS.find((value) => value === sp.verification) ?? "";
  const activeFilter = sp.active === "true" || sp.active === "false" ? sp.active : "";
  const featuredFilter = sp.featured === "true" || sp.featured === "false" ? sp.featured : "";
  const industryFilter = sp.industry || "";
  const q = (sp.q || "").trim().slice(0, 100);
  const normalizedQ = q ? normalizeAliasValue(q) : "";
  const pageSize = 50;
  const parsedPage = Number.parseInt(sp.page || "1", 10);
  const requestedPage = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const where = {
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(typeFilter ? { type: typeFilter } : {}),
    ...(verificationFilter ? { verification: verificationFilter } : {}),
    ...(activeFilter ? { active: activeFilter === "true" } : {}),
    ...(featuredFilter ? { featured: featuredFilter === "true" } : {}),
    ...(industryFilter ? { industries: { some: { industry: industryFilter } } } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q } },
            { nameEn: { contains: q } },
            { shortName: { contains: q } },
            { aliases: { some: { value: { contains: q } } } },
            { aliases: { some: { normalizedValue: { contains: normalizedQ } } } },
          ],
        }
      : {}),
  } satisfies Prisma.BrandWhereInput;

  // Keep the full catalog count separate from the filtered result count.
  const [filteredCount, catalogCount, industries, categoriesCount, activeCount, verifiedCount, familiesCount] = await Promise.all([
    db.brand.count({ where }),
    db.brand.count(),
    db.industry.findMany({
      orderBy: { sortOrder: "asc" },
      select: { key: true, nameFa: true, nameEn: true },
    }),
    db.category.count(),
    db.brand.count({ where: { active: true, status: "ACTIVE" } }),
    db.brand.count({ where: { active: true, status: "ACTIVE", verification: "VERIFIED" } }),
    db.brandFamily.count(),
  ]);
  const totalPages = Math.max(1, Math.ceil(filteredCount / pageSize));
  const page = Math.min(requestedPage, totalPages);

  // Fetch only the clamped page and use a unique tie-breaker for stable pagination.
  const brands = await db.brand.findMany({
    where,
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { name: "asc" }, { id: "asc" }],
    include: {
      domains: { select: { domain: true } },
      industries: true,
      brandFamily: { select: { id: true, name: true } },
      _count: {
        select: {
          categories: true,
          models: { where: { status: "ACTIVE" } },
          listings: { where: { status: "PUBLISHED" } },
        },
      },
    },
    skip: (page - 1) * pageSize,
    take: pageSize,
  });
  const pageUrl = (targetPage: number) => {
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (typeFilter) params.set("type", typeFilter);
    if (verificationFilter) params.set("verification", verificationFilter);
    if (industryFilter) params.set("industry", industryFilter);
    if (activeFilter) params.set("active", activeFilter);
    if (featuredFilter) params.set("featured", featuredFilter);
    if (q) params.set("q", q);
    if (targetPage > 1) params.set("page", String(targetPage));
    const query = params.toString();
    return "/admin/taxonomy/brands" + (query ? "?" + query : "");
  };

  // Status badge — color-coded
  const statusBadge = (status: string) => {
    if (status === "ACTIVE")
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
          <CheckCircle2 className="h-3 w-3" />
          فعال
        </span>
      );
    if (status === "LEGACY" || status === "HISTORICAL")
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
          {status === "LEGACY" ? "میراثی" : "تاریخی"}
        </span>
      );
    if (status === "DISCONTINUED")
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-bold text-zinc-600">
          <XCircle className="h-3 w-3" />
          متوقف‌شده
        </span>
      );
    if (status === "ARCHIVED")
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-500">
          <XCircle className="h-3 w-3" />
          بایگانی
        </span>
      );
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-600">
        {status}
      </span>
    );
  };

  // Verification badge
  const verificationBadge = (v: string | null) => {
    if (!v || v === "UNVERIFIED")
      return (
        <span className="inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-500">
          تأیید نشده
        </span>
      );
    if (v === "VERIFIED")
      return (
        <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
          تأیید شده
        </span>
      );
    if (v === "PENDING")
      return (
        <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
          در انتظار
        </span>
      );
    if (v === "DISPUTED")
      return (
        <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
          مورد اختلاف
        </span>
      );
    if (v === "REJECTED")
      return (
        <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
          رد شده
        </span>
      );
    return (
      <span className="inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-600">
        {v}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <BrandManagementNav active="brands" />
      {canManageBrands && (
        <BrandBulkFeatureControl
          activeBrands={activeCount}
          brandOptions={brands.filter((brand) => brand.active && brand.status === "ACTIVE").map((brand) => ({ id: brand.id, name: brand.name }))}
        />
      )}
      {/* Stats header — consolidated from the old /admin/brands hub */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "کل کاتالوگ", value: catalogCount },
          { label: "فعال", value: activeCount },
          { label: "تأییدشدهٔ فعال", value: verifiedCount },
          { label: "خانواده‌ها", value: familiesCount },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-2xl border border-zinc-200 bg-white p-4">
            <div className="text-xs font-bold text-zinc-500">{label}</div>
            <p className="mt-2 text-2xl font-black tabular-nums text-zinc-900">{toFa(value)}</p>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-zinc-900">برندها</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {toFa(filteredCount)} نتیجه از {toFa(catalogCount)} برند کاتالوگ · {toFa(categoriesCount)} دسته‌بندی · صفحه {toFa(page)} از {toFa(totalPages)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canManageBrandLogos && <BatchLogoSearchButton />}
          {canCreateBrands && (
            <Link
              href="/admin/brands/new"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#F58220] px-6 text-sm font-bold text-white transition hover:bg-[#ff8c38]"
            >
              + برند جدید
            </Link>
          )}
        </div>
      </div>

      <BrandListFilters
        typeOptions={TYPE_OPTIONS}
        statusOptions={STATUS_OPTIONS}
        verificationOptions={VERIFICATION_OPTIONS}
        industries={industries}
        currentType={typeFilter}
        currentStatus={statusFilter}
        currentVerification={verificationFilter}
        currentIndustry={industryFilter}
        currentActive={activeFilter}
        currentFeatured={featuredFilter}
        currentQ={q}
      />

      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-500">
              <tr>
                <th className="px-4 py-3 text-right font-bold">برند</th>
                <th className="px-4 py-3 text-right font-bold">نوع</th>
                <th className="px-4 py-3 text-right font-bold">کشور</th>
                <th className="px-4 py-3 text-right font-bold">دامنه‌ها</th>
                <th className="px-4 py-3 text-right font-bold">دسته‌ها</th>
                <th className="px-4 py-3 text-right font-bold">مدل‌ها</th>
                <th className="px-4 py-3 text-right font-bold">آگهی‌ها</th>
                <th className="px-4 py-3 text-right font-bold">وضعیت کاتالوگ</th>
                <th className="px-4 py-3 text-right font-bold">نمایش عمومی</th>
                <th className="px-4 py-3 text-right font-bold">تأیید</th>
                <th className="px-4 py-3 text-center font-bold">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {brands.map((b) => (
                <tr key={b.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-100">
                        {b.logoUrl ? (
                          <img
                            src={b.logoUrl}
                            alt={b.name}
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <Building2 className="h-5 w-5 text-zinc-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1 truncate font-bold text-zinc-900">
                          {b.featured && (
                            <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                          )}
                          {b.name}
                        </p>
                        <p className="truncate text-[11px] text-zinc-400">
                          {b.slug}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {b.type ? (
                      <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-bold text-zinc-700" dir="ltr">
                        {b.type}
                      </span>
                    ) : (
                      <span className="text-[10px] text-zinc-300">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-zinc-600">
                    {b.country ? (
                      <span className="inline-flex items-center gap-1">
                        <Globe className="h-3.5 w-3.5 text-zinc-400" />
                        {b.country}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {b.domains.slice(0, 3).map((d) => (
                        <span
                          key={d.domain}
                          className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-600"
                        >
                          {d.domain}
                        </span>
                      ))}
                      {b.domains.length > 3 && (
                        <span className="text-[10px] text-zinc-400">
                          +{toFa(b.domains.length - 3)}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-zinc-600">
                      <FolderTree className="h-3.5 w-3.5 text-zinc-400" />
                      {toFa(b._count.categories)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 text-zinc-600">
                      <Cog className="h-3.5 w-3.5 text-zinc-400" />
                      {toFa(b._count.models)}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-bold text-zinc-800">
                    {toFa(b._count.listings)}
                  </td>
                  <td className="px-4 py-3">{statusBadge(b.status)}</td>
                  <td className="px-4 py-3">
                    {b.active ? (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">نمایش فعال</span>
                    ) : (
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-500">غیرفعال</span>
                    )}
                  </td>
                  <td className="px-4 py-3">{verificationBadge(b.verification)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <Link
                        href={`/admin/taxonomy/brands/${b.id}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 transition hover:border-[#F58220] hover:text-[#F58220]"
                      >
                        <Edit className="h-4 w-4" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {brands.length === 0 && (
                <tr>
                  <td colSpan={11} className="px-4 py-12 text-center text-zinc-400">
                    برندی یافت نشد.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <nav aria-label="صفحه‌بندی برندها" className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3">
          <span className="text-xs text-zinc-500">
            {filteredCount === 0
              ? "هیچ برندی با فیلترهای انتخابی یافت نشد"
              : `نمایش ${toFa((page - 1) * pageSize + 1)} تا ${toFa(Math.min(page * pageSize, filteredCount))} از ${toFa(filteredCount)} نتیجه`}
          </span>
          <div className="flex items-center gap-2">
            {page > 1 ? (
              <Link href={pageUrl(page - 1)} className="rounded-lg border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50">
                قبلی
              </Link>
            ) : (
              <span aria-disabled="true" className="rounded-lg border border-zinc-100 px-3 py-2 text-xs text-zinc-300">
                قبلی
              </span>
            )}
            {page < totalPages ? (
              <Link href={pageUrl(page + 1)} className="rounded-lg border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50">
                بعدی
              </Link>
            ) : (
              <span aria-disabled="true" className="rounded-lg border border-zinc-100 px-3 py-2 text-xs text-zinc-300">
                بعدی
              </span>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
