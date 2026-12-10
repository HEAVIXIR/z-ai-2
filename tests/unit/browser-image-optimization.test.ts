import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FREE_MAX_IMAGE_UPLOAD_BYTES,
  MAX_IMAGE_UPLOAD_BYTES,
  prepareImageForUpload,
} from "@/lib/browser-image-optimization";

afterEach(() => {
  vi.unstubAllGlobals();
});

function pngFile(size: number, width: number, height: number, animated = false): File {
  const bytes = new Uint8Array(size);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  if (animated) bytes.set([0x61, 0x63, 0x54, 0x4c], 32); // APNG acTL chunk marker
  return new File([bytes], "large-image.png", { type: "image/png" });
}

function webpFile(size: number, width: number, height: number): File {
  const bytes = new Uint8Array(size);
  bytes.set([0x52, 0x49, 0x46, 0x46], 0);
  new DataView(bytes.buffer).setUint32(4, size - 8, true);
  bytes.set([0x57, 0x45, 0x42, 0x50], 8);
  bytes.set([0x56, 0x50, 0x38, 0x58], 12); // VP8X
  const encodedWidth = width - 1;
  const encodedHeight = height - 1;
  bytes[24] = encodedWidth & 0xff;
  bytes[25] = (encodedWidth >> 8) & 0xff;
  bytes[26] = (encodedWidth >> 16) & 0xff;
  bytes[27] = encodedHeight & 0xff;
  bytes[28] = (encodedHeight >> 8) & 0xff;
  bytes[29] = (encodedHeight >> 16) & 0xff;
  return new File([bytes], "small-image.webp", { type: "image/webp" });
}

