import decodeJpeg, { init as initJpegDecode } from "@jsquash/jpeg/decode";
import decodePng, { init as initPngDecode } from "@jsquash/png/decode";
import encodePng, { init as initPngEncode } from "@jsquash/png/encode";
import decodeWebp, { init as initWebpDecode } from "@jsquash/webp/decode";
import encodeWebp, { init as initWebpEncode } from "@jsquash/webp/encode";
import resizeImage, { initResize } from "@jsquash/resize";
import type { ImageType } from "@/lib/upload-security";

// Workerd keeps the conservative 12MP cap to bound WASM memory/CPU.
// Vercel's native Sharp path can safely resize modern 48MP phone photos.
const MAX_INPUT_PIXELS = 12_000_000;
const MAX_DIMENSION = 6_000;
const MAX_NODE_INPUT_PIXELS = 50_000_000;
const MAX_NODE_DIMENSION = 9_000;
const MAX_OUTPUT_DIMENSION = 1_920;

export interface OptimizedImage {
  buffer: Buffer;
  type: ImageType;
  ext: string;
  mime: string;
  reencoded: boolean;
  /** Narrowly-scoped test instrumentation for the capped-output path.
   *  Undefined when maxOutputBytes is not set. Does not affect production
   *  behavior — callers use buffer/type/ext/mime/reencoded, not this field. */
  diagnostic?: {
    /** Which encode path produced the output. */
    path: "fast" | "fallback";
    /** Byte length of the initial fast encode (quality 80, method 1). */
    fastEncodeBytes: number;
    /** Byte length of the fallback encode that fit the cap (fallback path only). */
    fallbackEncodeBytes?: number;
    /** Zero-based resize attempt index that produced the fitting encode (fallback path only). */
    resizeAttempt?: number;
  };
}

const OUTPUT_FORMATS: Record<ImageType, { ext: string; mime: string }> = {
  jpeg: { ext: "jpg", mime: "image/jpeg" },
  png: { ext: "png", mime: "image/png" },
  webp: { ext: "webp", mime: "image/webp" },
};

let jpegDecoderReady: Promise<void> | null = null;
let pngDecoderReady: Promise<void> | null = null;
let pngEncoderReady: Promise<void> | null = null;
let webpDecoderReady: Promise<void> | null = null;
let webpEncoderReady: Promise<void> | null = null;
let resizeReady: Promise<void> | null = null;

function toArrayBuffer(buffer: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(buffer.byteLength);
  copy.set(buffer);
  return copy.buffer;
}

type HeavixWasmModules = {
  JPEG_DEC_WASM: WebAssembly.Module;
  PNG_WASM: WebAssembly.Module;
  WEBP_DEC_WASM: WebAssembly.Module;
  WEBP_ENC_WASM: WebAssembly.Module;
  RESIZE_WASM: WebAssembly.Module;
};

function getWasmModules(): HeavixWasmModules | null {
  return (
    globalThis as typeof globalThis & {
      __HEAVIX_WASM_MODULES__?: HeavixWasmModules;
    }
  ).__HEAVIX_WASM_MODULES__ ?? null;
}

function requiredWasmModules(): HeavixWasmModules {
  const modules = getWasmModules();
  if (!modules) throw new Error("Cloudflare WASM codec modules are not initialized");
  return modules;
}

async function initializeJpegDecoder(): Promise<void> {
  if (!jpegDecoderReady) {
    jpegDecoderReady = initJpegDecode(requiredWasmModules().JPEG_DEC_WASM)
      .then(() => undefined)
      .catch((error) => {
        jpegDecoderReady = null;
        throw error;
      });
  }
  await jpegDecoderReady;
}

async function initializePngDecoder(): Promise<void> {
  if (!pngDecoderReady) {
    pngDecoderReady = initPngDecode(requiredWasmModules().PNG_WASM)
      .then(() => undefined)
      .catch((error) => {
        pngDecoderReady = null;
        throw error;
      });
  }
  await pngDecoderReady;
}

async function initializePngEncoder(): Promise<void> {
  if (!pngEncoderReady) {
    pngEncoderReady = initPngEncode(requiredWasmModules().PNG_WASM)
      .then(() => undefined)
      .catch((error) => {
        pngEncoderReady = null;
        throw error;
      });
  }
  await pngEncoderReady;
}

async function initializeWebpDecoder(): Promise<void> {
  if (!webpDecoderReady) {
    webpDecoderReady = initWebpDecode(requiredWasmModules().WEBP_DEC_WASM)
      .then(() => undefined)
      .catch((error) => {
        webpDecoderReady = null;
        throw error;
      });
  }
  await webpDecoderReady;
}

