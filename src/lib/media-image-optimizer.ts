import decodeJpeg, { init as initJpegDecode } from "@jsquash/jpeg/decode";
import decodePng, { init as initPngDecode } from "@jsquash/png/decode";
import encodePng, { init as initPngEncode } from "@jsquash/png/encode";
import decodeWebp, { init as initWebpDecode } from "@jsquash/webp/decode";
import encodeWebp, { init as initWebpEncode } from "@jsquash/webp/encode";
import resizeImage, { initResize } from "@jsquash/resize";
import type { ImageType } from "@/lib/upload-security";

const MAX_INPUT_PIXELS = 12_000_000;
const MAX_DIMENSION = 6_000;
const MAX_OUTPUT_DIMENSION = 2_560;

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

let codecsReady: Promise<void> | null = null;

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

async function initializeCodecs(): Promise<void> {
  if (!codecsReady) {
    const wasmModules = (
      globalThis as typeof globalThis & {
        __HEAVIX_WASM_MODULES__?: HeavixWasmModules;
      }
    ).__HEAVIX_WASM_MODULES__;

    if (!wasmModules) {
      throw new Error("Cloudflare WASM codec modules are not initialized");
    }

    codecsReady = Promise.all([
      initJpegDecode(wasmModules.JPEG_DEC_WASM),
      initPngDecode(wasmModules.PNG_WASM),
      initPngEncode(wasmModules.PNG_WASM),
      initWebpDecode(wasmModules.WEBP_DEC_WASM),
      initWebpEncode(wasmModules.WEBP_ENC_WASM),
      initResize(wasmModules.RESIZE_WASM),
    ])
      .then(() => undefined)
      .catch((error) => {
        codecsReady = null;
        throw error;
      });
  }
  await codecsReady;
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

function readWebpDimensions(buffer: Buffer): { width: number; height: number } | null {
  if (buffer.length < 20 || buffer.toString("ascii", 0, 4) !== "RIFF" || buffer.toString("ascii", 8, 12) !== "WEBP") return null;
  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const chunkType = buffer.toString("ascii", offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const data = offset + 8;
    if (chunkSize > buffer.length - data) return null;
    if (chunkType === "VP8X" && chunkSize >= 10) {
      return {
        width: readUInt24LE(buffer, data + 4) + 1,
        height: readUInt24LE(buffer, data + 7) + 1,
      };
    }
    if (chunkType === "VP8 " && chunkSize >= 10 &&
        buffer[data + 3] === 0x9d && buffer[data + 4] === 0x01 && buffer[data + 5] === 0x2a) {
      return {
        width: buffer.readUInt16LE(data + 6) & 0x3fff,
        height: buffer.readUInt16LE(data + 8) & 0x3fff,
      };
    }
    if (chunkType === "VP8L" && chunkSize >= 5 && buffer[data] === 0x2f) {
      const bits = buffer[data + 1] | (buffer[data + 2] << 8) | (buffer[data + 3] << 16) | (buffer[data + 4] << 24);
      return {
        width: (bits & 0x3fff) + 1,
        height: ((bits >>> 14) & 0x3fff) + 1,
      };
    }
    offset = data + chunkSize + (chunkSize & 1);
  }
  return null;
}

function readImageDimensions(buffer: Buffer, type: ImageType): { width: number; height: number } | null {
  if (type === "png") {
    if (buffer.length < 24 || buffer.toString("ascii", 12, 16) !== "IHDR") return null;
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }
  if (type === "jpeg") return readJpegDimensions(buffer);
  return readWebpDimensions(buffer);
}

function assertHeaderDimensions(buffer: Buffer, type: ImageType): { width: number; height: number } {
  const dimensions = readImageDimensions(buffer, type);
  if (!dimensions) throw new Error("Image could not be decoded");
  const { width, height } = dimensions;
  if (!Number.isInteger(width) || !Number.isInteger(height) ||
      width <= 0 || height <= 0 ||
      width > MAX_DIMENSION || height > MAX_DIMENSION ||
      width * height > MAX_INPUT_PIXELS) {
    throw new Error("Image dimensions exceed the supported limit");
  }
  return dimensions;
}

const PNG_METADATA_CHUNKS = new Set(["eXIf", "tEXt", "zTXt", "iTXt", "tIME", "pHYs"]);

function readExifOrientation(buffer: Buffer, start: number, end: number): number | null {
  let tiff = start;
  if (buffer.toString("ascii", tiff, tiff + 6) === "Exif\u0000\u0000") tiff += 6;
  if (tiff + 8 > end) return null;

  const byteOrder = buffer.toString("ascii", tiff, tiff + 2);
  if (byteOrder !== "II" && byteOrder !== "MM") return null;
  const littleEndian = byteOrder === "II";
  const read16 = (offset: number) => littleEndian
    ? buffer.readUInt16LE(offset)
    : buffer.readUInt16BE(offset);
  const read32 = (offset: number) => littleEndian
    ? buffer.readUInt32LE(offset)
    : buffer.readUInt32BE(offset);

  if (read16(tiff + 2) !== 42) return null;
  const ifd = tiff + read32(tiff + 4);
  if (ifd + 2 > end) return null;
  const entries = read16(ifd);
  if (ifd + 2 + entries * 12 > end) return null;

  for (let index = 0; index < entries; index++) {
    const entry = ifd + 2 + index * 12;
    if (read16(entry) !== 0x0112) continue;
    if (read16(entry + 2) !== 3 || read32(entry + 4) !== 1) return null;
    return read16(entry + 8);
  }
  return 1;
}

function jpegOrientation(buffer: Buffer): number | null {
  let offset = 2;
  while (offset + 4 <= buffer.length) {
    if (buffer[offset] !== 0xff) return null;
    while (offset < buffer.length && buffer[offset] === 0xff) offset++;
    if (offset >= buffer.length) return null;
    const marker = buffer[offset++];
    if (marker === 0xda) return 1;
    if (marker === 0xd9) return 1;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 2 > buffer.length) return null;
    const segmentLength = buffer.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buffer.length) return null;
    const dataStart = offset + 2;
    const dataEnd = offset + segmentLength;
    if (marker === 0xe1 && buffer.toString("ascii", dataStart, dataStart + 6) === "Exif\u0000\u0000") {
      return readExifOrientation(buffer, dataStart, dataEnd);
    }
    offset += segmentLength;
  }
  return null;
}

