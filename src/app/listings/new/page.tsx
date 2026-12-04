import NewListingWizard from "./NewListingWizard";
import type { TransactionTypeOption } from "@/components/listings/TransactionTypePicker";
import { getActiveTransactionTypes } from "@/lib/transaction-type-cache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function NewListingPage({
  searchParams,
}: {
  searchParams: Promise<{
    step?: string | string[];
    transactionType?: string | string[];
    wantedIntent?: string | string[];
  }>;
}) {
  // Render the canonical active transaction types in the initial HTML. Step 1
  // must not depend on client hydration plus a second network request before
  // the user can see the available transaction choices.
  const params = await searchParams;
  let initialTransactionTypes: TransactionTypeOption[] | null = null;
  try {
    initialTransactionTypes = await getActiveTransactionTypes();
  } catch {
    // Preserve the bounded client-side request/retry path if the server read
    // fails; never synthesize transaction types or block the whole page.
    initialTransactionTypes = null;
  }

  const requestedType = typeof params.transactionType === "string" ? params.transactionType : "";
  const requestedStep = typeof params.step === "string" ? params.step : "";
  const validTransactionType = Boolean(
    requestedType && initialTransactionTypes?.some((item) => item.key === requestedType),
  );
  const initialStep = requestedStep === "2" && validTransactionType ? 2 : 1;
  const requestedIntent = typeof params.wantedIntent === "string" ? params.wantedIntent : "";
  const initialWantedIntent =
    requestedIntent === "RENT" || requestedIntent === "SALE_AND_RENT" ? requestedIntent : "SALE";

  return (
    <NewListingWizard
      initialTransactionTypes={initialTransactionTypes}
      initialStep={initialStep}
      initialTransactionType={validTransactionType ? requestedType : ""}
      initialWantedIntent={initialWantedIntent}
    />
  );
}
