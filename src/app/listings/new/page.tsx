import NewListingWizard from "./NewListingWizard";
import type { TransactionTypeOption } from "@/components/listings/TransactionTypePicker";
import { getActiveTransactionTypes } from "@/lib/transaction-type-cache";
import { getListingTaxonomy, resolveListingCategoryPath, type ListingTaxonomyPayload } from "@/lib/listing-taxonomy";
import { categoryLayerForTransactionType } from "@/lib/transaction-type-routing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SERVER_PREFETCH_TIMEOUT_MS = 1_800;
const SERVER_TAXONOMY_PREFETCH_TIMEOUT_MS = 8_000;

/**
 * Bound server-side prefetch so a slow database cannot hold the whole listing
 * page hostage. The shared cache may still complete in the background; the
 * client wizard has its own bounded retry path when this returns null.
 */
async function withSoftTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T | null> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<null>((resolve) => {
        timeout = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

export default async function NewListingPage({
  searchParams,
}: {
  searchParams: Promise<{
    step?: string | string[];
    transactionType?: string | string[];
    wantedIntent?: string | string[];
    categoryPath?: string | string[];
    selectCategoryPath?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const requestedType = typeof params.transactionType === "string" ? params.transactionType : "";
  const requestedStep = typeof params.step === "string" ? params.step : params.selectCategoryPath ? "2" : "";
  const wantsCategoryStep = ["2", "3"].includes(requestedStep) && Boolean(requestedType);
  const submittedCategoryPath = typeof params.selectCategoryPath === "string"
    ? params.selectCategoryPath
    : typeof params.categoryPath === "string"
      ? params.categoryPath
      : "";
  const requestedCategoryPath = submittedCategoryPath
    .split(",").map((id) => id.trim()).filter(Boolean).slice(0, 6);
  const expectedLayer = categoryLayerForTransactionType(requestedType) === "SERVICE" ? "SERVICE" : "CATALOG";

  // Step 1 renders with ZERO database calls — transaction types are fetched
  // client-side via the cached /api/transaction-types endpoint (#641 edge cache,
  // 60s s-maxage + stale-while-revalidate). This eliminates the 1.8s soft-timeout
  // DB dependency that blocked the initial page render.
  //
  // When a valid Step 2 navigation is requested (wantsCategoryStep=true), both
  // transaction types and taxonomy are loaded server-side in parallel to validate
  // the transaction type and render categories in the server HTML without
  // depending on client hydration.
  const [initialTransactionTypes, requestedTaxonomy] = await Promise.all([
    wantsCategoryStep
      ? withSoftTimeout(
          getActiveTransactionTypes().catch(() => null as TransactionTypeOption[] | null),
          SERVER_PREFETCH_TIMEOUT_MS,
        )
      : Promise.resolve(null),
    wantsCategoryStep
      ? withSoftTimeout(
          getListingTaxonomy().catch(() => null as ListingTaxonomyPayload | null),
          SERVER_TAXONOMY_PREFETCH_TIMEOUT_MS,
        )
      : Promise.resolve(null),
  ]);
  // Resolve the submitted path from the same cached taxonomy payload used to
  // render Step 2. A second DB query here could exceed the soft timeout and
  // silently discard the user's native-navigation selection.
  const requestedSelection = wantsCategoryStep && requestedCategoryPath.length > 0 && requestedTaxonomy
    ? resolveListingCategoryPath(requestedTaxonomy, requestedCategoryPath, expectedLayer)
    : null;
  const validTransactionType = Boolean(
    requestedType && initialTransactionTypes?.some((item) => item.key === requestedType),
  );
  const hasValidCategorySelection = Boolean(requestedSelection?.categoryId);
  const initialStep = requestedStep === "3" && hasValidCategorySelection && validTransactionType
    ? 3
    : wantsCategoryStep && validTransactionType
      ? 2
      : 1;
  const initialTaxonomy = initialStep >= 2 ? requestedTaxonomy : null;
  const initialCategoryPath = initialStep >= 2 ? requestedSelection?.path ?? [] : [];
  const initialCategoryId = initialStep >= 2 ? requestedSelection?.categoryId ?? "" : "";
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
