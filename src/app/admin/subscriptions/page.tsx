import { db } from "@/lib/db";
import { can } from "@/lib/authorization";
import PlansAdminClient from "./PlansAdminClient";
import { getCurrentUser } from "@/lib/auth";
import { requirePermission } from "@/lib/authorization";
import { logAudit } from "@/lib/audit";
import { toFa, formatCompactPrice, faDate } from "@/lib/format";
import {
  Crown,
  CheckCircle2,
  TrendingUp,
  Users,
  Sparkles,
  BarChart,
  Headset,
} from "lucide-react";

export const dynamic = "force-dynamic";

const PLAN_FEATURES = [
  {
    name: "BASIC",
    label: "پایه",
    color: "text-zinc-700",
    bg: "bg-zinc-100",
    features: [
      "تا ۴ آگهی فعال",
      "نمایش استاندارد در نتایج",
      "پشتیبانی ایمیلی",
      "داشبورد پایه",
    ],
    icon: Users,
  },
  {
    name: "PRO",
    label: "حرفه‌ای",
    color: "text-[#F58220]",
    bg: "bg-[#F58220]/10",
    features: [
      "تا ۱۰ آگهی فعال",
      "۲ آگهی ویژهٔ ماهانه",
      "دسترسی به تحلیل بازار",
      "اولویت در نتایج جستجو",
      "پشتیبانی تلفنی",
    ],
    icon: TrendingUp,
  },
  {
    name: "PREMIUM",
    label: "پرمیوم",
    color: "text-amber-600",
    bg: "bg-amber-100",
    features: [
      "تا ۲۰ آگهی فعال",
      "۵ آگهی ویژهٔ ماهانه",
      "دسترسی به تحلیل بازار",
      "اولویت در نتایج جستجو",
      "دسترسی به هوش مصنوعی",
      "صفحه اشتراک اختصاصی",
      "سرنخ‌های اولویت‌دار",
      "پشتیبانی اختصاصی ۲۴ ساعته",
    ],
    icon: Crown,
  },
];

