"use client";

import { useMemo, useState } from "react";
import { settleWithConcurrency } from "@/lib/settled-concurrency";
import { prepareImageForUpload } from "@/lib/browser-image-optimization";
import { FREE_LISTING_IMAGE_POLICY } from "@/lib/listing-image-policy-shared";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  ChevronLeft,
  Crown,
  Loader2,
  Lock,
  ImagePlus,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { toFa, toEnDigits, formatFullPrice } from "@/lib/format";
import AttributeFields, {
  type AttributeDef,
  type AttributeValue,
  buildAttributePayload,
  validateAttributeFields,
} from "@/components/listings/AttributeFields";

/* ============================================================
   SellIn7RegisterForm — client component for registering a
   device in the "Sell in 7 Days" campaign.

   Fields:
     deviceName, category, brand, model, year, workingHours,
     condition, location (province/city), sellerName, mobile,
     email, expectedPrice, description.

   The current Preview flow records an initial request only.
   No simulated payment is performed and no public submission
   can mark a prepayment as paid. On submit, the user receives
   a tracking code for the privacy-limited public status page.
   ============================================================ */

type Category = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  icon: string | null;
};
type Brand = {
  id: string;
  name: string;
  nameEn: string | null;
  slug: string;
  country: string | null;
  logoUrl: string | null;
};

type CampaignImage = {
  id: string;
  uploadId: string;
  file: File;
  previewUrl: string;
  assetId?: string;
};

const IRAN_PROVINCES = [
  "آذربایجان شرقی",
  "آذربایجان غربی",
  "اردبیل",
  "اصفهان",
  "البرز",
  "ایلام",
  "بوشهر",
  "تهران",
  "چهارمحال و بختیاری",
  "خراسان جنوبی",
  "خراسان رضوی",
  "خراسان شمالی",
  "خوزستان",
  "زنجان",
  "سمنان",
  "سیستان و بلوچستان",
  "فارس",
  "قزوین",
  "قم",
  "کردستان",
  "کرمان",
  "کرمانشاه",
  "کهگیلویه و بویراحمد",
  "گلستان",
  "گیلان",
  "لرستان",
  "مازندران",
  "مرکزی",
  "هرمزگان",
  "همدان",
  "یزد",
];

const CONDITIONS = [
  { v: "NEW", l: "نو" },
  { v: "USED", l: "کارکرده" },
  { v: "REFURBISHED", l: "بازسازی‌شده" },
  { v: "FOR_PARTS", l: "قطعات" },
];

const EMPTY_FORM = {
  deviceName: "",
  categoryId: "",
  brandId: "",
  brandQuery: "",
  modelName: "",
  year: "",
  workingHours: "",
  condition: "USED",
  province: "",
  city: "",
  sellerName: "",
  sellerMobile: "",
  sellerEmail: "",
  expectedPrice: "",
  description: "",
};