async function initializeWebpEncoder(): Promise<void> {
  if (!webpEncoderReady) {
    webpEncoderReady = initWebpEncode(requiredWasmModules().WEBP_ENC_WASM)
      .then(() => undefined)
      .catch((error) => {
        webpEncoderReady = null;
        throw error;
      });
  }
  await webpEncoderReady;
}

async function initializeResizer(): Promise<void> {
  if (!resizeReady) {
    resizeReady = initResize(requiredWasmModules().RESIZE_WASM)
      .then(() => undefined)
      .catch((error) => {
        resizeReady = null;
        throw error;
      });
  }
  await resizeReady;
}

function assertDimensions(image: ImageData): void {
  const { width, height, data } = image;
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    width > MAX_DIMENSION ||
    height > MAX_DIMENSION ||
    width * height > MAX_INPUT_PIXELS ||
    data.length !== width * height * 4
  ) {
    throw new Error("Image dimensions exceed the supported limit");
  }
}

function readUInt24LE(buffer: Buffer, offset: number): number {
  return buffer[offset] | (buffer[offset + 1] << 8) | (buffer[offset + 2] << 16);
}

function readJpegDimensions(buffer: Buffer): { width: number; height: number } | null {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;
  const startOfFrame = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
  let offset = 2;
  while (offset + 4 <= buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset++;
      continue;
    }
    while (offset < buffer.length && buffer[offset] === 0xff) offset++;
    if (offset >= buffer.length) break;
    const marker = buffer[offset++];
    if (marker === 0x00 || marker === 0x01 || marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 2 > buffer.length) break;
    const segmentLength = buffer.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buffer.length) break;
    if (startOfFrame.has(marker) && segmentLength >= 7) {
      return {
        height: buffer.readUInt16BE(offset + 3),
        width: buffer.readUInt16BE(offset + 5),
      };
    }
    offset += segmentLength;
  }
  return null;
}

type WebpInspection = {
  width: number;
  height: number;
  hasMetadata: boolean;
  animated: boolean;
  safeChunks: boolean;
};