export default async function SubscriptionsPage() {
  const user = await getCurrentUser();
  if (!user) {
    return <div className="p-8 text-center text-zinc-500">Unauthorized</div>;
  }
  try {
    await requirePermission(user.id, "subscription.read");
  } catch {
    return (
      <div className="p-8 text-center text-zinc-500">
        Forbidden: requires subscription.read
      </div>
    );
  }

  const canManagePlans = await can(user.id, "subscription.manage");

  const [subscriptions, stats, planCatalog] = await Promise.all([
    db.premiumSubscription.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, mobile: true, email: true },
        },
      },
    }),
    Promise.all([
      db.premiumSubscription.count(),
      db.premiumSubscription.count({ where: { plan: "BASIC" } }),
      db.premiumSubscription.count({ where: { plan: "PRO" } }),
      db.premiumSubscription.count({ where: { plan: "PREMIUM" } }),
      db.premiumSubscription.count({ where: { status: "ACTIVE" } }),
    ]).then(([total, basic, pro, premium, active]) => ({
      total,
      basic,
      pro,
      premium,
      active,
    })),
    db.subscriptionPlan.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { code: true, nameFa: true, priceMonthly: true, featuresJson: true, maxListings: true, maxImages: true, featuredCredits: true, analyticsAccess: true, aiAssistantAccess: true, priorityLeads: true, companyPage: true, supportLevel: true },
    }),
  ]);
  const planPriceByCode = new Map(planCatalog.map((plan) => [plan.code, plan.priceMonthly]));

  await logAudit({
    actorId: user.id,
    actorType: "ADMIN",
    action: "admin.subscriptions.list_view",
    entityType: "PremiumSubscription",
    reason: `viewed subscriptions admin page (count=${subscriptions.length})`,
  });

  const statCards = [
    {
      label: "کل اشتراک‌ها",
      value: stats.total,
      icon: Crown,
      color: "text-[#F58220]",
      bg: "bg-[#F58220]/10",
    },
    {
      label: "اشتراک فعال",
      value: stats.active,
      icon: CheckCircle2,
      color: "text-emerald-600",
      bg: "bg-emerald-100",
    },
    {
      label: "اشتراک PRO",
      value: stats.pro,
      icon: TrendingUp,
      color: "text-blue-600",
      bg: "bg-blue-100",
    },
    {
      label: "اشتراک PREMIUM",
      value: stats.premium,
      icon: Sparkles,
      color: "text-amber-600",
      bg: "bg-amber-100",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-zinc-900">اشتراک‌های Premium</h1>
        <p className="mt-1 text-sm text-zinc-500">مدیریت اشتراک‌های پولی کاربران</p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((s) => (
          <div key={s.label} className="rounded-2xl border border-zinc-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-zinc-500">{s.label}</p>
                <p className="mt-1 text-2xl font-black text-zinc-900">{toFa(s.value)}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${s.bg}`}>
                <s.icon className={`h-5 w-5 ${s.color}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Database-backed subscription catalog */}
      {canManagePlans ? <PlansAdminClient /> : (
        <section className="rounded-2xl border border-zinc-200 bg-white p-5">
          <h2 className="mb-4 text-lg font-black">مقایسهٔ طرح‌های فعال</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {planCatalog.map((plan) => {
              let features: string[] = [];
              try {
                const parsed: unknown = JSON.parse(plan.featuresJson || "[]");
                if (Array.isArray(parsed)) {
                  features = parsed.map((feature) => {
                    if (typeof feature === "string") return feature;
                    if (!feature || typeof feature !== "object" || Array.isArray(feature)) return "";
                    const item = feature as Record<string, unknown>;
                    const label = typeof item.labelFa === "string" ? item.labelFa : "";
                    if (!label) return "";
                    const value = typeof item.value === "boolean"
                      ? (item.value ? "فعال" : "غیرفعال")
                      : typeof item.value === "string" || typeof item.value === "number"
                        ? String(item.value)
                        : "";
                    const unit = typeof item.unit === "string" ? ` ${item.unit}` : "";
                    return value ? `${label}: ${value}${unit}` : label;
                  }).filter(Boolean);
                }
              } catch { /* malformed legacy display data is ignored */ }
              const specs = [`حداکثر ${toFa(plan.maxListings)} آگهی فعال`, `حداکثر ${toFa(plan.maxImages)} تصویر`, `${toFa(plan.featuredCredits)} اعتبار آگهی ویژه`, plan.analyticsAccess && "تحلیل بازار", plan.aiAssistantAccess && "دستیار هوش مصنوعی", plan.priorityLeads && "سرنخ اولویت‌دار", plan.companyPage && "صفحهٔ شرکت", plan.supportLevel && `پشتیبانی: ${plan.supportLevel}`].filter(Boolean) as string[];
              return <article key={plan.code} className="rounded-xl border border-zinc-200 p-4"><div className="flex justify-between"><h3 className="font-black">{plan.nameFa}</h3><span dir="ltr" className="text-xs text-zinc-500">{plan.code}</span></div><p className="mt-2 font-bold">{Number(plan.priceMonthly) === 0 ? "رایگان" : formatCompactPrice(plan.priceMonthly) + " تومان / ماه"}</p><ul className="mt-3 space-y-2 text-xs text-zinc-600">{[...specs, ...features].map((feature, index) => <li key={index}>✓ {feature}</li>)}</ul></article>;
            })}
          </div>
        </section>
      )}

      {/* Subscriptions table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-500">
              <tr>
                <th className="px-4 py-3 text-right font-bold">کاربر</th>
                <th className="px-4 py-3 text-right font-bold">طرح</th>
                <th className="px-4 py-3 text-right font-bold">وضعیت</th>
                <th className="px-4 py-3 text-right font-bold">شروع</th>
                <th className="px-4 py-3 text-right font-bold">انقضا</th>
                <th className="px-4 py-3 text-right font-bold">مبلغ</th>
                <th className="px-4 py-3 text-right font-bold">امکانات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {subscriptions.map((s) => {
                const features = [
                  s.featuredCredits > 0 && `${toFa(s.featuredCredits)} ویژه`,
                  s.analyticsAccess && "تحلیل",
                  s.aiAssistantAccess && "هوش مصنوعی",
                  s.priorityLeads && "سرنخ اولویت",
                  s.companyPage && "صفحهٔ شرکت",
                ].filter(Boolean);
                return (
                  <tr key={s.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-zinc-900">
                        {s.user?.firstName} {s.user?.lastName}
                      </p>
                      <p className="text-[11px] text-zinc-400" dir="ltr">
                        {s.user?.mobile ?? s.user?.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          s.plan === "PREMIUM"
                            ? "bg-amber-100 text-amber-700"
                            : s.plan === "PRO"
                              ? "bg-[#F58220]/10 text-[#F58220]"
                              : "bg-zinc-100 text-zinc-600"
                        }`}
                      >
                        {s.plan}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          s.status === "ACTIVE"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-zinc-100 text-zinc-600"
                        }`}
                      >
                        {s.status === "ACTIVE" ? "فعال" : s.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500">
                      {faDate(s.startedAt)}
                    </td>
                    <td className="px-4 py-3 text-xs text-zinc-500">
                      {s.expiresAt ? faDate(s.expiresAt) : "—"}
                    </td>
                    <td className="px-4 py-3 font-bold text-zinc-700">
                      {s.amount ? formatCompactPrice(s.amount) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {features.map((f, i) => (
                          <span
                            key={i}
                            className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-600"
                          >
                            {f}
                          </span>
                        ))}
                        {features.length === 0 && (
                          <span className="text-[10px] text-zinc-400">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {subscriptions.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-zinc-400">
                    اشتراک پولی ثبت نشده است.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
