import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (relativePath: string) =>
  readFileSync(path.join(process.cwd(), relativePath), "utf8");

describe("HEAVIX listing wizard end-to-end source contract", () => {
  it("keeps the complete eight-step path and gates progression on step-specific data", () => {
    const page = read("src/app/listings/new/NewListingWizard.tsx");
    expect(page).toContain('const STEP_LABELS = [');
    for (const marker of [
      '"نوع معامله"',
      '"دسته‌بندی"',
      '"اطلاعات پایه"',
      '"مشخصات تخصصی"',
      '"موقعیت"',
      '"جزئیات"',
      '"تکمیل"',
      '"ویژه‌سازی آگهی"',
      '"ثبت آگهی و پرداخت ویژه‌سازی"',
      '"ثبت نهایی آگهی پایه"',
    ]) expect(page).toContain(marker);

    for (const step of [1, 2, 3, 4, 5, 6]) {
      expect(page).toContain(`if (step === ${step})`);
    }
    expect(page).toContain("return attributesLoaded && (isServiceFlow || attributeDefs.length > 0) && Object.keys(errs).length === 0;");
    expect(page).toContain("فرم فنی اختصاصی این دسته‌بندی هنوز به کاتالوگ فعال متصل نشده است");
    expect(page).toContain("if (imagesUploading) return false");
    expect(page).toContain("const next = () => canProceed() && setStep((s) => Math.min(8, s + 1))");
  });

  it("routes each demand and supply transaction to its canonical API and carries the review payload", () => {
    const page = read("src/app/listings/new/NewListingWizard.tsx");
    expect(page).toContain('const endpoint = isDemandSubmission ? "/api/wanted" : "/api/listings"');
    expect(page).toContain("attributeValues: attributePayload");
    expect(page).toContain('images: transactionType === "WANTED" || transactionType === "SERVICE_REQUEST" ? undefined : images.map((url) => ({ url }))');
    expect(page).toContain("body.assetIds = stagedMediaAssets.map((asset) => asset.assetId)");
    expect(page).toContain('"Idempotency-Key": idempotencyKeyRef.current');
    expect(page).toContain("setSubmitted(true)");
    expect(page).toContain('label="دسته‌بندی"');
    expect(page).toContain('label="موقعیت"');
    expect(page).toContain('label="تصاویر"');
    expect(page).toContain("ثبت نهایی آگهی");
  });

  it("keeps staged media optional only for request/service flows and required for supply sale, rent and auction", () => {
    const page = read("src/app/listings/new/NewListingWizard.tsx");
    const uploader = read("src/components/listings/ListingImageUploader.tsx");
    const api = read("src/app/api/listings/route.ts");
    expect(page).toContain("required={!isRequestFlow && !isServiceFlow}");
    expect(uploader).toContain("required = false");
    expect(api).toContain("minImagesForTransactionType(transactionType.key)");
    expect(api).toContain("MINIMUM_LISTING_IMAGES_REQUIRED");
    expect(api).toContain("submittedImageCount < minImages");
    expect(api).toContain("asset.uploadedBy !== user.id");
    expect(api).toContain('asset.status !== "STAGED"');
    expect(api).toContain("attachAsset(asset.id, \"Listing\", listing.id, user.id)");
  });

  it("routes direct SERVICE_REQUEST through the canonical BuyRequest flow", () => {
    const page = read("src/app/listings/new/NewListingWizard.tsx");
    const routing = read("src/lib/transaction-type-routing.ts");
    const listings = read("src/app/api/listings/route.ts");
    expect(page).toContain('transactionType === "SERVICE_REQUEST" ? "SERVICE_REQUEST" : wanted.intent');
    expect(page).toContain('body.description = [form.shortDesc.trim(), form.description.trim()]');
    expect(page).toContain('transactionType === "WANTED" || transactionType === "SERVICE_REQUEST"');
    expect(page).toContain('const endpoint = isDemandSubmission ? "/api/wanted" : "/api/listings"');
    expect(page).toContain("if (isServiceRequest)");
    expect(page).not.toContain("isWantedServiceRequest");
    expect(page).not.toContain('data-testid="wanted-media-disabled"');
    expect(page).toContain("<ListingImageUploader");
    expect(page).not.toContain('{transactionType !== "WANTED" && (');
    expect(page).toContain('entityType={isServiceRequest || transactionType === "WANTED" ? "BuyRequest" : "Listing"}');
    expect(routing).toContain('normalized === "SERVICE_REQUEST"');
    expect(listings).toContain("isRequestTransactionType(transactionType.key)");
  });

  it("persists WANTED through its canonical API rather than creating a supply Listing", () => {
    const wanted = read("src/app/api/wanted/route.ts");
    const listings = read("src/app/api/listings/route.ts");
    expect(wanted).toContain("requesterName: normalizedRequesterName || null");
    expect(wanted).toContain("requesterPhone: normalizedRequesterPhone || null");
    expect(wanted).toContain("categoryId: requestedCategoryId");
    expect(listings).toContain('transactionType.key !== "QUOTE"');
    expect(listings).toContain("/api/wanted");
  });

  it("validates WANTED country/province hierarchy and provides a dashboard destination for service demand", () => {
    const wantedApi = read("src/app/api/wanted/route.ts");
    const wizard = read("src/app/listings/new/NewListingWizard.tsx");
    expect(wantedApi).toContain("const requestedCountryId = countryId ? String(countryId) : null");
    expect(wantedApi).toContain("resolvedProvince.countryId !== requestedCountryId");
    expect(wantedApi).toContain("countryId: resolvedCountryId");
    expect(wantedApi).toContain("provinceId: resolvedProvince?.id ?? null");
    expect(wantedApi).toContain("cityId: selectedCity?.id ?? null");
    expect(wantedApi).toContain("استان انتخاب‌شده با کشور انتخاب‌شده مطابقت ندارد.");
    expect(wizard).toContain('transactionType === "WANTED" || transactionType === "SERVICE_REQUEST" ? "درخواست شما ثبت شد!"');
    expect(wizard).toContain('createdId && (transactionType === "WANTED" || transactionType === "SERVICE_REQUEST")');
    expect(wizard).toContain('href="/dashboard/wanted"');
  });
});


