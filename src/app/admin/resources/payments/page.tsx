import { ManualPaymentReview } from "@/components/admin/manual-payment-review";
import { UniversalTable } from "@/components/admin/universal-table";
import { paymentConfig } from "@/lib/admin/resources/store-resources";

export const dynamic = "force-dynamic";

export default function PaymentsAdminPage() {
  return (
    <div className="space-y-6 p-4 md:p-6">
      <header>
        <h1 className="text-lg font-black text-zinc-900">پرداخت‌ها و صورتحساب‌ها</h1>
        <p className="mt-1 text-sm text-zinc-500">رسیدهای دستی، سوابق مالی و وضعیت تسویه HEAVIX</p>
      </header>
      <ManualPaymentReview />
      <section className="space-y-3">
        <h2 className="text-base font-black text-zinc-900">دفتر کل پرداخت‌ها</h2>
        <UniversalTable config={paymentConfig} />
      </section>
    </div>
  );
}
