import NewListingWizard from "./NewListingWizard";
import type { TransactionTypeOption } from "@/components/listings/TransactionTypePicker";
import { getActiveTransactionTypes } from "@/lib/transaction-type-cache";
import { getListingTaxonomy, resolveListingCategoryPath, type ListingTaxonomyPayload } from "@/lib/listing-taxonomy";
import { categoryLayerForTransactionType } from "@/lib/transaction-type-routing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SERVER_PREFETCH_TIMEOUT_MS = 1_200;
const SERVER_TAXONOMY_PREFETCH_TIMEOUT_MS = 8_000;

/**
 * Canonical transaction-type seed used when the server prefetch times out or
 * the shared Next data cache is cold on a Worker isolate. Transaction types
 * are quasi-static (7 canonical HBR V1.1 keys); their labels and icons are
 * normalised by TransactionTypePicker from canonical maps, so the seed is
 * visually identical to the DB payload for Step 1. The synthetic ids are
 * never sent to the server — the wizard persists `transactionType` by key
 * (e.g. "SALE"), not by row id.
 *
 * This eliminates the 5s+ client-side waterfall observed on cold Worker
 * previews by rendering the canonical options in SSR HTML when the bounded
 * database prefetch times out. After hydration, the wizard performs a
 * non-blocking /api/transaction-types reconciliation so active database
 * state (including admin deactivations) remains authoritative.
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

  // Prefer server-rendered transaction types so Step 1 is usable immediately
  // on warm/cacheable paths. The lookup is bounded to 1.2s; on a cold Worker
  // isolate the cache miss + DB round-trip may exceed this, in which case
  // the canonical seed below is used for immediate SSR rendering. The
  // wizard separately reconciles the active list after hydration; that
  // background request does not gate Step 1 readiness.
  // Taxonomy remains deferred until Step 2/3 so Step 1 never waits on category data.
  const [prefetchedTransactionTypes, requestedTaxonomy] = await Promise.all([
    withSoftTimeout(
      getActiveTransactionTypes().catch(() => null as TransactionTypeOption[] | null),
      SERVER_PREFETCH_TIMEOUT_MS,
    ),
    wantsCategoryStep
      ? withSoftTimeout(
          getListingTaxonomy().catch(() => null as ListingTaxonomyPayload | null),
          SERVER_TAXONOMY_PREFETCH_TIMEOUT_MS,
        )
      : Promise.resolve(null),
  ]);
  // Fall back to the canonical seed when the prefetch timed out or failed.
  // This targets sub-2s Step 1 readiness on warm Worker isolates; cold-start
  // timing varies with isolate initialisation and has been observed between
  // ~1.9s (warm) and ~3.4s (freshly deployed). The seed is a best-effort
  // fast path, not a guarantee. After hydration, the wizard reconciles the
  // active list against the database without blocking the first paint; the
  // background request is intentionally retained so admin deactivations
  // override the seed.
  const initialTransactionTypes = prefetchedTransactionTypes ?? STATIC_TRANSACTION_TYPE_SEED;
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