export default function SellIn7RegisterForm({
  categories,
  brands,
}: {
  categories: Category[];
  brands: Brand[];
}) {
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [attributes, setAttributes] = useState<AttributeValue>({});
  const [attributeDefs, setAttributeDefs] = useState<AttributeDef[]>([]);
  const [attributesLoaded, setAttributesLoaded] = useState(false);
  const [attributeErrors, setAttributeErrors] = useState<Record<string, string>>({});
  const [brandBoxOpen, setBrandBoxOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{
    trackingCode: string;
  } | null>(null);
  const [campaignImages, setCampaignImages] = useState<CampaignImage[]>([]);
  const [uploadGrantToken, setUploadGrantToken] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ completed: 0, total: 0 });

  // Offer the full active taxonomy, not only roots. Selecting a child category
  // lets the shared Attribute Engine compose inherited + leaf-specific fields.
  const categoryOptions = useMemo(() => {
    const byId = new Map(categories.map((category) => [category.id, category]));
    const pathFor = (category: Category) => {
      const parts = [category.name];
      const seen = new Set([category.id]);
      let parentId = category.parentId;
      for (let depth = 0; parentId && depth < 16; depth += 1) {
        if (seen.has(parentId)) break;
        seen.add(parentId);
        const parent = byId.get(parentId);
        if (!parent) break;
        parts.unshift(parent.name);
        parentId = parent.parentId;
      }
      return parts.join(" / ");
    };
    return categories
      .map((category) => ({ id: category.id, label: pathFor(category) }))
      .sort((a, b) => a.label.localeCompare(b.label, "fa"));
  }, [categories]);

  // Brand typeahead.
  const filteredBrands = useMemo(() => {
    const q = form.brandQuery.trim().toLowerCase();
    if (!q) return brands.slice(0, 30);
    return brands
      .filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          (b.nameEn ?? "").toLowerCase().includes(q),
      )
      .slice(0, 30);
  }, [brands, form.brandQuery]);

  const set = (k: keyof typeof form, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  const addCampaignImages = (selected: FileList | File[]) => {
    setImageError(null);
    const files = Array.from(selected);
    const remaining = Math.max(0, 8 - campaignImages.length);
    if (remaining === 0) {
      setImageError("حداکثر ۸ تصویر قابل انتخاب است.");
      return;
    }
    if (files.length > remaining) {
      setImageError(`فقط ${remaining} تصویر دیگر قابل افزودن است.`);
    }
    const accepted = files.slice(0, remaining);
    const unsupported = accepted.find((file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type));
    if (unsupported) {
      setImageError(`فرمت «${unsupported.name}» پشتیبانی نمی‌شود. فقط JPG، PNG و WebP مجاز هستند.`);
      return;
    }
    const next = accepted.map((file) => ({
      id: crypto.randomUUID(),
      uploadId: crypto.randomUUID().replaceAll("-", "").slice(0, 24),
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setCampaignImages((current) => [...current, ...next].slice(0, 8));
  };

  const removeCampaignImage = (imageId: string) => {
    const removed = campaignImages.find((image) => image.id === imageId);
    if (!removed || removed.assetId) return;
    URL.revokeObjectURL(removed.previewUrl);
    setCampaignImages((current) => current.filter((image) => image.id !== imageId));
  };

  const moveCampaignImage = (index: number, direction: -1 | 1) => {
    setCampaignImages((current) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= current.length) return current;
      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  };

  const fmt = (n: string) => {
    const digits = toEnDigits(n).replace(/[^\d]/g, "");
    if (!digits) return "";
    return Number(digits).toLocaleString("en-US");
  };

  const submit = async () => {
    setError(null);
    setImageError(null);
    if (!form.deviceName || form.deviceName.trim().length < 3) {
      setError("نام دستگاه الزامی است.");
      return;
    }
    if (!form.categoryId) {
      setError("انتخاب دسته‌بندی دقیق دستگاه الزامی است.");
      return;
    }
    if (!attributesLoaded) {
      setError("در حال دریافت مشخصات فنی دسته‌بندی هستیم؛ چند لحظه بعد دوباره تلاش کنید.");
      return;
    }
    const fieldErrors = validateAttributeFields(attributeDefs, attributes);
    setAttributeErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      setError("لطفاً مشخصات فنی الزامی دستگاه را تکمیل کنید.");
      return;
    }
    if (campaignImages.length < 3 || campaignImages.length > 8) {
      setImageError("برای ثبت درخواست، حداقل ۳ و حداکثر ۸ تصویر دستگاه انتخاب کنید.");
      return;
    }
    if (!form.sellerName || form.sellerName.trim().length < 3) {
      setError("نام فروشنده الزامی است.");
      return;
    }
    const mobile = toEnDigits(form.sellerMobile).replace(/[^\d+]/g, "");
    if (!/^09\d{9}$/.test(mobile)) {
      setError("شماره موبایل معتبر نیست. (مثال: 09121234567)");
      return;
    }

    setSubmitting(true);
    let readyImages = campaignImages;
    try {
      let token = uploadGrantToken;
      if (!token) {
        const intentResponse = await fetch("/api/sell-in-7-days/upload-intent", { method: "POST" });
        const intent = await intentResponse.json().catch(() => ({}));
        if (!intentResponse.ok || typeof intent.uploadToken !== "string") {
          throw new Error(intent.error || "آماده‌سازی امن بارگذاری تصاویر ناموفق بود.");
        }
        token = intent.uploadToken;
        setUploadGrantToken(token);
      }

      const pendingImages = readyImages.filter((image) => !image.assetId);
      if (pendingImages.length > 0) {
        setUploadingImages(true);
        setUploadProgress({ completed: 0, total: pendingImages.length });
        let completed = 0;
        const results = await settleWithConcurrency(pendingImages, 2, async (image) => {
          const prepared = await prepareImageForUpload(image.file, FREE_LISTING_IMAGE_POLICY.maxImageBytes);
          const formData = new FormData();
          formData.append("file", prepared.file, prepared.file.name);
          formData.append("assetId", image.uploadId);
          formData.append("altText", image.file.name.slice(0, 120));
          const response = await fetch("/api/sell-in-7-days/uploads", {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
          });
          const payload = await response.json().catch(() => ({}));
          if (response.status === 410) {
            throw new Error("UPLOAD_GRANT_EXPIRED");
          }
          if (!response.ok || typeof payload.assetId !== "string") {
            throw new Error(payload.error || `بارگذاری تصویر «${image.file.name}» ناموفق بود.`);
          }
          completed += 1;
          setUploadProgress({ completed, total: pendingImages.length });
          return { imageId: image.id, assetId: payload.assetId as string };
        });

        const uploadedById = new Map<string, string>();
        let firstUploadError: unknown = null;
        for (const result of results) {
          if (result.status === "fulfilled") {
            uploadedById.set(result.value.imageId, result.value.assetId);
          } else if (!firstUploadError) {
            firstUploadError = result.reason;
          }
        }
        readyImages = readyImages.map((image) => {
          const assetId = uploadedById.get(image.id);
          return assetId ? { ...image, assetId } : image;
        });
        setCampaignImages(readyImages);
        if (firstUploadError) {
          const expired = firstUploadError instanceof Error && firstUploadError.message === "UPLOAD_GRANT_EXPIRED";
          if (expired) {
            setUploadGrantToken(null);
            readyImages = readyImages.map((image) => ({
              ...image,
              assetId: undefined,
              uploadId: crypto.randomUUID().replaceAll("-", "").slice(0, 24),
            }));
            setCampaignImages(readyImages);
            throw new Error("مجوز بارگذاری منقضی شد؛ لطفاً دوباره ثبت را انجام دهید تا تصاویر با مجوز تازه بارگذاری شوند.");
          }
          const message = firstUploadError instanceof Error ? firstUploadError.message : "بارگذاری تصاویر ناموفق بود.";
          throw new Error(`${message} تصاویر موفق نگه داشته شدند؛ دوباره تلاش کنید تا فقط موارد باقی‌مانده بارگذاری شوند.`);
        }
      }

      const assetIds = readyImages.map((image) => image.assetId);
      if (assetIds.length !== readyImages.length || assetIds.some((id) => !id)) {
        throw new Error("بارگذاری همه تصاویر تکمیل نشده است.");
      }

      const payload = {
        deviceName: form.deviceName.trim(),
        categoryId: form.categoryId,
        attributeValues: buildAttributePayload(attributeDefs, attributes),
        brandId: form.brandId || null,
        modelName: form.modelName.trim() || null,
        year: form.year ? Number(toEnDigits(form.year)) : null,
        workingHours: form.workingHours
          ? Number(toEnDigits(form.workingHours))
          : null,
        condition: form.condition || null,
        province: form.province || null,
        city: form.city.trim() || null,
        sellerName: form.sellerName.trim(),
        sellerMobile: mobile,
        sellerEmail: form.sellerEmail.trim() || null,
        expectedPrice: toEnDigits(form.expectedPrice).replace(/[^\d]/g, "") || null,
        description: form.description.trim() || null,
        uploadGrantToken: token,
        assetIds,
      };
      const res = await fetch("/api/sell-in-7-days", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "خطا در ثبت درخواست. دوباره تلاش کنید.");
      }
      setSuccess({ trackingCode: json.trackingCode });
      readyImages.forEach((image) => URL.revokeObjectURL(image.previewUrl));
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "خطای شبکه.");
    } finally {
      setSubmitting(false);
      setUploadingImages(false);
    }
  };

  /* ----------------------- Success state ----------------------- */
  if (success) {
    return (
      <section className="relative overflow-hidden py-32">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_60%_at_50%_30%,rgba(245,130,32,0.15),transparent_70%)]" />
        <div className="mx-auto max-w-2xl px-6">
          <div className="rounded-3xl border border-emerald-500/20 bg-gradient-to-br from-emerald-950/30 via-[#141414] to-[#141414] p-10 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="mt-6 text-3xl font-black text-white">
              درخواست اولیه شما ثبت شد
            </h1>
            <p className="mt-3 text-sm leading-7 text-white/60">
              اطلاعات و تصاویر دستگاه با موفقیت ثبت شد و کد رهگیری صادر گردید. تصاویر
              به‌صورت خصوصی نگهداری می‌شوند و تا بررسی و تأیید مدیران عمومی نخواهند شد.
              در این نسخه پرداخت آنلاین فعال نیست و هیچ وجهی دریافت نشده است.
            </p>

            <div className="mt-8 rounded-2xl border border-[#F58220]/30 bg-[#F58220]/5 p-6">
              <div className="text-xs uppercase tracking-wider text-[#F58220]">
                کد رهگیری
              </div>
              <div
                dir="ltr"
                className="mt-2 break-all font-mono text-xl font-black tracking-[0.12em] text-white sm:text-2xl"
              >
                {success.trackingCode}
              </div>
              <p className="mt-3 text-[11px] text-white/45">
                این کد را برای پیگیری وضعیت دستگاه خود نگه دارید.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={`/sell-in-7-days/track?code=${success.trackingCode}`}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-l from-amber-500 to-[#F58220] px-6 text-sm font-bold text-white transition hover:brightness-110"
              >
                <Search className="h-4 w-4" />
                پیگیری درخواست
              </Link>
              <Link
                href="/sell-in-7-days"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 text-sm font-bold text-white transition hover:border-[#F58220]/40 hover:bg-[#F58220]/10"
              >
                <ArrowRight className="h-4 w-4" />
                بازگشت به صفحهٔ کمپین
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* ------------------------- Form --------------------------- */
  const inputCls =
    "h-12 w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-[#F58220]/60 focus:bg-white/[0.05]";
  const labelCls =
    "mb-1.5 block text-xs font-bold text-white/60";

  return (
    <section className="relative overflow-hidden py-24">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_50%_at_50%_10%,rgba(245,130,32,0.1),transparent_70%)]" />
      <div className="mx-auto max-w-4xl px-6 lg:px-10">
        {/* Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 text-xs text-white/40">
          <Link href="/sell-in-7-days" className="hover:text-[#F58220]">
            فروش در ۷ روز
          </Link>
          <ChevronLeft className="h-3 w-3" />
          <span className="text-white/70">ثبت دستگاه</span>
        </div>

        {/* Header */}
        <div className="mb-10 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#F58220]/30 bg-[#F58220]/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.25em] text-[#F58220]">
            <Crown className="h-4 w-4" />
            HEAVIX GUARANTEE
          </span>
          <h1 className="mt-4 text-3xl font-black text-white lg:text-4xl">
            ثبت دستگاه در کمپین فروش ویژه
          </h1>
          <p className="mt-3 text-sm leading-7 text-white/55">
            فرم زیر را با دقت پر کنید. کارشناسان ما پس از ثبت، با شما تماس
            می‌گیرند.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* MAIN FORM */}
          <div className="space-y-6 rounded-3xl border border-white/10 bg-white/[0.02] p-6 lg:p-8">
            {/* Device info */}
            <fieldset className="space-y-4">
              <legend className="flex items-center gap-2 text-sm font-black text-white">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F58220]/15 text-xs text-[#F58220]">
                  ۱
                </span>
                اطلاعات دستگاه
              </legend>
              <div>
                <label className={labelCls}>نام دستگاه *</label>
                <input
                  className={inputCls}
                  value={form.deviceName}
                  onChange={(e) => set("deviceName", e.target.value)}
                  placeholder="مثال: بیل مکانیکی کاترپیلار 320"
                />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className={labelCls}>دسته‌بندی</label>
                  <select
                    className={inputCls}
                    value={form.categoryId}
                    onChange={(e) => {
                      set("categoryId", e.target.value);
                      setAttributes({});
                      setAttributeDefs([]);
                      setAttributeErrors({});
                      setAttributesLoaded(false);
                    }}
                  >
                    <option value="">انتخاب دسته…</option>
                    {categoryOptions.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>برند</label>
                  <div className="relative">
                    <input
                      className={inputCls}
                      value={form.brandQuery}
                      onChange={(e) => {
                        set("brandQuery", e.target.value);
                        setBrandBoxOpen(true);
                      }}
                      onFocus={() => setBrandBoxOpen(true)}
                      onBlur={() => setTimeout(() => setBrandBoxOpen(false), 200)}
                      placeholder={
                        form.brandId
                          ? brands.find((b) => b.id === form.brandId)?.name ??
                            "انتخاب برند…"
                          : "جستجوی برند…"
                      }
                    />
                    {form.brandId && (
                      <button
                        type="button"
                        onClick={() => {
                          set("brandId", "");
                          set("brandQuery", "");
                        }}
                        className="absolute left-2 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-[10px] text-white/40 hover:text-white"
                      >
                        پاک کردن
                      </button>
                    )}
                    {brandBoxOpen && (
                      <div className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-white/10 bg-[#141414] p-1 shadow-2xl">
                        {filteredBrands.length === 0 && (
                          <div className="p-3 text-center text-xs text-white/40">
                            برندی یافت نشد.
                          </div>
                        )}
                        {filteredBrands.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              set("brandId", b.id);
                              set("brandQuery", b.name);
                              setBrandBoxOpen(false);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-right text-sm text-white/80 transition hover:bg-white/5"
                          >
                            {b.logoUrl ? (
                              <img
                                src={b.logoUrl}
                                alt={b.name}
                                className="h-5 w-5 rounded object-contain"
                              />
                            ) : (
                              <span className="flex h-5 w-5 items-center justify-center rounded bg-white/5 text-[10px] text-white/40">
                                {b.name.charAt(0)}
                              </span>
                            )}
                            <span className="flex-1">{b.name}</span>
                            {b.country && (
                              <span className="text-[10px] text-white/30">
                                {b.country}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                <div className="mb-3 text-xs font-black text-white">مشخصات فنی اختصاصی دستگاه</div>
                <AttributeFields
                  categoryId={form.categoryId || null}
                  modelId={null}
                  values={attributes}
                  onChange={(next) => {
                    setAttributes(next);
                    setAttributeErrors(validateAttributeFields(attributeDefs, next));
                  }}
                  errors={attributeErrors}
                  onAttributesLoaded={(definitions) => {
                    setAttributeDefs(definitions);
                    setAttributesLoaded(true);
                  }}
                />
                {form.categoryId && attributesLoaded && attributeDefs.length === 0 && (
                  <p role="status" className="mt-3 text-xs leading-6 text-amber-200/80">
                    برای این دسته هنوز ویژگی فنی فعالی تعریف نشده است. اطلاعات پایه دستگاه همچنان ثبت می‌شود.
                  </p>
                )}
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className={labelCls}>مدل</label>
                  <input
                    className={inputCls}
                    value={form.modelName}
                    onChange={(e) => set("modelName", e.target.value)}
                    placeholder="مثال: 320D"
                  />
                </div>
                <div>
                  <label className={labelCls}>سال ساخت</label>
                  <input
                    className={inputCls}
                    dir="ltr"
                    inputMode="numeric"
                    value={form.year ? toFa(form.year) : ""}
                    onChange={(e) => set("year", toEnDigits(e.target.value))}
                    placeholder="۱۴۰۲"
                  />
                </div>
                <div>
                  <label className={labelCls}>ساعت کار</label>
                  <input
                    className={inputCls}
                    dir="ltr"
                    inputMode="numeric"
                    value={form.workingHours ? toFa(form.workingHours) : ""}
                    onChange={(e) =>
                      set("workingHours", toEnDigits(e.target.value))
                    }
                    placeholder="۳۵۰۰"
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>وضعیت</label>
                <div className="flex flex-wrap gap-2">
                  {CONDITIONS.map((c) => (
                    <button
                      key={c.v}
                      type="button"
                      onClick={() => set("condition", c.v)}
                      className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                        form.condition === c.v
                          ? "bg-[#F58220] text-white"
                          : "border border-white/10 bg-white/[0.03] text-white/60 hover:border-[#F58220]/40"
                      }`}
                    >
                      {c.l}
                    </button>
                  ))}
                </div>
              </div>
            </fieldset>

            {/* Location */}
            <fieldset className="space-y-4 border-t border-white/5 pt-6">
              <legend className="flex items-center gap-2 text-sm font-black text-white">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F58220]/15 text-xs text-[#F58220]">
                  ۲
                </span>
                موقعیت دستگاه
              </legend>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className={labelCls}>استان</label>
                  <select
                    className={inputCls}
                    value={form.province}
                    onChange={(e) => set("province", e.target.value)}
                  >
                    <option value="">انتخاب استان…</option>
                    {IRAN_PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>شهر</label>
                  <input
                    className={inputCls}
                    value={form.city}
                    onChange={(e) => set("city", e.target.value)}
                    placeholder="مثال: تهران"
                  />
                </div>
              </div>
            </fieldset>

            {/* Private campaign images */}
            <fieldset className="space-y-4 border-t border-white/5 pt-6">
              <legend className="flex items-center gap-2 text-sm font-black text-white">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F58220]/15 text-xs text-[#F58220]">
                  ۳
                </span>
                تصاویر دستگاه (حداقل ۳، حداکثر ۸)
              </legend>
              <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/10 bg-black/30 p-5 text-center transition hover:border-[#F58220]/40">
                <ImagePlus className="mb-2 h-8 w-8 text-[#F58220]" />
                <span className="text-sm font-bold text-white/70">انتخاب تصاویر دستگاه</span>
                <span className="mt-1 text-[11px] text-white/40">JPG، PNG یا WebP · {toFa(campaignImages.length)} از ۸ تصویر · فشرده‌سازی پیش از ارسال</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={submitting || campaignImages.length >= 8}
                  className="hidden"
                  onChange={(event) => {
                    if (event.target.files?.length) addCampaignImages(event.target.files);
                    event.target.value = "";
                  }}
                />
              </label>
              {campaignImages.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {campaignImages.map((image, index) => (
                    <div key={image.id} className="overflow-hidden rounded-xl border border-white/10 bg-black/30">
                      <div className="relative">
                        <img src={image.previewUrl} alt={image.file.name} className="h-28 w-full object-cover" />
                        {index === 0 && <span className="absolute left-2 top-2 rounded-full bg-[#F58220] px-2 py-1 text-[9px] font-black text-white">تصویر اصلی</span>}
                      </div>
                      <div className="p-2">
                        <p className="truncate text-[10px] text-white/55" title={image.file.name}>{image.file.name}</p>
                        <p className="mt-1 text-[10px] text-emerald-300">{image.assetId ? "بارگذاری امن شد" : "آماده بارگذاری"}</p>
                        <div className="mt-2 flex items-center justify-between">
                          <button type="button" aria-label="انتقال تصویر به ابتدا" disabled={index === 0 || submitting} onClick={() => moveCampaignImage(index, -1)} className="rounded-md p-1 text-white/60 hover:bg-white/10 disabled:opacity-30"><ChevronUp className="h-4 w-4" /></button>
                          <button type="button" aria-label="انتقال تصویر به انتها" disabled={index === campaignImages.length - 1 || submitting} onClick={() => moveCampaignImage(index, 1)} className="rounded-md p-1 text-white/60 hover:bg-white/10 disabled:opacity-30"><ChevronDown className="h-4 w-4" /></button>
                          <button type="button" aria-label="حذف تصویر" disabled={submitting || Boolean(image.assetId)} onClick={() => removeCampaignImage(image.id)} className="rounded-md p-1 text-rose-300 hover:bg-rose-500/10 disabled:opacity-30"><X className="h-4 w-4" /></button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-[11px] leading-6 text-white/40">
                تصاویر پیش از ارسال به سرور در مرورگر فشرده می‌شوند و سقف نهایی هر تصویر دقیقاً ۵۰۰٬۰۰۰ بایت است. ترتیب تصاویر حفظ می‌شود و تصویر اول، تصویر اصلی پرونده خواهد بود. فایل‌های موقت خصوصی هستند و فقط مدیران دارای مجوز مشاهده رسانه به آن‌ها دسترسی دارند.
              </p>
              {uploadingImages && (
                <p className="text-xs font-bold text-[#F58220]">
                  بارگذاری تصاویر: {toFa(uploadProgress.completed)} از {toFa(uploadProgress.total)}
                </p>
              )}
              {imageError && (
                <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">{imageError}</p>
              )}
            </fieldset>

            {/* Seller info */}
            <fieldset className="space-y-4 border-t border-white/5 pt-6">
              <legend className="flex items-center gap-2 text-sm font-black text-white">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F58220]/15 text-xs text-[#F58220]">
                  ۴
                </span>
                اطلاعات فروشنده
              </legend>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className={labelCls}>نام و نام خانوادگی *</label>
                  <input
                    className={inputCls}
                    value={form.sellerName}
                    onChange={(e) => set("sellerName", e.target.value)}
                    placeholder="نام کامل"
                  />
                </div>
                <div>
                  <label className={labelCls}>شماره موبایل *</label>
                  <input
                    className={inputCls}
                    dir="ltr"
                    inputMode="tel"
                    value={form.sellerMobile}
                    onChange={(e) => set("sellerMobile", e.target.value)}
                    placeholder="09121234567"
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>ایمیل (اختیاری)</label>
                <input
                  className={inputCls}
                  dir="ltr"
                  type="email"
                  value={form.sellerEmail}
                  onChange={(e) => set("sellerEmail", e.target.value)}
                  placeholder="email@example.com"
                />
              </div>
            </fieldset>

            {/* Price + description */}
            <fieldset className="space-y-4 border-t border-white/5 pt-6">
              <legend className="flex items-center gap-2 text-sm font-black text-white">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F58220]/15 text-xs text-[#F58220]">
                  ۵
                </span>
                قیمت و توضیحات
              </legend>
              <div>
                <label className={labelCls}>قیمت پیشنهادی (تومان)</label>
                <input
                  className={inputCls}
                  dir="ltr"
                  inputMode="numeric"
                  value={form.expectedPrice ? toFa(fmt(form.expectedPrice)) : ""}
                  onChange={(e) =>
                    set("expectedPrice", toEnDigits(e.target.value))
                  }
                  placeholder="مثال: ۸٬۵۰۰٬۰۰۰٬۰۰۰"
                />
                {form.expectedPrice && (
                  <p className="mt-1 text-[11px] text-white/40">
                    {formatFullPrice(BigInt(toEnDigits(form.expectedPrice).replace(/[^\d]/g, "") || "0"))}
                  </p>
                )}
              </div>
              <div>
                <label className={labelCls}>توضیحات</label>
                <textarea
                  rows={4}
                  className="w-full rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white placeholder:text-white/30 outline-none transition focus:border-[#F58220]/60 focus:bg-white/[0.05]"
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="شرح کامل دستگاه، تاریخچهٔ تعمیرات، تجهیزات جانبی، وضعیت فنی و…"
                />
              </div>
            </fieldset>
          </div>

          {/* SIDEBAR — payment disclosure + submit */}
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-[#F58220]/20 bg-gradient-to-br from-amber-950/30 via-[#141414] to-[#141414] p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F58220]">
                <Lock className="h-4 w-4" />
                پرداخت و شرایط ثبت درخواست
              </div>
              <div className="mt-3 text-lg font-black text-white">
                پرداخت آنلاین در این نسخه فعال نیست
              </div>
              <p className="mt-2 text-xs leading-6 text-white/55">
                در نسخه فعلی هیچ مبلغی برای ثبت اولیه دریافت نمی‌شود. هرگونه
                هزینه احتمالی، روش پرداخت و شرایط خدمت پیش از شروع به‌صورت کتبی
                اعلام می‌شود و فقط با تأیید شما قابل انجام است.
              </p>
              <div className="mt-5 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-bold text-amber-200">
                <Lock className="h-4 w-4" />
                درخواست اولیه — بدون دریافت وجه
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                شفافیت فرآیند
              </div>
              <p className="mt-3 text-[11px] leading-6 text-white/55">
                ثبت این فرم فقط ایجاد درخواست اولیه است. هرگونه کارشناسی، هزینه،
                کارمزد، بازپرداخت یا زمان‌بندی فروش، پیش از شروع خدمت و در قرارداد
                کتبی مشخص می‌شود و بدون تأیید شما تعهدی ایجاد نخواهد شد.
              </p>
            </div>

            {error && (
              <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs font-bold text-red-300">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={submit}
              className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-l from-amber-500 to-[#F58220] text-sm font-black text-white shadow-lg shadow-orange-950/40 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  {uploadingImages ? "در حال بارگذاری تصاویر…" : "در حال ثبت…"}
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5" />
                  ثبت نهایی درخواست
                  <ArrowLeft className="h-4 w-4" />
                </>
              )}
            </button>
            <p className="text-center text-[10px] leading-5 text-white/40">
              با ثبت درخواست، هیچ پرداختی انجام نمی‌شود و وضعیت پرونده در انتظار بررسی و
              تأیید مراحل بعدی باقی می‌ماند.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}