function stripJpegMetadata(buffer: Buffer): Buffer | null {
  if (buffer.length < 4 || buffer[buffer.length - 2] !== 0xff || buffer[buffer.length - 1] !== 0xd9) {
    return null;
  }
  const orientation = jpegOrientation(buffer);
  if (orientation === null || orientation !== 1) return null;

  const parts: Buffer[] = [buffer.subarray(0, 2)];
  let offset = 2;
  let changed = false;
  let sawScan = false;

  while (offset + 2 <= buffer.length) {
    const markerStart = offset;
    if (buffer[offset] !== 0xff) return null;
    while (offset < buffer.length && buffer[offset] === 0xff) offset++;
    if (offset >= buffer.length) return null;
    const marker = buffer[offset++];

    if (marker === 0xda) {
      if (offset + 2 > buffer.length) return null;
      const segmentLength = buffer.readUInt16BE(offset);
      if (segmentLength < 2 || offset + segmentLength > buffer.length) return null;
      parts.push(buffer.subarray(markerStart));
      sawScan = true;
      break;
    }
    if (marker === 0xd9) {
      parts.push(buffer.subarray(markerStart, offset));
      return sawScan && changed ? Buffer.concat(parts) : sawScan ? buffer : null;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(buffer.subarray(markerStart, offset));
      continue;
    }

    if (offset + 2 > buffer.length) return null;
    const segmentLength = buffer.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buffer.length) return null;
    const segmentEnd = offset + segmentLength;
    if (marker === 0xe1 || marker === 0xed || marker === 0xfe) {
      changed = true;
    } else {
      parts.push(buffer.subarray(markerStart, segmentEnd));
    }
    offset = segmentEnd;
  }

  return sawScan ? (changed ? Buffer.concat(parts) : buffer) : null;
}

function stripPngMetadata(buffer: Buffer): Buffer | null {
  if (buffer.length < 33 || buffer.toString("hex", 0, 8) !== "89504e470d0a1a0a") return null;
  const parts: Buffer[] = [buffer.subarray(0, 8)];
  let offset = 8;
  let changed = false;
  let sawHeader = false;
  let sawData = false;
  let sawEnd = false;

  while (offset + 12 <= buffer.length) {
    const chunkLength = buffer.readUInt32BE(offset);
    const chunkType = buffer.toString("ascii", offset + 4, offset + 8);
    const chunkEnd = offset + 12 + chunkLength;
    if (chunkEnd > buffer.length) return null;

    if (chunkType === "IHDR") {
      if (sawHeader || chunkLength !== 13 || offset !== 8) return null;
      sawHeader = true;
    }
    if (chunkType === "IDAT") sawData = true;
    if (chunkType === "eXIf") {
      const orientation = readExifOrientation(buffer, offset + 8, offset + 8 + chunkLength);
      if (orientation === null || orientation !== 1) return null;
    }

    if (PNG_METADATA_CHUNKS.has(chunkType)) {
      changed = true;
    } else {
      parts.push(buffer.subarray(offset, chunkEnd));
    }
    offset = chunkEnd;

    if (chunkType === "IEND") {
      if (chunkLength !== 0 || offset !== buffer.length) return null;
      sawEnd = true;
      break;
    }
  }

  if (!sawHeader || !sawData || !sawEnd) return null;
  return changed ? Buffer.concat(parts) : buffer;
}

