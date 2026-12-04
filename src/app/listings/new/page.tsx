import NewListingWizard from "./NewListingWizard";
import type { TransactionTypeOption } from "@/components/listings/TransactionTypePicker";
import { getActiveTransactionTypes } from "@/lib/transaction-type-cache";
import { getListingTaxonomy, getListingCategoryPath, type ListingTaxonomyPayload, type ListingCategoryPathNode } from "@/lib/listing-taxonomy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function NewListingPage({
  searchParams,
}: {
  searchParams: Promise<{
    step?: string | string[];
    transactionType?: string | string[];
    wantedIntent?: string | string[];
    categoryPath?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const requestedType = typeof params.transactionType === "string" ? params.transactionType : "";
  const requestedStep = typeof params.step === "string" ? params.step : "";
  const wantsStepTwo = requestedStep === "2" && Boolean(requestedType);
  const requestedCategoryPath = typeof params.categoryPath === "string"
    ? params.categoryPath.split(",").filter(Boolean).slice(0, 8)
    : [];
  const categoryLayer = requestedType === "SERVICE_OFFER" || requestedType === "SERVICE_REQUEST"
    ? "SERVICE"
    : "CATALOG";

  // Step 1 stays lean. When a valid Step 2 navigation is requested, load its
  // taxonomy in parallel with transaction types and render categories in the
  // server HTML rather than depending on client hydration to start the fetch.
  const [initialTransactionTypes, requestedTaxonomy, requestedPath] = await Promise.all([
    getActiveTransactionTypes().catch(() => null as TransactionTypeOption[] | null),
    wantsStepTwo
      ? getListingTaxonomy().catch(() => null as ListingTaxonomyPayload | null)
      : Promise.resolve(null),
    wantsStepTwo && requestedCategoryPath.length > 0
      ? getListingCategoryPath(requestedCategoryPath, categoryLayer).catch(() => [] as ListingCategoryPathNode[])
      : Promise.resolve([] as ListingCategoryPathNode[]),
  ]);

  const validTransactionType = Boolean(
    requestedType && initialTransactionTypes?.some((item) => item.key === requestedType),
  );
  const initialStep = wantsStepTwo && validTransactionType ? 2 : 1;
  const initialTaxonomy = initialStep === 2 ? requestedTaxonomy : null;
  const initialCategoryPath = initialStep === 2 ? requestedPath : [];
  const finalCategory = initialCategoryPath[initialCategoryPath.length - 1];
  const initialCategoryId = finalCategory && finalCategory.children.length === 0 ? finalCategory.id : "";
  const requestedIntent = typeof params.wantedIntent === "string" ? params.wantedIntent : "";
  const initialWantedIntent =
    requestedIntent === "RENT" || requestedIntent === "SALE_AND_RENT" ? requestedIntent : "SALE";

  return (
    <NewListingWizard
      initialTransactionTypes={initialTransactionTypes}
      initialTaxonomy={initialTaxonomy}
      initialStep={initialStep}
      initialTransactionType={validTransactionType ? requestedType : ""}
      initialWantedIntent={initialWantedIntent}
      initialCategoryPath={initialCategoryPath}
      initialCategoryId={initialCategoryId}
    />
  );
}
