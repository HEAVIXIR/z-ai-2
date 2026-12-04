import NewListingWizard from "./NewListingWizard";
import type { TransactionTypeOption } from "@/components/listings/TransactionTypePicker";
import { getActiveTransactionTypes } from "@/lib/transaction-type-cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function NewListingPage() {
  // Render the canonical active transaction types in the initial HTML. Step 1
  // must not depend on client hydration plus a second network request before
  // the user can see the available transaction choices.
  let initialTransactionTypes: TransactionTypeOption[] | null = null;
  try {
    initialTransactionTypes = await getActiveTransactionTypes();
  } catch {
    // Preserve the bounded client-side request/retry path if the server read
    // fails; never synthesize transaction types or block the whole page.
    initialTransactionTypes = null;
  }

  return <NewListingWizard initialTransactionTypes={initialTransactionTypes} />;
}
