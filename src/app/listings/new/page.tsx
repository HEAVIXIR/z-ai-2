import NewListingWizard from "./NewListingWizard";
import type { TransactionTypeOption } from "@/components/listings/TransactionTypePicker";
import { getListingTaxonomy, resolveListingCategoryPath, type ListingTaxonomyPayload } from "@/lib/listing-taxonomy";
import { categoryLayerForTransactionType } from "@/lib/transaction-type-routing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SERVER_TAXONOMY_PREFETCH_TIMEOUT_MS = 8_000;

/**
 * Canonical transaction-type seed for the listing wizard. These seven
 * HBR V1.1 keys are stable product choices; using the seed avoids a Prisma
 * round-trip during server rendering on the 10 ms Worker Free CPU budget.
 * The API still validates that the selected key is active when the listing is
 * submitted. Synthetic ids are never sent to the server — the wizard persists
 * the canonical key (for example "SALE"), not the seed row id.
 */
const STATIC_TRANSACTION_TYPE_SEED: TransactionTypeOption[] = [
  { id: "static-sale", key: "SALE", nameFa: "فروش", nameEn: "Sale", description: null, icon: "🏷️", sortOrder: 1 },
  { id: "static-rent", key: "RENT", nameFa: "اجاره", nameEn: "Rent", description: null, icon: "🔑", sortOrder: 2 },
  { id: "static-wanted", key: "WANTED", nameFa: "درخواست خرید", nameEn: "Wanted", description: null, icon: "📢", sortOrder: 3 },
  { id: "static-quote", key: "QUOTE", nameFa: "پیشنهاد قیمت", nameEn: "Quote", description: null, icon: "📄", sortOrder: 4 },
  { id: "static-auction", key: "AUCTION", nameFa: "مزایده", nameEn: "Auction", description: null, icon: "🔨", sortOrder: 5 },
  { id: "static-service-request", key: "SERVICE_REQUEST", nameFa: "درخواست خدمت", nameEn: "Service Request", description: null, icon: "🛠️", sortOrder: 6 },
  { id: "static-service-offer", key: "SERVICE_OFFER", nameFa: "ارائه خدمت", nameEn: "Service Offer", description: null, icon: "🧰", sortOrder: 7 },
];

/**
 * Bound server-side prefetch so a slow database cannot hold the whole listing
 * page hostage. The shared cache may still complete in the background; when
 * the prefetch times out, the canonical seed above keeps Step 1 usable
 * without a redundant client-side fetch.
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

  // Transaction types are supplied from the canonical static seed; never
  // query Prisma while rendering the wizard. Category taxonomy is fetched on
  // the client during Step 2, and only deep links carrying an explicit
  // category path need a bounded server lookup to restore that path.
  const requestedTaxonomy = requestedCategoryPath.length > 0
    ? await withSoftTimeout(
        getListingTaxonomy().catch(() => null as ListingTaxonomyPayload | null),
        SERVER_TAXONOMY_PREFETCH_TIMEOUT_MS,
      )
    : null;
  const initialTransactionTypes = STATIC_TRANSACTION_TYPE_SEED;
  // Resolve the submitted path from the same cached taxonomy payload used to
  // render Step 2. A second DB query here could exceed the soft timeout and
  // silently discard the user's native-navigation selection.
  const requestedSelection = wantsCategoryStep && requestedCategoryPath.length > 0 && requestedTaxonomy
    ? resolveListingCategoryPath(requestedTaxonomy, requestedCategoryPath, expectedLayer)
    : null;
  const validTransactionType = Boolean(
    requestedType && initialTransactionTypes.some((item) => item.key === requestedType),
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
