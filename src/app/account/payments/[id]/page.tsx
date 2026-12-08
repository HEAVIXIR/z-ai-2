import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { faDate, formatFullPrice } from "@/lib/format";
import DashboardNav from "@/components/dashboard/DashboardNav";

export const dynamic = "force-dynamic";

export default async function PaymentReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { id } = await params;
  const payment = await db.payment.findFirst({
    where: { id, userId: user.id },
    select: {
      id: true,
      amount: true,
      currency: true,
      type: true,
      status: true,
      gateway: true,
      trackingCode: true,
      createdAt: true,
      paidAt: true,
    },
  });
  if (!payment) notFound();

  return (
    <>
      <DashboardNav />
      <main className="mx-auto min-h-screen max-w-2xl px-4 py-10" dir="rtl">
      <div className="rounded-2xl border border-zinc-200 bg-white p-7 shadow-sm">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-100 pb-5">
          <div>
            <h1 className="text-xl font-black text-zinc-900">رسید پرداخت هویکس</h1>
            <p className="mt-1 text-xs text-zinc-500">رسید الکترونیکی تراکنش</p>
          </div>
          <span className={payment.status === "PAID" ? "rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700" : "rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700"}>
            {payment.status === "PAID" ? "پرداخت موفق" : payment.status}
          </span>
        </div>
        <dl className="mt-5 space-y-4 text-sm">
          <div className="flex justify-between gap-4"><dt className="text-zinc-500">شماره رسید</dt><dd className="break-all font-mono text-xs text-zinc-800">{payment.id}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-zinc-500">شرح</dt><dd className="font-bold text-zinc-800">{payment.type === "SUBSCRIPTION" ? "خرید اشتراک" : payment.type}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-zinc-500">مبلغ</dt><dd className="font-black text-zinc-900">{formatFullPrice(payment.amount)}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-zinc-500">درگاه</dt><dd className="text-zinc-800">{payment.gateway ?? "—"}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-zinc-500">زمان ایجاد</dt><dd className="text-zinc-800">{faDate(payment.createdAt)}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-zinc-500">زمان پرداخت</dt><dd className="text-zinc-800">{payment.paidAt ? faDate(payment.paidAt) : "—"}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-zinc-500">کد پیگیری درگاه</dt><dd className="font-mono text-zinc-800">{payment.trackingCode ?? "—"}</dd></div>
        </dl>
        <div className="mt-7 border-t border-zinc-100 pt-5">
          <Link href="/account/payments" className="text-sm font-bold text-[#F58220] hover:underline">بازگشت به سوابق پرداخت</Link>
        </div>
      </div>
      </main>
    </>
  );
}
