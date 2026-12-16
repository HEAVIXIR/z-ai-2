"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { describeCompression, prepareImageForUpload } from "@/lib/browser-image-optimization";
import { settleWithConcurrency } from "@/lib/settled-concurrency";
import {
  FREE_LISTING_IMAGE_POLICY,
  PRO_LISTING_IMAGE_POLICY,
  PREMIUM_LISTING_IMAGE_POLICY,
  type ListingImagePolicy,
} from "@/lib/listing-image-policy-shared";

const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

type UploadedMediaAsset = { assetId: string; url: string };

type Props = {
  images: string[];
  onChange: (images: string[]) => void;
  /** Stable staging identifiers for canonical attach/retry flows. */
  onAssetsChange?: (assets: UploadedMediaAsset[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
  required?: boolean;
  entityType?: "Listing" | "BuyRequest";
};

export default function ListingImageUploader({
  images,
  onChange,
  onAssetsChange,
  onUploadingChange,
  required = false,
  entityType = "Listing",
}: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const uploadedAssetsRef = useRef<UploadedMediaAsset[]>([]);
  const [removingImageUrl, setRemovingImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ completed: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [policy, setPolicy] = useState<ListingImagePolicy>(FREE_LISTING_IMAGE_POLICY);
  const [policyReady, setPolicyReady] = useState(false);
  const [policyAvailable, setPolicyAvailable] = useState(false);
  const [policyError, setPolicyError] = useState<string | null>(null);
  const [policyRetryKey, setPolicyRetryKey] = useState(0);
  const maxImages = policy.maxImages;
  const maxImageSizeLabel = policy.maxImageBytes < 1_000_000
    ? `${Math.round(policy.maxImageBytes / 1000)} کیلوبایت`
    : "۱ مگابایت";

  useEffect(() => {
    const controller = new AbortController();
    setPolicyReady(false);
    setPolicyError(null);
    fetch("/api/media/staging", { method: "GET", cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(typeof payload?.error === "string" ? payload.error : "دریافت محدودیت تصاویر ناموفق بود.");
        }
        const next = payload?.policy as ListingImagePolicy | undefined;
        if (
          !next ||
          !(next.tier === "FREE" || next.tier === "PRO" || next.tier === "PREMIUM") ||
          !(next.planCode === "BASIC" || next.planCode === "PRO" || next.planCode === "PREMIUM") ||
          !Number.isInteger(next.maxImages) ||
          !Number.isInteger(next.maxImageBytes)
        ) {
          throw new Error("پاسخ محدودیت تصاویر از سرور معتبر نیست.");
        }
        setPolicy({
          tier: next.tier,
          planCode: next.planCode,
          maxListings:
            next.tier === "PREMIUM"
              ? PREMIUM_LISTING_IMAGE_POLICY.maxListings
              : next.tier === "PRO"
                ? PRO_LISTING_IMAGE_POLICY.maxListings
                : FREE_LISTING_IMAGE_POLICY.maxListings,
          maxImages: Math.min(8, Math.max(1, next.maxImages)),
          maxImageBytes: Math.min(
            next.tier === "FREE" ? FREE_LISTING_IMAGE_POLICY.maxImageBytes : 1_000_000,
            Math.max(1, next.maxImageBytes),
          ),
          monthlyOrdinaryListings: Math.max(0, Number(next.monthlyOrdinaryListings ?? (
            next.tier === "PREMIUM" ? PREMIUM_LISTING_IMAGE_POLICY.monthlyOrdinaryListings :
            next.tier === "PRO" ? PRO_LISTING_IMAGE_POLICY.monthlyOrdinaryListings :
            FREE_LISTING_IMAGE_POLICY.monthlyOrdinaryListings
          ))),
          monthlyFeaturedListings: Math.max(0, Number(next.monthlyFeaturedListings ?? (
            next.tier === "PREMIUM" ? PREMIUM_LISTING_IMAGE_POLICY.monthlyFeaturedListings :
            next.tier === "PRO" ? PRO_LISTING_IMAGE_POLICY.monthlyFeaturedListings :
            FREE_LISTING_IMAGE_POLICY.monthlyFeaturedListings
          ))),
        });
        setPolicyAvailable(true);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setPolicyAvailable(false);
        setPolicyError(error instanceof Error ? error.message : "دریافت محدودیت تصاویر ناموفق بود.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setPolicyReady(true);
      });
    return () => controller.abort();
  }, [policyRetryKey]);

  const uploadFiles = async (selected: FileList | File[]) => {
    const files = Array.from(selected);
    if (!files.length || !policyReady || !policyAvailable) return;
    setError(null);
    setNotice(null);

    const remaining = Math.max(0, maxImages - images.length);
    if (remaining === 0) {
      setError(`حداکثر ${maxImages} تصویر قابل ثبت است.`);
      return;
    }
    if (files.length > remaining) {
      setError(`فقط ${remaining} تصویر دیگر قابل افزودن است. تعداد فایل‌های انتخاب‌شده را کاهش دهید.`);
      return;
    }

    const accepted = files;
    setUploading(true);
    onUploadingChange?.(true);
    setProgress({ completed: 0, total: accepted.length });
    let successfulUploads = 0;

    try {
      // Two concurrent uploads reduce serial B2/network wait without opening
      // an unbounded burst when a higher-tier account selects many images.
      const results = await settleWithConcurrency(accepted, 2, async (source) => {
        if (!SUPPORTED_IMAGE_TYPES.has(source.type)) {
          throw new Error(`فرمت «${source.name}» پشتیبانی نمی‌شود. فقط JPG، PNG و WebP مجاز هستند.`);
        }

        const prepared = await prepareImageForUpload(source, policy.maxImageBytes);
        const body = new FormData();
        body.append("file", prepared.file);
        body.append("entityType", entityType);

        const response = await fetch("/api/media/staging", {
          method: "POST",
          body,
        });
        const result = await response.json().catch(() => null);
        if (
          !response.ok ||
          typeof result?.url !== "string" ||
          typeof result?.assetId !== "string"
        ) {
          throw new Error(result?.error ?? `آپلود تصویر «${source.name}» ناموفق بود.`);
        }

        successfulUploads += 1;
        setProgress({ completed: successfulUploads, total: accepted.length });
        return {
          url: result.url as string,
          asset: { assetId: result.assetId as string, url: result.url as string },
          compression: describeCompression(prepared),
        };
      });

      const uploaded: string[] = [];
      const uploadedAssets: UploadedMediaAsset[] = [];
      const compressionNotes: string[] = [];
      let hasFailure = false;
      let firstFailure: unknown;

      // Promise results retain input order, so the primary image and gallery
      // ordering stay deterministic even when network requests finish out of order.
      for (const result of results) {
        if (result.status === "fulfilled") {
          uploaded.push(result.value.url);
          uploadedAssets.push(result.value.asset);
          if (result.value.compression) compressionNotes.push(result.value.compression);
        } else if (!hasFailure) {
          hasFailure = true;
          firstFailure = result.reason;
        }
      }

      if (uploaded.length) {
        onChange([...images, ...uploaded].slice(0, maxImages));
        uploadedAssetsRef.current = [...uploadedAssetsRef.current, ...uploadedAssets];
        onAssetsChange?.(uploadedAssetsRef.current);
      }

      if (hasFailure) {
        const message =
          firstFailure instanceof Error
            ? firstFailure.message
            : "آپلود تصویر با خطای غیرمنتظره مواجه شد.";
        setError(`${message}${uploaded.length ? ` ${uploaded.length} تصویر با موفقیت آپلود شدند.` : ""}`);
      } else if (compressionNotes.length) {
        setNotice(`${uploaded.length} تصویر با موفقیت آپلود شد. ${compressionNotes[0]}`);
      } else if (uploaded.length) {
        setNotice(`${uploaded.length} تصویر با موفقیت آپلود شد.`);
      }
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "آپلود تصویر با خطای غیرمنتظره مواجه شد.",
      );
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const removeImage = async (imageUrl: string, index: number) => {
    if (uploading || removingImageUrl) return;
    setError(null);
    setRemovingImageUrl(imageUrl);
    try {
      const pathname = new URL(imageUrl, window.location.origin).pathname;
      const match = /^\/api\/media\/([a-f0-9]{24})$/.exec(pathname);
      if (match) {
        const response = await fetch(`/api/media/${match[1]}`, { method: "DELETE" });
        const payload = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(payload?.error ?? "حذف تصویر از فضای ذخیره‌سازی ناموفق بود.");
        }
        uploadedAssetsRef.current = uploadedAssetsRef.current.filter((asset) => asset.assetId !== match[1]);
        onAssetsChange?.(uploadedAssetsRef.current);
      }
      onChange(images.filter((_, itemIndex) => itemIndex !== index));
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "حذف تصویر ناموفق بود.");
    } finally {
      setRemovingImageUrl(null);
    }
  };

  return (
    <div>
      <label className="mb-1.5 block text-xs font-bold text-white/60">
        تصاویر{required ? " *" : " (اختیاری)"}
      </label>
      <button
        type="button"
        disabled={uploading || !policyReady || !policyAvailable || images.length >= maxImages}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          if (!uploading && policyAvailable && event.dataTransfer.files.length) void uploadFiles(event.dataTransfer.files);
        }}
        className="flex min-h-40 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/10 bg-black/30 p-5 text-center transition hover:border-[#F58220]/40 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {uploading ? (
          <Loader2 className="mb-3 h-10 w-10 animate-spin text-[#F58220]" />
        ) : (
          <ImagePlus className="mb-3 h-10 w-10 text-white/30" />
        )}
        <span className="text-sm font-bold text-white/60">
          {uploading ? "در حال آپلود تصاویر واقعی..." : !policyReady ? "در حال بررسی محدودیت تصاویر..." : !policyAvailable ? "بارگذاری تصاویر موقتاً در دسترس نیست" : "تصاویر را انتخاب کنید"}
        </span>
        <span className="mt-1 text-[11px] text-white/30">
          {policy.tier === "PREMIUM" ? "اشتراک پریمیوم" : policy.tier === "PRO" ? "اشتراک حرفه‌ای" : "اشتراک پایه"} · حداکثر {maxImages} عکس · هر عکس تا {maxImageSizeLabel} · بهینه‌سازی خودکار
        </span>
        {uploading && (
          <span className="mt-2 text-xs text-[#F58220]">
            {progress.completed} از {progress.total} تصویر آپلود شد
          </span>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        disabled={uploading || !policyReady || !policyAvailable || images.length >= maxImages}
        onChange={(event) => {
          if (event.target.files) void uploadFiles(event.target.files);
        }}
      />

      {policyError && (
        <div role="alert" className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] px-3 py-3 text-xs leading-6 text-amber-200">
          <p>{policyError}</p>
          <button
            type="button"
            onClick={() => setPolicyRetryKey((current) => current + 1)}
            className="mt-2 rounded-lg border border-amber-300/30 px-3 py-1.5 font-bold hover:bg-amber-300/10"
          >
            تلاش مجدد برای دریافت محدودیت تصاویر
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-xl border border-red-500/30 bg-red-500/[0.07] px-3 py-2 text-xs leading-6 text-red-300">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-2 text-xs text-emerald-300">
          {notice}
        </p>
      )}

      {images.length > 0 && (
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
          {images.map((imageUrl, index) => (
            <div
              key={imageUrl}
              className="group relative aspect-square overflow-hidden rounded-xl border border-white/10 bg-black/40"
            >
              <img
                src={imageUrl}
                alt={`تصویر ${index + 1}`}
                className="h-full w-full object-cover"
                loading="lazy"
              />
              {index === 0 && (
                <span className="absolute right-1 top-1 rounded bg-[#F58220] px-1.5 py-0.5 text-[8px] font-black text-white">
                  تصویر اصلی
                </span>
              )}
              <button
                type="button"
                aria-label={`حذف تصویر ${index + 1}`}
                disabled={uploading || removingImageUrl !== null}
                onClick={() => void removeImage(imageUrl, index)}
                className="absolute left-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/75 text-white/80 transition hover:bg-red-500 hover:text-white disabled:opacity-50"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="mt-3 flex items-center justify-between text-[11px] text-white/35">
        <span>{images.length} از {maxImages} تصویر آپلود شده</span>
        <span>{required ? "حداقل یک تصویر الزامی است" : "افزودن تصویر اختیاری است"}</span>
      </div>
    </div>
  );
}