describe("Listing wizard server-render boundary", () => {
  it("does not await the database before serving the listing wizard document", () => {
    const route = read("src/app/listings/new/page.tsx");
    expect(route).not.toContain('from "@/lib/db"');
    expect(route).not.toContain("await db.transactionType.findMany");
    expect(route).toContain("getListingTaxonomy()");
    expect(route).toContain("wantsCategoryStep");
    expect(route).toContain("initialTaxonomy={initialTaxonomy}");
    expect(route).toContain("initialTransactionTypes={initialTransactionTypes}");
    expect(route).toContain("initialStep={initialStep}");
    expect(route).toContain('initialTransactionType={validTransactionType ? requestedType : ""}');
  });

  it("provides a native no-hydration fallback for transaction selection and step-two navigation", () => {
    const route = read("src/app/listings/new/page.tsx");
    const wizard = read("src/app/listings/new/NewListingWizard.tsx");
    const picker = read("src/components/listings/TransactionTypePicker.tsx");
    expect(picker).toContain('type="radio"');
    expect(picker).toContain('name="transactionType"');
    expect(picker).toContain("onClick={() => onChange(t.key)}");
    expect(picker).toContain("has-[:checked]:border-[#F58220]");
    expect(wizard).toContain('method="get"');
    expect(wizard).toContain('type={step <= 2 ? "submit" : "button"}');
    expect(wizard).toContain('name={step <= 2 ? "step" : undefined}');
    expect(wizard).toContain('value={step === 1 ? "2" : step === 2 ? "3" : undefined}');
    expect(route).toContain("wantsCategoryStep && validTransactionType");
    expect(route).toContain("resolveListingCategoryPath(requestedTaxonomy, requestedCategoryPath, expectedLayer)");
    expect(route).toContain("getListingTaxonomy().catch(() => null as ListingTaxonomyPayload | null)");
    expect(wizard).toContain("initialTaxonomy && taxonomyRetryKey === 0");
    expect(wizard).toContain("initialTaxonomy?.catalogRoots ?? []");
    expect(wizard).toContain("initialTaxonomy?.serviceRoots ?? []");
  });


  it("server-renders listing categories for a valid Step 2 request without a client taxonomy round-trip", () => {
    const route = read("src/app/listings/new/page.tsx");
    const wizard = read("src/app/listings/new/NewListingWizard.tsx");
    const loader = read("src/lib/listing-taxonomy.ts");
    const api = read("src/app/api/taxonomy/route.ts");
    expect(route).toContain("getListingTaxonomy()");
    expect(route).toContain("initialTaxonomy={initialTaxonomy}");
    expect(wizard).toContain("initialTaxonomy?.catalogRoots ?? []");
    expect(wizard).toContain("initialTaxonomy?.serviceRoots ?? []");
    expect(wizard).toContain("if (initialTaxonomy && taxonomyRetryKey === 0)");
    expect(loader).toContain('layer: { in: ["CATALOG", "SERVICE"] }');
    expect(api).toContain("const data = await getListingTaxonomy()");
  });

  it("keeps a bounded client-side transaction-type request and retry path", () => {
    const wizard = read("src/app/listings/new/NewListingWizard.tsx");
    expect(picker).toContain('setTimeout(() => controller.abort(), 15_000)');
    expect(picker).toContain('fetch("/api/transaction-types"');
    expect(wizard).not.toContain('fetch("/api/transaction-types"');
    // The wizard delegates to the extracted pure function — no duplicate logic.
    expect(wizard).toContain("reconcileTransactionTypesFromResponse");
    expect(wizard).toContain("result.authoritative");
    expect(wizard).not.toContain("Array.isArray(data.types)");
    expect(wizard).not.toContain("setTransactionTypes(data.types as TransactionTypeOption[])");
    expect(wizard).not.toContain("if (received.length > 0)");
    expect(wizard).toContain("setTaxonomyRetryKey((current) => current + 1)");
  });
});