function stripWebpMetadata(buffer: Buffer): Buffer | null {
  if (
    buffer.length < 20 ||
    buffer.toString("ascii", 0, 4) !== "RIFF" ||
    buffer.toString("ascii", 8, 12) !== "WEBP" ||
    buffer.readUInt32LE(4) !== buffer.length - 8
  ) return null;

  const chunks: Buffer[] = [];
  let offset = 12;
  let changed = false;
  let removedExif = false;
  let removedXmp = false;

  while (offset + 8 <= buffer.length) {
    const chunkType = buffer.toString("ascii", offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const dataStart = offset + 8;
    const chunkEnd = dataStart + chunkSize + (chunkSize & 1);
    if (chunkEnd > buffer.length) return null;

    if (chunkType === "EXIF") {
      const orientation = readExifOrientation(buffer, dataStart, dataStart + chunkSize);
      if (orientation === null || orientation !== 1) return null;
      removedExif = true;
      changed = true;
    } else if (chunkType === "XMP ") {
      removedXmp = true;
      changed = true;
    } else {
      const chunk = Buffer.from(buffer.subarray(offset, chunkEnd));
      if (chunkType === "VP8X" && chunkSize < 10) return null;
      chunks.push(chunk);
    }
    offset = chunkEnd;
  }

  if (offset !== buffer.length) return null;
  if (!changed) return buffer;

  // VP8X is the first chunk by specification. Update its flags after the
  // complete scan so EXIF and XMP bits are cleared independently.
  for (const chunk of chunks) {
    if (chunk.toString("ascii", 0, 4) === "VP8X" && chunk.length >= 18) {
      if (removedExif) chunk[8] &= ~0x08;
      if (removedXmp) chunk[8] &= ~0x04;
      break;
    }
  }

  const output = Buffer.concat([buffer.subarray(0, 12), ...chunks]);
  output.writeUInt32LE(output.length - 8, 4);
  return output;
}

function stripMetadataWithoutReencoding(buffer: Buffer, type: ImageType): Buffer | null {
  if (type === "jpeg") return stripJpegMetadata(buffer);
  if (type === "png") return stripPngMetadata(buffer);
  return stripWebpMetadata(buffer);
}

async function resizeIfNeeded(image: ImageData): Promise<ImageData> {
  const longestEdge = Math.max(image.width, image.height);
  if (longestEdge <= MAX_OUTPUT_DIMENSION) return image;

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

  // Validate the configured cap before any expensive codec initialization.
  if (maxOutputBytes !== undefined && (
    !Number.isSafeInteger(maxOutputBytes) ||
    maxOutputBytes < 1 ||
    maxOutputBytes > 2 * 1024 * 1024
  )) {
    throw new Error("Invalid image output byte limit");
  }

  // Browser-prepared images already satisfy these bounds. Strip container
  // metadata without decoding/re-encoding so ordinary uploads stay below
  // the Free Worker CPU budget. Non-default EXIF orientation deliberately
  // falls through to the codec path so pixels are rotated before EXIF removal.
  const dimensions = assertHeaderDimensions(buffer, detectedType);
  const withinOutputDimensions =
    dimensions.width <= MAX_OUTPUT_DIMENSION &&
    dimensions.height <= MAX_OUTPUT_DIMENSION &&
    dimensions.width * dimensions.height <= 8_000_000;
  const withinOutputBytes = maxOutputBytes === undefined || buffer.length <= maxOutputBytes;
  if (withinOutputDimensions && withinOutputBytes) {
    const sanitized = stripMetadataWithoutReencoding(buffer, detectedType);
    if (sanitized) {
      return {
        buffer: sanitized,
        type: detectedType,
        ext: OUTPUT_FORMATS[detectedType].ext,
        mime: OUTPUT_FORMATS[detectedType].mime,
        reencoded: false,
      };
    }
  }

  await initializeCodecs();

  const input = toArrayBuffer(buffer);
  let image: ImageData;
  if (detectedType === "jpeg") {
    image = await decodeJpeg(input, { preserveOrientation: true });
  } else if (detectedType === "png") {
    image = await decodePng(input);
  } else {
    image = await decodeWebp(input);
  }

  assertDimensions(image);
  const normalized = await resizeIfNeeded(image);
  assertDimensions(normalized);

  if (maxOutputBytes !== undefined) {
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
