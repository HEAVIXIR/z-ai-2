export type MediaUploadErrorCode =
  | "MEDIA_FILE_INVALID"
  | "MEDIA_IMAGE_INVALID"
  | "MEDIA_IMAGE_PROCESSING_FAILED"
  | "B2_MEDIA_CONFIG_MISSING"
  | "B2_MEDIA_CONFIG_INVALID"
  | "B2_MEDIA_WRITE_FAILED"
  | "MEDIA_AUDIT_FAILED";

export interface ClassifiedMediaFailure {
  code: MediaUploadErrorCode;
  error: string;
}

function safeErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message.slice(0, 300) : "";
}

export function classifyImageProcessingError(error: unknown): ClassifiedMediaFailure {
  const message = safeErrorMessage(error);
  const invalidImagePatterns = [
    /Image dimensions exceed the supported limit/i,
    /Image dimensions could not be verified/i,
    /Image could not be decoded/i,
    /Input image exceeds pixel limit/i,
  ];
  if (invalidImagePatterns.some((pattern) => pattern.test(message))) {
    return {
      code: "MEDIA_IMAGE_INVALID",
      error: "تصویر نامعتبر است یا ابعاد آن بیش از حد مجاز است.",
    };
  }
  return {
    code: "MEDIA_IMAGE_PROCESSING_FAILED",
    error: "پردازش تصویر در سرور ناموفق بود؛ لطفاً دوباره تلاش کنید یا تصویر دیگری انتخاب کنید.",
  };
}

export function classifyB2StorageError(error: unknown): ClassifiedMediaFailure {
  const message = safeErrorMessage(error);
  if (/B2 media storage is not configured/i.test(message)) {
    return {
      code: "B2_MEDIA_CONFIG_MISSING",
      error: "فضای ذخیره‌سازی تصاویر در این محیط پیکربندی نشده است؛ مدیر سیستم باید تنظیمات B2 را تکمیل کند.",
    };
  }
  if (/B2 media storage configuration is outside the approved scope/i.test(message)) {
    return {
      code: "B2_MEDIA_CONFIG_INVALID",
      error: "تنظیمات فضای ذخیره‌سازی تصاویر معتبر نیست؛ مدیر سیستم باید پیکربندی B2 را بررسی کند.",
    };
  }
  return {
    code: "B2_MEDIA_WRITE_FAILED",
    error: "ذخیره‌سازی تصویر در فضای پایدار ناموفق بود.",
  };
}

export function getMediaUploadHttpStatus(code: MediaUploadErrorCode | undefined): number {
  switch (code) {
    case "MEDIA_FILE_INVALID":
    case "MEDIA_IMAGE_INVALID":
      return 422;
    case "B2_MEDIA_CONFIG_MISSING":
    case "B2_MEDIA_CONFIG_INVALID":
      return 503;
    case "B2_MEDIA_WRITE_FAILED":
      return 502;
    case "MEDIA_IMAGE_PROCESSING_FAILED":
    case "MEDIA_AUDIT_FAILED":
    default:
      return 500;
  }
}
