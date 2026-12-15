import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { faDate, formatFullPrice } from "@/lib/format";
import DashboardNav from "@/components/dashboard/DashboardNav";

export const dynamic = "force-dynamic";

const statusLabels: Record<string, string> = {
  PENDING: "در انتظار پرداخت",
  PAID: "پرداخت موفق",
  FAILED: "ناموفق",
  CANCELLED: "لغوشده",
  REFUNDED: "بازپرداخت‌شده",
};

export default async function AccountPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ payment?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const params = await searchParams;
  const payments = await db.payment.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      amount: true,
      currency: true,
      type: true,
      status: true,
      gateway: true,
      trackingCode: true,
      receiptSubmittedAt: true,
      createdAt: true,
      paidAt: true,
    },
  });

  return (
    <>
      <DashboardNav />
      <main className="mx-auto min-h-screen max-w-5xl px-4 py-10" dir="rtl">
      <div className="mb-6">
        <h1 className="text-2xl font-black text-zinc-900">پرداخت‌ها و صورتحساب‌ها</h1>
        <p className="mt-2 text-sm text-zinc-500">سوابق پرداخت و رسیدهای حساب شما</p>
      </div>
      {params.payment === "success" && (
        <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          پرداخت شما تأیید شد. در صورت خرید اشتراک، اشتراک فعال شده و در صورت ویژه‌سازی، آگهی پس از بررسی محتوا منتشر خواهد شد.
        </div>
      )}
      {params.payment === "failed" && (
        <div role="status" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          پرداخت تأیید نشد. در صورت کسر وجه، کد پیگیری را برای پشتیبانی ارسال کنید.
        </div>
      )}
      {params.payment === "pending" && (
        <div role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          نتیجه پرداخت هنوز از درگاه دریافت نشده است؛ چند لحظه بعد صفحه را تازه‌سازی کنید.
        </div>
      )}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-zinc-50 text-zinc-500">
              <tr>
                <th className="px-4 py-3 text-right">تاریخ</th>
                <th className="px-4 py-3 text-right">شرح</th>
                <th className="px-4 py-3 text-right">مبلغ</th>
                <th className="px-4 py-3 text-right">وضعیت</th>
                <th className="px-4 py-3 text-right">درگاه</th>
                <th className="px-4 py-3 text-right">رسید</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td className="px-4 py-3 text-xs text-zinc-500">{faDate(payment.createdAt)}</td>
                  <td className="px-4 py-3 font-medium text-zinc-800">
                    {payment.type === "SUBSCRIPTION" ? "خرید اشتراک" : payment.type === "FEATURED_LISTING" ? "ویژه‌سازی آگهی" : payment.type}
                  </td>
                  <td className="px-4 py-3 font-bold text-zinc-900">
                    {formatFullPrice(payment.amount)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={payment.status === "PAID" ? "text-emerald-700" : payment.status === "FAILED" ? "text-rose-700" : "text-amber-700"}>
                      {payment.gateway === "MANUAL" && ["SUBSCRIPTION", "FEATURED_LISTING"].includes(payment.type) && payment.status === "PENDING" && payment.receiptSubmittedAt
                        ? "در انتظار بررسی رسید"
                        : statusLabels[payment.status] ?? payment.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-zinc-500">{payment.gateway ?? "—"}</td>
                  <td className="px-4 py-3">
                    <Link
                      href={payment.gateway === "MANUAL" && ["SUBSCRIPTION", "FEATURED_LISTING"].includes(payment.type)
                        ? `/account/payments/manual/${payment.id}`
                        : `/account/payments/${payment.id}`}
                      className="font-bold text-[#F58220] hover:underline"
                    >
                      مشاهده
                    </Link>
                  </td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-zinc-400">هنوز پرداختی ثبت نشده است.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      </main>
    </>
  );
}
