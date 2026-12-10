import {
  FREE_LISTING_IMAGE_POLICY,
  PRO_LISTING_IMAGE_POLICY,
} from "@/lib/listing-image-policy-shared";

export const MAX_IMAGE_UPLOAD_BYTES = PRO_LISTING_IMAGE_POLICY.maxImageBytes;
export const FREE_MAX_IMAGE_UPLOAD_BYTES = FREE_LISTING_IMAGE_POLICY.maxImageBytes;
const MAX_SOURCE_IMAGE_BYTES = 100 * 1024 * 1024;
const MAX_DECODED_PIXELS = 48_000_000;
const MAX_IMAGE_DIMENSION = 12_000;
const MAX_UNRESIZED_FALLBACK_PIXELS = 12_000_000;
const MAX_OUTPUT_DIMENSION = 1_920;
const MAX_OUTPUT_PIXELS = 4_000_000;
const HEADER_SCAN_BYTES = 2 * 1024 * 1024;

type ImageDimensions = { width: number; height: number; animated: boolean };

export interface PreparedImageUpload {
  file: File;
  originalBytes: number;
  uploadBytes: number;
  compressed: boolean;
}

function readU24LE(bytes: Uint8Array, offset: number): number {
  return bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16);
}

function readJpegDimensions(bytes: Uint8Array): ImageDimensions | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const sof = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) {
      offset++;
      continue;
    }
    while (offset < bytes.length && bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === undefined) break;
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 2 > bytes.length) return null;
    const length = (bytes[offset] << 8) | bytes[offset + 1];
    if (length < 2 || offset + length > bytes.length) return null;
    if (sof.has(marker)) {
      if (length < 7) return null;
      return {
        height: (bytes[offset + 3] << 8) | bytes[offset + 4],
        width: (bytes[offset + 5] << 8) | bytes[offset + 6],
        animated: false,
      };
    }
    offset += length;
  }
  return null;
}

function parseDimensions(bytes: Uint8Array): ImageDimensions | null {
  // PNG / APNG
  if (
    bytes.length >= 24 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const animated = bytes.subarray(8).some((_, i) => {
      const j = i + 8;
      return j + 4 <= bytes.length &&
        bytes[j] === 0x61 && bytes[j + 1] === 0x63 && bytes[j + 2] === 0x54 && bytes[j + 3] === 0x4c;
    });
    return { width: view.getUint32(16), height: view.getUint32(20), animated };
  }

  // GIF is deliberately never canvas-compressed because doing so would flatten animation.
  if (bytes.length >= 10 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return {
      width: bytes[6] | (bytes[7] << 8),
      height: bytes[8] | (bytes[9] << 8),
      animated: true,
    };
  }

  // BMP
  if (bytes.length >= 26 && bytes[0] === 0x42 && bytes[1] === 0x4d) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return {
      width: Math.abs(view.getInt32(18, true)),
      height: Math.abs(view.getInt32(22, true)),
      animated: false,
    };
  }

  // WebP (VP8X, VP8L, or VP8). Detect animated WebP chunks before decode.
  if (
    bytes.length >= 30 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    const animated = bytes.subarray(12).some((_, i) => {
      const j = i + 12;
      return j + 4 <= bytes.length &&
        ((bytes[j] === 0x41 && bytes[j + 1] === 0x4e && bytes[j + 2] === 0x49 && bytes[j + 3] === 0x4d) ||
         (bytes[j] === 0x41 && bytes[j + 1] === 0x4e && bytes[j + 2] === 0x4d && bytes[j + 3] === 0x46));
    });
    const chunk = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
    if (chunk === "VP8X") {
      return { width: 1 + readU24LE(bytes, 24), height: 1 + readU24LE(bytes, 27), animated };
    }
    if (chunk === "VP8L" && bytes[20] === 0x2f) {
      const width = 1 + bytes[21] + ((bytes[22] & 0x3f) << 8);
      const height = 1 + ((bytes[22] >> 6) | (bytes[23] << 2) | ((bytes[24] & 0x0f) << 10));
      return { width, height, animated };
    }
    if (chunk === "VP8 " && bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff, animated };
    }
    return null;
  }

  return readJpegDimensions(bytes);
}

type DecodedImage = {
  width: number;
  height: number;
  draw: (context: CanvasRenderingContext2D, width: number, height: number) => void;
  close: () => void;
};

