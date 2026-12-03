import NewListingWizard from "./NewListingWizard";
import type { TransactionTypeOption } from "@/components/listings/TransactionTypePicker";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default function NewListingPage() {
  // Do not block the route's initial HTML on a database round-trip.
  // The client wizard loads the canonical transaction types through its
  // bounded /api/transaction-types request and exposes a retry state on failure.
  const initialTransactionTypes: TransactionTypeOption[] | null = null;
  return <NewListingWizard initialTransactionTypes={initialTransactionTypes} />;
}