function inspectWebp(buffer: Buffer): WebpInspection | null {
  if (
    buffer.length < 20 ||
    buffer.toString("ascii", 0, 4) !== "RIFF" ||
    buffer.toString("ascii", 8, 12) !== "WEBP"
  ) {
    return null;
  }

  const riffEnd = buffer.readUInt32LE(4) + 8;
  if (riffEnd !== buffer.length || riffEnd < 20) return null;

  const knownChunks = new Set([
    "VP8X",
    "VP8 ",
    "VP8L",
    "ALPH",
    "ANIM",
    "ANMF",
    "ICCP",
    "EXIF",
    "XMP ",
  ]);
  let offset = 12;
  let width = 0;
  let height = 0;
  let hasImageData = false;
  let hasMetadata = false;
  let animated = false;
  let safeChunks = true;

  while (offset < riffEnd) {
    if (offset + 8 > riffEnd) return null;
    const chunkType = buffer.toString("ascii", offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const data = offset + 8;
    const chunkEnd = data + chunkSize;
    const paddedEnd = chunkEnd + (chunkSize & 1);
    if (chunkEnd < data || paddedEnd > riffEnd) return null;

    if (!knownChunks.has(chunkType)) safeChunks = false;
    if (chunkType === "ICCP" || chunkType === "EXIF" || chunkType === "XMP ") {
      hasMetadata = true;
    }
    if (chunkType === "ANIM" || chunkType === "ANMF") animated = true;

    if (chunkType === "VP8X") {
      if (chunkSize < 10) return null;
      const flags = buffer[data];
      if ((flags & 0x2c) !== 0) hasMetadata = true;
      if ((flags & 0x02) !== 0) animated = true;
      width = readUInt24LE(buffer, data + 4) + 1;
      height = readUInt24LE(buffer, data + 7) + 1;
    } else if (chunkType === "VP8 " && chunkSize >= 10) {
      if (
        buffer[data + 3] === 0x9d &&
        buffer[data + 4] === 0x01 &&
        buffer[data + 5] === 0x2a
      ) {
        hasImageData = true;
        if (!width || !height) {
          width = buffer.readUInt16LE(data + 6) & 0x3fff;
          height = buffer.readUInt16LE(data + 8) & 0x3fff;
        }
      }
    } else if (chunkType === "VP8L" && chunkSize >= 5 && buffer[data] === 0x2f) {
      hasImageData = true;
      if (!width || !height) {
        const bits =
          buffer[data + 1] |
          (buffer[data + 2] << 8) |
          (buffer[data + 3] << 16) |
          (buffer[data + 4] << 24);
        width = (bits & 0x3fff) + 1;
        height = ((bits >>> 14) & 0x3fff) + 1;
      }
    }

    offset = paddedEnd;
  }

  if (
    offset !== riffEnd ||
    !hasImageData ||
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return null;
  }

  return { width, height, hasMetadata, animated, safeChunks };
}

function readWebpDimensions(buffer: Buffer): { width: number; height: number } | null {
  const inspected = inspectWebp(buffer);
  return inspected ? { width: inspected.width, height: inspected.height } : null;
}

function readImageDimensions(buffer: Buffer, type: ImageType): { width: number; height: number } | null {
  if (type === "png") {
    if (buffer.length < 24 || buffer.toString("ascii", 12, 16) !== "IHDR") return null;
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }
  if (type === "jpeg") return readJpegDimensions(buffer);
  return readWebpDimensions(buffer);
}

function assertHeaderDimensions(buffer: Buffer, type: ImageType): void {
  const dimensions = readImageDimensions(buffer, type);
  if (!dimensions) throw new Error("Image could not be decoded");
  const { width, height } = dimensions;
  if (!Number.isInteger(width) || !Number.isInteger(height) ||
      width <= 0 || height <= 0 ||
      width > MAX_DIMENSION || height > MAX_DIMENSION ||
      width * height > MAX_INPUT_PIXELS) {
    throw new Error("Image dimensions exceed the supported limit");
  }
}

async function resizeIfNeeded(image: ImageData): Promise<ImageData> {
  const longestEdge = Math.max(image.width, image.height);
  if (longestEdge <= MAX_OUTPUT_DIMENSION) return image;

  await initializeResizer();
  const ratio = MAX_OUTPUT_DIMENSION / longestEdge;
  const width = Math.max(1, Math.round(image.width * ratio));
  const height = Math.max(1, Math.round(image.height * ratio));
  return resizeImage(image, {
    width,
    height,
    method: "lanczos3",
    fitMethod: "contain",
    premultiply: true,
    linearRGB: true,
  });
}

/**
 * Node-runtime fallback for hosts (notably Vercel) that do not receive the
 * Cloudflare Worker WASM registry. Sharp is already an application dependency.
 * Keep the same header/pixel limits and output contract as the Workerd path.
 */
async function optimizeWithNodeCodec(
  buffer: Buffer,
  detectedType: ImageType,
  maxOutputBytes?: number,
): Promise<OptimizedImage> {
  const sharpModule = await import("sharp");
  const sharp = sharpModule.default;
  const metadata = await sharp(buffer, { limitInputPixels: MAX_NODE_INPUT_PIXELS }).metadata();
  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;
  if (
    !width || !height ||
    width > MAX_NODE_DIMENSION ||
    height > MAX_NODE_DIMENSION ||
    width * height > MAX_NODE_INPUT_PIXELS
  ) {
    throw new Error("Image dimensions exceed the supported limit");
  }
  const originalMaxEdge = Math.max(width, height);
  const input = sharp(buffer, { limitInputPixels: MAX_NODE_INPUT_PIXELS }).rotate();
  const normalized = input.resize({
    width: MAX_OUTPUT_DIMENSION,
    height: MAX_OUTPUT_DIMENSION,
    fit: "inside",
    withoutEnlargement: true,
  });

  if (maxOutputBytes !== undefined) {
    if (!Number.isSafeInteger(maxOutputBytes) || maxOutputBytes < 1 || maxOutputBytes > 2 * 1024 * 1024) {
      throw new Error("Invalid image output byte limit");
    }
    const qualities = [80, 72, 56];
    let fastEncodeBytes = 0;
    for (let attempt = 0; attempt < 2; attempt++) {
      const pipeline = attempt === 0
        ? normalized.clone()
        : sharp(buffer, { limitInputPixels: MAX_NODE_INPUT_PIXELS }).rotate().resize({
            width: Math.max(1, Math.floor(Math.min(originalMaxEdge, MAX_OUTPUT_DIMENSION) * 0.75)),
            height: Math.max(1, Math.floor(Math.min(originalMaxEdge, MAX_OUTPUT_DIMENSION) * 0.75)),
            fit: "inside",
            withoutEnlargement: true,
          });
      for (let index = 0; index < qualities.length; index++) {
        const output = await pipeline.clone().webp({ quality: qualities[index], effort: 4 }).toBuffer();
        if (attempt === 0 && index === 0) fastEncodeBytes = output.length;
        if (output.length <= maxOutputBytes) {
          return {
            buffer: output,
            type: "webp",
            ext: OUTPUT_FORMATS.webp.ext,
            mime: OUTPUT_FORMATS.webp.mime,
            reencoded: true,
            diagnostic: {
              path: attempt === 0 && index === 0 ? "fast" : "fallback",
              fastEncodeBytes,
              fallbackEncodeBytes: output.length,
              resizeAttempt: attempt,
            },
          };
        }
      }
    }
    throw new Error("Image cannot be reduced below the plan's output size limit");
  }

  if (detectedType === "png") {
    const output = await normalized.png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
    return { buffer: output, type: "png", ext: OUTPUT_FORMATS.png.ext, mime: OUTPUT_FORMATS.png.mime, reencoded: true };
  }

  const webpOptions = detectedType === "webp"
    ? { quality: 100, lossless: true, effort: 4 }
    : { quality: 82, effort: 4 };
  const output = await normalized.webp(webpOptions).toBuffer();
  return { buffer: output, type: "webp", ext: OUTPUT_FORMATS.webp.ext, mime: OUTPUT_FORMATS.webp.mime, reencoded: true };
}

/**
 * Cloudflare Workerd-compatible image normalization.
 *
 * The previous implementation depended on Sharp's native Node binding and
 * failed when the actual Worker route executed. This implementation uses
 * single-threaded WebAssembly codecs with explicit module initialization:
 * JPEG/PNG/WebP decode, Lanczos resize, PNG lossless output and WebP output.
 *
 * GIF and BMP are deliberately rejected at the upload-security boundary.
 * Animated images are not silently flattened. This module is exercised by the
 * OpenNext Workerd smoke route; it must not acquire Node-native dependencies.
 */
export async function optimizeImageBuffer(
  buffer: Buffer,
  detectedType: ImageType,
  maxOutputBytes?: number,
): Promise<OptimizedImage> {
  if (!buffer || buffer.length < 12) {
    throw new Error("Image could not be decoded");
  }
  if (detectedType !== "jpeg" && detectedType !== "png" && detectedType !== "webp") {
    throw new Error("Unsupported image format");
  }

  if (
    maxOutputBytes !== undefined &&
    (!Number.isSafeInteger(maxOutputBytes) || maxOutputBytes < 1 || maxOutputBytes > 2 * 1024 * 1024)
  ) {
    throw new Error("Invalid image output byte limit");
  }

  // Vercel/Node does not receive the Cloudflare build-time WASM registry.
  // Its native Sharp path can resize up to 50MP before storing a bounded
  // 1920px output. Workerd keeps the stricter 12MP WASM safety ceiling.
  const wasmModules = getWasmModules();
  let webpInspection: WebpInspection | null = null;
  if (!wasmModules) {
    const dimensions = detectedType === "webp"
      ? (webpInspection = inspectWebp(buffer))
      : readImageDimensions(buffer, detectedType);
    if (!dimensions || (detectedType === "webp" && webpInspection?.animated)) {
      throw new Error("Image could not be decoded");
    }
    if (
      dimensions.width > MAX_NODE_DIMENSION ||
      dimensions.height > MAX_NODE_DIMENSION ||
      dimensions.width * dimensions.height > MAX_NODE_INPUT_PIXELS
    ) {
      throw new Error("Image dimensions exceed the supported limit");
    }
    return optimizeWithNodeCodec(buffer, detectedType, maxOutputBytes);
  }

  // Parse WebP containers before allocating decoded pixel buffers. The Workerd
  // path keeps a conservative limit to protect WASM memory and CPU.
  if (detectedType === "webp") {
    webpInspection = inspectWebp(buffer);
    if (!webpInspection) throw new Error("Image could not be decoded");
    if (webpInspection.animated) throw new Error("Animated images are not supported");
    if (
      webpInspection.width > MAX_DIMENSION ||
      webpInspection.height > MAX_DIMENSION ||
      webpInspection.width * webpInspection.height > MAX_INPUT_PIXELS
    ) {
      throw new Error("Image dimensions exceed the supported limit");
    }
  } else {
    // Reject oversized headers before decoding to avoid decompression-bomb allocations.
    assertHeaderDimensions(buffer, detectedType);
  }

  const input = toArrayBuffer(buffer);
  if (
    detectedType === "webp" &&
    webpInspection?.safeChunks &&
    !webpInspection.hasMetadata &&
    !webpInspection.animated &&
    webpInspection.width <= MAX_OUTPUT_DIMENSION &&
    webpInspection.height <= MAX_OUTPUT_DIMENSION &&
    (maxOutputBytes === undefined || buffer.length <= maxOutputBytes)
  ) {
    await initializeWebpDecoder();
    const verifiedImage = await decodeWebp(input);
    assertDimensions(verifiedImage);
    if (
      verifiedImage.width !== webpInspection.width ||
      verifiedImage.height !== webpInspection.height
    ) {
      throw new Error("Image dimensions could not be verified");
    }
    return {
      buffer,
      type: "webp",
      ext: OUTPUT_FORMATS.webp.ext,
      mime: OUTPUT_FORMATS.webp.mime,
      reencoded: false,
    };
  }

  let image: ImageData;
  if (detectedType === "jpeg") {
    await initializeJpegDecoder();
    image = await decodeJpeg(input, { preserveOrientation: true });
  } else if (detectedType === "png") {
    await initializePngDecoder();
    image = await decodePng(input);
  } else {
    await initializeWebpDecoder();
    image = await decodeWebp(input);
  }

  assertDimensions(image);
  const normalized = await resizeIfNeeded(image);
  assertDimensions(normalized);

  if (maxOutputBytes !== undefined) {
    await initializeWebpEncoder();

    // Apply the tier cap to the final server-generated object. WebP supports
    // alpha, so PNG transparency is retained while quality and dimensions are
    // reduced only as much as needed to satisfy the persisted entitlement.

    // Early-exit: a single fast encode (method: 1 = fastest compression)
    // handles the common case — a compliant JPEG that already fits the byte
    // cap — without entering the multi-encode loop. This avoids up to 11
    // unnecessary WASM encodes on Workerd Free where each encode can cost
    // 50-200 ms of CPU.
    const fastEncoded = await encodeWebp(normalized, { quality: 80, method: 1 });
    const fastOutput = Buffer.from(fastEncoded);
    if (fastOutput.length <= maxOutputBytes) {
      return {
        buffer: fastOutput,
        type: "webp",
        ext: OUTPUT_FORMATS.webp.ext,
        mime: OUTPUT_FORMATS.webp.mime,
        reencoded: true,
        diagnostic: { path: "fast", fastEncodeBytes: fastOutput.length },
      };
    }

    // Fallback: bounded encode matrix. Reduced from the former 4×3=12
    // encodes to 2×2=4 to stay within the Workerd Free CPU budget. The
    // decode step above already validated the image is decodable; this
    // loop only reduces byte size via quality and dimension reduction.
    let candidate = normalized;
    await initializeResizer();
    for (let resizeAttempt = 0; resizeAttempt < 2; resizeAttempt++) {
      for (const quality of [72, 56]) {
        const encoded = await encodeWebp(candidate, { quality, method: 4 });
        const output = Buffer.from(encoded);
        if (output.length <= maxOutputBytes) {
          return {
            buffer: output,
            type: "webp",
            ext: OUTPUT_FORMATS.webp.ext,
            mime: OUTPUT_FORMATS.webp.mime,
            reencoded: true,
            diagnostic: {
              path: "fallback",
              fastEncodeBytes: fastOutput.length,
              fallbackEncodeBytes: output.length,
              resizeAttempt,
            },
          };
        }
      }

      if (resizeAttempt < 1) {
        const width = Math.max(1, Math.floor(candidate.width * 0.75));
        const height = Math.max(1, Math.floor(candidate.height * 0.75));
        if (width === candidate.width && height === candidate.height) break;
        candidate = await resizeImage(candidate, {
          width,
          height,
          method: "lanczos3",
          fitMethod: "contain",
          premultiply: true,
          linearRGB: true,
        });
      }
    }
    throw new Error("Image cannot be reduced below the plan's output size limit");
  }

  if (detectedType === "png") {
    await initializePngEncoder();
    const output = await encodePng(normalized, { bitDepth: 8 });
    return {
      buffer: Buffer.from(output),
      type: "png",
      ext: OUTPUT_FORMATS.png.ext,
      mime: OUTPUT_FORMATS.png.mime,
      reencoded: true,
    };
  }

  // Preserve exact decoded pixels for existing WebP inputs. JPEG sources use
  // lossy WebP at a bounded quality; the output never retains EXIF metadata.
  await initializeWebpEncoder();
  const webpOptions = detectedType === "webp"
    ? { quality: 100, lossless: 1, exact: 1, method: 4 }
    : { quality: 82, method: 4 };
  const output = await encodeWebp(normalized, webpOptions);
  return {
    buffer: Buffer.from(output),
    type: "webp",
    ext: OUTPUT_FORMATS.webp.ext,
    mime: OUTPUT_FORMATS.webp.mime,
    reencoded: true,
  };
}
