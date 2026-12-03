import NewListingWizard from "./NewListingWizard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default function NewListingPage() {
  // Do not block the initial HTML response on a database query. The client
  // wizard loads the seven canonical transaction types through its existing
  // bounded /api/transaction-types request and renders its retry/error state.
  // This keeps Step 1 responsive when the database is slow or temporarily
  // unavailable, without synthesizing or dropping transaction types.
  return <NewListingWizard initialTransactionTypes={null} />;
}