describe("prepareImageForUpload", () => {
  it("normalizes small JPEG/PNG files to browser-generated metadata-free WebP before upload", async () => {
    const file = pngFile(1024, 32, 32);
    const bitmap = { width: 32, height: 32, close: vi.fn() } as unknown as ImageBitmap;
    const decode = vi.fn().mockResolvedValue(bitmap);
    vi.stubGlobal("createImageBitmap", decode);

    const context = { drawImage: vi.fn(), clearRect: vi.fn(), fillRect: vi.fn(), fillStyle: "" };
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
      toBlob: vi.fn((callback: BlobCallback) =>
        callback(new Blob([new Uint8Array(512)], { type: "image/webp" })),
      ),
    } as unknown as HTMLCanvasElement;
    vi.stubGlobal("document", { createElement: vi.fn(() => canvas) });

    const result = await prepareImageForUpload(file);

    expect(result.file).not.toBe(file);
    expect(result.file.type).toBe("image/webp");
    expect(result.compressed).toBe(true);
    expect(result.uploadBytes).toBe(512);
    expect(canvas.width).toBe(32);
    expect(canvas.height).toBe(32);
    expect(decode).toHaveBeenCalledTimes(1);
    expect(bitmap.close).toHaveBeenCalledTimes(1);
  });

  it("returns small WebP files below the cap without decoding or changing them", async () => {
    const file = webpFile(1024, 32, 32);
    const decode = vi.fn();
    vi.stubGlobal("createImageBitmap", decode);

    const result = await prepareImageForUpload(file);

    expect(result.file).toBe(file);
    expect(result.compressed).toBe(false);
    expect(result.uploadBytes).toBe(file.size);
    expect(decode).not.toHaveBeenCalled();
  });

  it("passes through a bounded JPEG/PNG when the browser has no image decoder", async () => {
    const file = pngFile(1024, 32, 32);
    vi.stubGlobal("createImageBitmap", undefined);
    vi.stubGlobal("Image", undefined);

    const result = await prepareImageForUpload(file);

    expect(result.file).toBe(file);
    expect(result.compressed).toBe(false);
    expect(result.uploadBytes).toBe(file.size);
  });

  it("downscales high-resolution photos even when their byte size is already below the plan cap", async () => {
    const file = pngFile(93_647, 4000, 3000);
    const bitmap = { width: 4000, height: 3000, close: vi.fn() } as unknown as ImageBitmap;
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue(bitmap));

    const context = { drawImage: vi.fn(), clearRect: vi.fn(), fillRect: vi.fn(), fillStyle: "" };
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
      toBlob: vi.fn((callback: BlobCallback) =>
        callback(new Blob([new Uint8Array(1024)], { type: "image/webp" })),
      ),
    } as unknown as HTMLCanvasElement;
    vi.stubGlobal("document", { createElement: vi.fn(() => canvas) });

    const result = await prepareImageForUpload(file);

    expect(result.compressed).toBe(true);
    expect(result.file.type).toBe("image/webp");
    expect(result.uploadBytes).toBeLessThanOrEqual(MAX_IMAGE_UPLOAD_BYTES);
    expect(canvas.width).toBe(1920);
    expect(canvas.height).toBe(1440);
    expect(bitmap.close).toHaveBeenCalledTimes(1);
  });

  it("compresses an oversized static PNG to bounded WebP before upload", async () => {
    const file = pngFile(MAX_IMAGE_UPLOAD_BYTES + 1, 4000, 3000);
    const bitmap = { width: 4000, height: 3000, close: vi.fn() } as unknown as ImageBitmap;
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue(bitmap));

    const context = { drawImage: vi.fn(), clearRect: vi.fn(), fillRect: vi.fn(), fillStyle: "" };
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
      toBlob: vi.fn((callback: BlobCallback) =>
        callback(new Blob([new Uint8Array(1024)], { type: "image/webp" })),
      ),
    } as unknown as HTMLCanvasElement;
    vi.stubGlobal("document", { createElement: vi.fn(() => canvas) });

    const result = await prepareImageForUpload(file);

    expect(result.compressed).toBe(true);
    expect(result.file.type).toBe("image/webp");
    expect(result.file.name).toBe("large-image.webp");
    expect(result.uploadBytes).toBeLessThanOrEqual(MAX_IMAGE_UPLOAD_BYTES);
    expect(canvas.width).toBe(1920);
    expect(canvas.height).toBe(1440);
    expect(context.drawImage).toHaveBeenCalledTimes(1);
    expect(bitmap.close).toHaveBeenCalledTimes(1);
  });

  it("falls back to JPEG when WebP encoding is unavailable", async () => {
    const file = pngFile(MAX_IMAGE_UPLOAD_BYTES + 1, 3000, 2000);
    const bitmap = { width: 3000, height: 2000, close: vi.fn() } as unknown as ImageBitmap;
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue(bitmap));

    const context = { drawImage: vi.fn(), clearRect: vi.fn(), fillRect: vi.fn(), fillStyle: "" };
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
      toBlob: vi.fn((callback: BlobCallback, type?: string) => {
        callback(type === "image/jpeg"
          ? new Blob([new Uint8Array(2048)], { type: "image/jpeg" })
          : new Blob([new Uint8Array(1)], { type: "image/png" }));
      }),
    } as unknown as HTMLCanvasElement;
    vi.stubGlobal("document", { createElement: vi.fn(() => canvas) });

    const result = await prepareImageForUpload(file);

    expect(result.compressed).toBe(true);
    expect(result.file.type).toBe("image/jpeg");
    expect(result.file.name).toBe("large-image.jpg");
    expect(result.uploadBytes).toBeLessThanOrEqual(MAX_IMAGE_UPLOAD_BYTES);
    expect(context.fillRect).toHaveBeenCalled();
    expect(bitmap.close).toHaveBeenCalledTimes(1);
  });

  it("compresses to the free-plan 500 KiB hard ceiling", async () => {
    const file = pngFile(FREE_MAX_IMAGE_UPLOAD_BYTES + 1, 3000, 2000);
    const bitmap = { width: 3000, height: 2000, close: vi.fn() } as unknown as ImageBitmap;
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue(bitmap));

    const context = { drawImage: vi.fn(), clearRect: vi.fn(), fillRect: vi.fn(), fillStyle: "" };
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
      toBlob: vi.fn((callback: BlobCallback, type?: string, quality?: number) => {
        const bytes = quality !== undefined && quality <= 0.8 ? 450 * 1024 : 700 * 1024;
        callback(type === "image/webp"
          ? new Blob([new Uint8Array(bytes)], { type: "image/webp" })
          : new Blob([new Uint8Array(800 * 1024)], { type: "image/jpeg" }));
      }),
    } as unknown as HTMLCanvasElement;
    vi.stubGlobal("document", { createElement: vi.fn(() => canvas) });

    const result = await prepareImageForUpload(file, FREE_MAX_IMAGE_UPLOAD_BYTES);

    expect(FREE_MAX_IMAGE_UPLOAD_BYTES).toBe(500 * 1024);
    expect(result.uploadBytes).toBeLessThanOrEqual(500 * 1024);
    expect(result.file.type).toBe("image/webp");
    expect(bitmap.close).toHaveBeenCalledTimes(1);
  });

  it("clamps caller-supplied paid byte limits to the 1 MiB commercial maximum", async () => {
    const file = pngFile(2 * 1024 * 1024, 3000, 2000);
    const bitmap = { width: 3000, height: 2000, close: vi.fn() } as unknown as ImageBitmap;
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue(bitmap));
    const context = { drawImage: vi.fn(), clearRect: vi.fn(), fillRect: vi.fn(), fillStyle: "" };
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
      toBlob: vi.fn((callback: BlobCallback) =>
        callback(new Blob([new Uint8Array(900 * 1024)], { type: "image/webp" })),
      ),
    } as unknown as HTMLCanvasElement;
    vi.stubGlobal("document", { createElement: vi.fn(() => canvas) });

    const result = await prepareImageForUpload(file, 2 * 1024 * 1024);
    expect(result.uploadBytes).toBeLessThanOrEqual(1 * 1024 * 1024);
    expect(result.uploadBytes).toBe(900 * 1024);
    expect(bitmap.close).toHaveBeenCalledTimes(1);
  });

  it("rejects oversized dimensions before browser decoding", async () => {
    const file = pngFile(MAX_IMAGE_UPLOAD_BYTES + 1, 12001, 1);
    const decode = vi.fn();
    vi.stubGlobal("createImageBitmap", decode);

    await expect(prepareImageForUpload(file)).rejects.toThrow("ابعاد تصویر بیش از حد مجاز است.");
    expect(decode).not.toHaveBeenCalled();
  });

  it("rejects source images above the bounded 48 MP ceiling before browser decoding", async () => {
    const file = pngFile(MAX_IMAGE_UPLOAD_BYTES + 1, 12000, 4001);
    const decode = vi.fn();
    vi.stubGlobal("createImageBitmap", decode);

    await expect(prepareImageForUpload(file)).rejects.toThrow("ابعاد تصویر بیش از حد مجاز است.");
    expect(decode).not.toHaveBeenCalled();
  });

  it("downscales 24 MP phone photos during ImageBitmap decode before canvas processing", async () => {
    const file = pngFile(93_647, 6000, 4000);
    const bitmap = { width: 1920, height: 1280, close: vi.fn() } as unknown as ImageBitmap;
    const decode = vi.fn().mockResolvedValue(bitmap);
    vi.stubGlobal("createImageBitmap", decode);

    const context = { drawImage: vi.fn(), clearRect: vi.fn(), fillRect: vi.fn(), fillStyle: "" };
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
      toBlob: vi.fn((callback: BlobCallback) =>
        callback(new Blob([new Uint8Array(1024)], { type: "image/webp" })),
      ),
    } as unknown as HTMLCanvasElement;
    vi.stubGlobal("document", { createElement: vi.fn(() => canvas) });

    const result = await prepareImageForUpload(file);

    expect(decode).toHaveBeenCalledWith(file, {
      resizeWidth: 1920,
      resizeHeight: 1280,
      resizeQuality: "high",
    });
    expect(result.compressed).toBe(true);
    expect(result.uploadBytes).toBeLessThanOrEqual(MAX_IMAGE_UPLOAD_BYTES);
    expect(canvas.width).toBe(1920);
    expect(canvas.height).toBe(1280);
    expect(bitmap.close).toHaveBeenCalledTimes(1);
  });

  it("does not full-resolution decode a high-resolution source without ImageBitmap resize support", async () => {
    const file = pngFile(93_647, 6000, 4000);
    vi.stubGlobal("createImageBitmap", undefined);
    vi.stubGlobal("Image", undefined);

    await expect(prepareImageForUpload(file)).rejects.toThrow("کوچک‌سازی امن تصویر بزرگ");
  });

  it("refuses oversized animated PNGs rather than flattening animation", async () => {
    const file = pngFile(MAX_IMAGE_UPLOAD_BYTES + 1, 800, 600, true);
    const decode = vi.fn();
    vi.stubGlobal("createImageBitmap", decode);

    await expect(prepareImageForUpload(file)).rejects.toThrow("برای حفظ پویانمایی");
    expect(decode).not.toHaveBeenCalled();
  });

  it("compresses source photos larger than 20 MiB before the server upload", async () => {
    const file = pngFile(21 * 1024 * 1024, 6000, 4000);
    const bitmap = { width: 1920, height: 1280, close: vi.fn() } as unknown as ImageBitmap;
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue(bitmap));
    const context = { drawImage: vi.fn(), clearRect: vi.fn(), fillRect: vi.fn(), fillStyle: "" };
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
      toBlob: vi.fn((callback: BlobCallback) =>
        callback(new Blob([new Uint8Array(400 * 1024)], { type: "image/webp" })),
      ),
    } as unknown as HTMLCanvasElement;
    vi.stubGlobal("document", { createElement: vi.fn(() => canvas) });

    const result = await prepareImageForUpload(file, FREE_MAX_IMAGE_UPLOAD_BYTES);
    expect(result.originalBytes).toBe(21 * 1024 * 1024);
    expect(result.uploadBytes).toBe(400 * 1024);
    expect(result.uploadBytes).toBeLessThanOrEqual(FREE_MAX_IMAGE_UPLOAD_BYTES);
    expect(bitmap.close).toHaveBeenCalledTimes(1);
  });

  it("keeps reducing dimensions and quality until a noisy photo fits the Free cap", async () => {
    const file = pngFile(3 * 1024 * 1024, 3000, 2000);
    const bitmap = { width: 3000, height: 2000, close: vi.fn() } as unknown as ImageBitmap;
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue(bitmap));
    const context = { drawImage: vi.fn(), clearRect: vi.fn(), fillRect: vi.fn(), fillStyle: "" };
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
      toBlob: vi.fn((callback: BlobCallback, type?: string) => {
        const bytes = canvas.width > 900 ? 700 * 1024 : 400 * 1024;
        callback(type === "image/webp"
          ? new Blob([new Uint8Array(bytes)], { type: "image/webp" })
          : new Blob([new Uint8Array(800 * 1024)], { type: "image/jpeg" }));
      }),
    } as unknown as HTMLCanvasElement;
    vi.stubGlobal("document", { createElement: vi.fn(() => canvas) });

    const result = await prepareImageForUpload(file, FREE_MAX_IMAGE_UPLOAD_BYTES);
    expect(result.uploadBytes).toBe(400 * 1024);
    expect(result.uploadBytes).toBeLessThanOrEqual(500 * 1024);
    expect(canvas.width).toBeLessThanOrEqual(900);
    expect(bitmap.close).toHaveBeenCalledTimes(1);
  });
});