describe("listing Step 1 bounded transaction prefetch", () => {
  it("server-prefetches transaction types with a strict timeout and keeps taxonomy deferred", () => {
    const page = read("src/app/listings/new/page.tsx");
    const wizard = read("src/app/listings/new/NewListingWizard.tsx");
    const picker = read("src/components/listings/TransactionTypePicker.tsx");
    expect(page).toContain("const SERVER_TAXONOMY_PREFETCH_TIMEOUT_MS = 8_000;");
    expect(page).not.toContain("getActiveTransactionTypes");
    expect(page).toContain("SERVER_TAXONOMY_PREFETCH_TIMEOUT_MS");
    expect(page).toContain("wantsCategoryStep");
    // Canonical seed fallback eliminates the 5s client-side waterfall:
    // when the prefetch times out, the wizard receives the seed (7 canonical
    // HBR V1.1 types) instead of null; hydration then reconciles the list
    // against the database without blocking the initial picker render.
    expect(page).toContain("STATIC_TRANSACTION_TYPE_SEED");
    expect(page).toContain("const initialTransactionTypes = STATIC_TRANSACTION_TYPE_SEED;");
    expect(picker).toContain('fetch("/api/transaction-types"');
    // Background reconciliation: the wizard always fires a non-blocking fetch
    // after hydration to respect admin deactivations. The early-return
    // short-circuit that previously skipped the fetch when SSR data was
    // present is intentionally removed — the DB is the authority on active
    // status, not the static seed.
    expect(wizard).toContain("background reconciliation");
    expect(wizard).not.toContain("initialTransactionTypes && initialTransactionTypes.length > 0 && taxonomyRetryKey === 0) return");
  });
});

