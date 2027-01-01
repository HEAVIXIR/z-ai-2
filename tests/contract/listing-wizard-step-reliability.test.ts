import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");
const wizard = read("src/app/listings/new/NewListingWizard.tsx");
const route = read("src/app/listings/new/page.tsx");
const transactionPicker = read("src/components/listings/TransactionTypePicker.tsx");
const categoryPicker = read("src/components/listings/CascadingCategoryPicker.tsx");
const attributes = read("src/components/listings/AttributeFields.tsx");
const location = read("src/components/listings/LocationPicker.tsx");
const media = read("src/components/listings/ListingImageUploader.tsx");
const createListingApi = read("src/app/api/listings/route.ts");

describe("Listing wizard eight-step source contract", () => {
  it("shows plan-specific ordinary and featured quota balances to every account", () => {
    const quotaGuard = wizard.indexOf("if (step !== 8) return;");
    const quotaStart = wizard.lastIndexOf("useEffect(() => {", quotaGuard);
    const quotaEnd = wizard.indexOf("}, [step, quotaRetryKey]);", quotaGuard);
    expect(quotaGuard).toBeGreaterThanOrEqual(0);
    expect(quotaStart).toBeGreaterThanOrEqual(0);
    expect(quotaEnd).toBeGreaterThan(quotaStart);
    expect(wizard.slice(quotaStart, quotaEnd)).toContain('fetch("/api/listings/quota"');
    expect(wizard).toContain("listingQuota.quotas.ordinary.used");
    expect(wizard).toContain("listingQuota.quotas.featured.used");
    expect(wizard).toContain('listingQuota.isQuotaExempt ? "نامحدود"');
    expect(wizard).toContain('listingQuota.planCode === "BASIC"');
    expect(wizard).toContain('href="/plans"');
    expect(wizard).toContain("const [paymentOptionsLoaded, setPaymentOptionsLoaded] = useState(false);");
    expect(wizard).not.toContain('fetch("/api/subscription-plans"');
    const optionsGuard = wizard.indexOf("if (step !== 8 || !featuredListing || !listingQuota || hasFeaturedCredit || paymentOptionsLoaded) return;");
    const optionsStart = wizard.lastIndexOf("useEffect(() => {", optionsGuard);
    const optionsEnd = wizard.indexOf("}, [step, featuredListing, listingQuota, hasFeaturedCredit, paymentOptionsLoaded, paymentOptionsRetryKey]);", optionsGuard);
    expect(optionsGuard).toBeGreaterThanOrEqual(0);
    expect(optionsStart).toBeGreaterThanOrEqual(0);
    expect(optionsEnd).toBeGreaterThan(optionsStart);
    const optionsEffect = wizard.slice(optionsStart, optionsEnd);
    expect(optionsEffect).toContain('fetch("/api/payments/options"');
    expect(optionsEffect).toContain("setManualPaymentAvailable(manualAvailable)");
    expect(optionsEffect).toContain("setPaymentOptionsLoaded(true)");
    expect(optionsEffect).toContain("setPaymentOptionsError(");
    expect(optionsEffect).toContain("return () => {");
    expect(wizard).toContain('"/api/payments/manual/featured/create"');
    expect(wizard).toContain('"/api/payments/featured/create"');
  });
  it("keeps the seven user-facing sections in the declared order", () => {
    expect(wizard).toContain('const STEP_LABELS = [');
    for (const label of ["نوع معامله", "دسته‌بندی", "اطلاعات پایه", "مشخصات تخصصی", "موقعیت", "جزئیات", "تکمیل", "ویژه‌سازی آگهی"]) {
      expect(wizard).toContain(`"${label}"`);
    }
  });

  it("defers image and location controls to separate chunks; category picker uses normal import", () => {
    expect(wizard).toContain('import dynamic from "next/dynamic"');
    // CascadingCategoryPicker is now a normal import (not dynamic) so it
    // renders in the server HTML — category selection works without JS.
    expect(wizard).toContain('import CascadingCategoryPicker, { type CategoryPathItem } from "@/components/listings/CascadingCategoryPicker"');
    // Heavy components remain dynamically imported to keep Step 1 bundle small.
    for (const component of ["ListingImageUploader", "LocationPicker"]) {
      expect(wizard).toContain(`const ${component} = dynamic(`);
    }
    expect(wizard).toContain("loading: DeferredStepLoading");
    expect(wizard).not.toContain('import ListingImageUploader from "@/components/listings/ListingImageUploader"');
    expect(wizard).not.toContain('import LocationPicker,');
    // CascadingCategoryPicker must NOT be dynamically imported.
    expect(wizard).not.toContain('const CascadingCategoryPicker = dynamic(');
  });

  it("avoids database prefetch for stable transaction keys and defers taxonomy until needed", () => {
    expect(route).not.toContain("getActiveTransactionTypes");
    expect(route).toContain("const initialTransactionTypes = STATIC_TRANSACTION_TYPE_SEED;");
    expect(route).toContain("requestedCategoryPath.length > 0");
    expect(route).toContain("SERVER_TAXONOMY_PREFETCH_TIMEOUT_MS");
    expect(route).toContain("withSoftTimeout(");
    expect(route).toContain("Promise.race([");
    expect(route).toContain("clearTimeout(timeout)");
    expect(wizard).not.toContain('fetch("/api/transaction-types"');
    expect(wizard).toContain("The create API validates the selected key");
  });

  it("uses industrial marketplace language rather than machine-only wording", () => {
    expect(wizard).toContain("ثبت آگهی در بازار صنعتی HEAVIX");
    expect(wizard).toContain("کالا، مواد معدنی، خدمات یا فرصت صنعتی");
    expect(wizard).toContain("<CascadingCategoryPicker");
    expect(categoryPicker).toContain("دسته اصلی");
    expect(categoryPicker).toContain("سطح ${level + 1} دسته‌بندی");
    expect(wizard).toContain("<LocationPicker");
    expect(location).toContain("کشور");
    expect(location).toContain("استان");
    expect(location).toContain("شهر");
    expect(wizard).not.toContain("ثبت آگهی ماشین‌آلات");
  });

  it("loads transaction types from the canonical endpoint and requires explicit selection", () => {
    expect(transactionPicker).toContain('types?: TransactionTypeOption[]');
    expect(transactionPicker).toContain('fetch("/api/transaction-types"');
    expect(transactionPicker).toContain('cache: "default"');
    expect(transactionPicker).toContain('AbortController');
    expect(transactionPicker).toContain('setTimeout(() => controller.abort()');
    expect(transactionPicker).toContain('type="radio"');
    expect(transactionPicker).toContain('name="transactionType"');
    expect(transactionPicker).toContain('onChange={() => onChange(t.key)}');
    expect(transactionPicker).toContain("setRetryKey((current) => current + 1)");
    expect(transactionPicker).not.toMatch(/if\s*\(!value\s*&&[\s\S]*?onChange\(sale\.key\)/);
  });

  it("surfaces taxonomy loading failures instead of leaving a permanent loading placeholder", () => {
    expect(wizard).not.toContain('fetch("/api/transaction-types"');
    expect(wizard).toContain('fetch("/api/taxonomy?scope=listing", {');
    expect(wizard).toContain('cache: "default"');
    expect(wizard).toContain('signal: controller.signal');
    expect(wizard).toContain("const timeoutId = setTimeout(() => controller.abort(), 15_000)");
    expect(wizard).toContain("taxonomyError");
    expect(wizard).toContain("setTaxonomyRetryKey((current) => current + 1)");
    expect(categoryPicker).toContain("/api/taxonomy/categories/");
    expect(categoryPicker).toContain("تلاش مجدد برای دریافت زیر‌دسته‌ها");
  });

  it("loads the global brand registry, free-text model and inherited category attributes", () => {
    expect(wizard).toContain("/api/brands/search?q=");
    expect(wizard).toContain("/api/taxonomy/brands/");
    expect(wizard).toContain("modelId={modelId || null}");
    expect(wizard).toContain('const [modelName, setModelName] = useState<string>("");');
    expect(wizard).toContain("value={modelName}");
    expect(wizard).toContain("const nextName = event.target.value.slice(0, 120);");
    expect(wizard).toContain("setModelName(nextName);");
    expect(attributes).toContain("/api/categories/");
    expect(attributes).toContain("/attributes");
    expect(attributes).toContain("تلاش مجدد برای بارگذاری ویژگی‌ها");
  });

  it("surfaces global brand lookup failures with an explicit retry control", () => {
    expect(wizard).toContain("brandError");
    expect(wizard).toContain("setBrandRetryKey((key) => key + 1)");
    expect(wizard).toContain("modelsError");
    expect(wizard).toContain("setModelsRetryKey((value) => value + 1)");
    expect(wizard).toContain("brandAbort.current?.abort()");
    expect(wizard).toContain("ctrl.signal.aborted");
  });

  it("prevents leaving the media step while staged image uploads are in flight", () => {
    expect(wizard).toContain("if (step === 6 && imagesUploading) return;");
    expect(wizard).toContain("disabled={step === 1 || (step === 6 && imagesUploading)}");
    expect(wizard).toContain("setImagesUploading(false)");
    expect(wizard).toContain("setStagedMediaAssets([])");
  });

  it("uses canonical location APIs and authenticated staged media upload", () => {
    expect(location).toContain('fetch("/api/locations?includeDefaultProvinces=1"');
    expect(location).toContain("تلاش مجدد");
    expect(media).toContain('fetch("/api/media/staging"');
  });

  it("submits through the authenticated listing API with server-side transaction and attribute validation", () => {
    expect(wizard).toContain('const endpoint = isDemandSubmission ? "/api/wanted" : "/api/listings"');
    expect(wizard).toContain("fetch(endpoint");
    expect(createListingApi).toContain("getCurrentUser()");
    expect(createListingApi).toContain("checkCsrf(req)");
    expect(createListingApi).toContain("validateListingAttributeValues");
    expect(createListingApi).toContain('status: "PENDING"');
  });
});

describe("city-aware map and model catalog fallback", () => {
  it("recenters the map on the selected city's centroid without treating it as the exact device pin", () => {
    expect(location).toContain("latitude: number | null");
    expect(location).toContain("longitude: number | null");
    expect(location).toContain("setMapCenter(");
    expect(location).toContain("centerLatitude={mapCenter?.latitude}");
    expect(location).toContain("centerLongitude={mapCenter?.longitude}");
    expect(location).toContain("مختصات مرکز این شهر هنوز در کاتالوگ جغرافیایی ثبت نشده است");
    const map = read("src/components/listings/InteractiveLocationMap.tsx");
    expect(map).toContain("centerLatitude?: number | null");
    expect(map).toContain("setCenter({ latitude: Number(centerLatitude), longitude: Number(centerLongitude) })");
    expect(map).toContain("The user must still place that pin on the map.");
  });

  it("keeps model selection optional and makes the free-text fallback explicit when no catalog rows exist", () => {
    expect(wizard).toContain("هنوز مدل ثبت‌شده‌ای برای این برند و دسته‌بندی در کاتالوگ هویکس موجود نیست");
    expect(wizard).toContain("value={modelName}");
    expect(wizard).toContain("نام مدل را وارد کنید؛ مثلاً PC220 یا 320D");
    expect(wizard).toContain("modelName.trim() || undefined");
  });

  it("records safe upload-stage diagnostics while keeping the client error generic", () => {
    const uploadRoute = read("src/app/api/media/staging/route.ts");
    expect(uploadRoute).toContain('let uploadStage = "listing-image-policy"');
    expect(uploadRoute).toContain('uploadStage = "multipart-form-data"');
    expect(uploadRoute).toContain('uploadStage = "b2-media-upload"');
    expect(uploadRoute).toContain('[media-staging] upload request failed');
    expect(uploadRoute).toContain('errorMessage: error instanceof Error ? error.message.slice(0, 240)');
    expect(uploadRoute).toContain("خطای داخلی هنگام بارگذاری تصویر.");
  });
});