/** Prefer a downscaled ImageBitmap decode; only use full-resolution fallback for bounded sources. */
async function decodeImage(
  file: File,
  resize?: { width: number; height: number },
  allowFullResolutionFallback = true,
): Promise<DecodedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = resize
        ? await createImageBitmap(file, {
            resizeWidth: resize.width,
            resizeHeight: resize.height,
            resizeQuality: "high",
          })
        : await createImageBitmap(file);
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (context, width, height) => context.drawImage(bitmap, 0, 0, width, height),
        close: () => bitmap.close(),
      };
    } catch {
      // Some browsers expose ImageBitmap but fail to decode specific images.
      // Large inputs must not fall back to a full-resolution HTML image decode.
      if (!allowFullResolutionFallback) {
        throw new Error("مرورگر امکان کوچک‌سازی امن تصویر بزرگ را فراهم نمی‌کند؛ مرورگر را به‌روز کنید یا تصویر کوچک‌تری انتخاب کنید.");
      }
    }
  }

  if (!allowFullResolutionFallback) {
    throw new Error("مرورگر امکان کوچک‌سازی امن تصویر بزرگ را فراهم نمی‌کند؛ مرورگر را به‌روز کنید یا تصویر کوچک‌تری انتخاب کنید.");
  }
  if (typeof Image === "undefined" || typeof URL?.createObjectURL !== "function") {
    throw new Error("مرورگر امکان آماده‌سازی تصویر را فراهم نمی‌کند.");
  }

  const objectUrl = URL.createObjectURL(file);
  const image = new Image();
  try {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("مرورگر نتوانست تصویر را باز کند."));
      image.src = objectUrl;
    });
    return {
      width: image.naturalWidth,
      height: image.naturalHeight,
      draw: (context, width, height) => context.drawImage(image, 0, 0, width, height),
      close: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  quality: number,
  type: "image/webp" | "image/jpeg",
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob?.type === type ? blob : null), type, quality);
    } catch {
      resolve(null);
    }
  });
}

