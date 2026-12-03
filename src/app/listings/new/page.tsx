import { db } from "@/lib/db";
import NewListingWizard from "./NewListingWizard";
import type { TransactionTypeOption } from "@/components/listings/TransactionTypePicker";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function NewListingPage() {
  let initialTransactionTypes: TransactionTypeOption[] | null = null;
  try {
    initialTransactionTypes = await db.transactionType.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { nameFa: "asc" }],
      select: {
        id: true,
        key: true,
        nameFa: true,
        nameEn: true,
        description: true,
        icon: true,
        sortOrder: true,
      },
    });
  } catch (error) {
    // The client wizard retains its bounded API retry and visible error state.
    console.error("[listings/new] server transaction-type preload failed", error);
  }

  return <NewListingWizard initialTransactionTypes={initialTransactionTypes} />;
}