function formatBytes(bytes: number): string {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} مگابایت`
    : `${Math.max(1, Math.round(bytes / 1024))} کیلوبایت`;
}

/**
 * Normalize JPEG/PNG to metadata-free WebP and compress oversized static
 * raster images before upload. Header dimensions are checked before decoding;
 * animated formats are rejected rather than flattened. The server independently
 * validates the WebP container and re-encodes any input that is not safe to pass through.
 */
export async function prepareImageForUpload(
  file: File,
  maxBytes = MAX_IMAGE_UPLOAD_BYTES,
): Promise<PreparedImageUpload> {
  const requestedLimit = Number.isFinite(maxBytes) ? Math.floor(maxBytes) : FREE_MAX_IMAGE_UPLOAD_BYTES;
  const limit = Math.max(1, Math.min(requestedLimit, MAX_IMAGE_UPLOAD_BYTES));
  if (file.size > MAX_SOURCE_IMAGE_BYTES) {
    throw new Error("حجم فایل اصلی بیش از سقف امن ۱۰۰ مگابایت است؛ تصویر کوچک‌تری انتخاب کنید.");
  }

  // Inspect dimensions even when the compressed byte size is already below
  // the plan cap. Large phone photos are resized during browser decode so the
  // Worker receives only a bounded, already-normalized image.
  const header = new Uint8Array(await file.slice(0, Math.min(file.size, HEADER_SCAN_BYTES)).arrayBuffer());
  const dimensions = parseDimensions(header);
  if (!dimensions) {
    throw new Error("این فرمت تصویر برای فشرده‌سازی مرورگری پشتیبانی نمی‌شود.");
  }
  if (dimensions.animated) {
    throw new Error("برای حفظ پویانمایی، فایل متحرک از سقف مجاز این حساب بزرگ‌تر است و باید نسخه کوچک‌تری انتخاب شود.");
  }
  const sourcePixels = dimensions.width * dimensions.height;
  if (
    !dimensions.width ||
    !dimensions.height ||
    dimensions.width > MAX_IMAGE_DIMENSION ||
    dimensions.height > MAX_IMAGE_DIMENSION ||
    sourcePixels > MAX_DECODED_PIXELS
  ) {
    throw new Error("ابعاد تصویر بیش از حد مجاز است.");
  }

  // Normalize JPEG/PNG to metadata-free WebP in the browser even when the
  // source is already small. The Worker can then validate the bounded WebP
  // container and avoid an expensive second WASM decode/re-encode on Free CPU.
  // Existing small WebP files pass through; the server only takes its fast
  // path when the RIFF container is structurally valid and metadata-free.
  const requiresNormalization =
    file.type !== "image/webp" ||
    file.size > limit ||
    dimensions.width > MAX_OUTPUT_DIMENSION ||
    dimensions.height > MAX_OUTPUT_DIMENSION ||
    dimensions.width * dimensions.height > MAX_OUTPUT_PIXELS;
  if (!requiresNormalization) {
    return { file, originalBytes: file.size, uploadBytes: file.size, compressed: false };
  }

  // Older browsers without either ImageBitmap or HTMLImageElement decoding
  // can still upload already-bounded static files. Oversized/high-resolution
  // files still fail closed because they cannot be safely normalized here.
  const browserCanDecode =
    typeof createImageBitmap === "function" ||
    (typeof Image !== "undefined" && typeof URL?.createObjectURL === "function");
  if (
    !browserCanDecode &&
    file.size <= limit &&
    dimensions.width <= MAX_OUTPUT_DIMENSION &&
    dimensions.height <= MAX_OUTPUT_DIMENSION &&
    dimensions.width * dimensions.height <= MAX_OUTPUT_PIXELS
  ) {
    return { file, originalBytes: file.size, uploadBytes: file.size, compressed: false };
  }

  // Decode large originals directly to the 1920px / 4MP output envelope.
  // This avoids allocating a full-resolution bitmap for common 24–48MP phone photos.
  // If ImageBitmap resize is unavailable, fail closed above 12MP rather than
  // risking a large full-resolution HTMLImageElement allocation on mobile.
  const resizeScale = Math.min(
    1,
    MAX_OUTPUT_DIMENSION / dimensions.width,
    MAX_OUTPUT_DIMENSION / dimensions.height,
    Math.sqrt(MAX_OUTPUT_PIXELS / sourcePixels),
  );
  const resizeTarget = resizeScale < 1
    ? {
        width: Math.max(1, Math.round(dimensions.width * resizeScale)),
        height: Math.max(1, Math.round(dimensions.height * resizeScale)),
      }
    : undefined;
  const decoded = await decodeImage(
    file,
    resizeTarget,
    sourcePixels <= MAX_UNRESIZED_FALLBACK_PIXELS,
  );
  try {
    if (
      !decoded.width ||
      !decoded.height ||
      decoded.width > MAX_IMAGE_DIMENSION ||
      decoded.height > MAX_IMAGE_DIMENSION ||
      decoded.width * decoded.height > MAX_DECODED_PIXELS
    ) {
      throw new Error("ابعاد تصویر بیش از حد مجاز است.");
    }

    let scale = Math.min(
      1,
      MAX_OUTPUT_DIMENSION / decoded.width,
      MAX_OUTPUT_DIMENSION / decoded.height,
      Math.sqrt(MAX_OUTPUT_PIXELS / (decoded.width * decoded.height)),
    );

    for (let resizeAttempt = 0; resizeAttempt < 8; resizeAttempt++) {
      const width = Math.max(1, Math.round(decoded.width * scale));
      const height = Math.max(1, Math.round(decoded.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d", { alpha: true });
      if (!context) throw new Error("فشرده‌سازی تصویر در این مرورگر در دسترس نیست.");
      decoded.draw(context, width, height);

      for (const quality of [0.86, 0.76, 0.66, 0.56, 0.44, 0.32, 0.22]) {
        // WebP is preferred. If the browser lacks WebP encoding (or the
        // WebP result remains too large), retry as JPEG for ordinary photos.
        let blob = await canvasToBlob(canvas, quality, "image/webp");
        let outputType: "image/webp" | "image/jpeg" = "image/webp";

        if (!blob || blob.size > limit) {
          context.clearRect(0, 0, width, height);
          context.fillStyle = "#fff";
          context.fillRect(0, 0, width, height);
          decoded.draw(context, width, height);
          const jpegBlob = await canvasToBlob(canvas, quality, "image/jpeg");
          if (jpegBlob && (!blob || jpegBlob.size < blob.size)) {
            blob = jpegBlob;
            outputType = "image/jpeg";
          }
        }

        if (blob && blob.size <= limit) {
          const name = file.name.replace(/\.[^.]+$/, "") || "image";
          const ext = outputType === "image/webp" ? "webp" : "jpg";
          const optimized = new File([blob], `${name}.${ext}`, {
            type: outputType,
            lastModified: Date.now(),
          });
          return {
            file: optimized,
            originalBytes: file.size,
            uploadBytes: optimized.size,
            compressed: true,
          };
        }
      }
      scale *= 0.7;
    }
  } finally {
    decoded.close();
  }

  throw new Error("تصویر پس از فشرده‌سازی همچنان بزرگ‌تر از حد مجاز است؛ تصویر کوچک‌تری انتخاب کنید.");
}

export function describeCompression(result: PreparedImageUpload): string | null {
  if (!result.compressed) return null;
  if (result.uploadBytes >= result.originalBytes) {
    return "تصویر برای بارگذاری به فرمت WebP بهینه‌سازی شد.";
  }
  return `حجم تصویر از ${formatBytes(result.originalBytes)} به ${formatBytes(result.uploadBytes)} کاهش یافت.`;
}
