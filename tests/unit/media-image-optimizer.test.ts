import { readFile } from "node:fs/promises";
import { beforeAll, describe, expect, it } from "vitest";
import sharp from "sharp";
import { optimizeImageBuffer } from "@/lib/media-image-optimizer";

beforeAll(async () => {
  const wasmPaths = [
    "../../node_modules/@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm",
    "../../node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm",
    "../../node_modules/@jsquash/webp/codec/dec/webp_dec.wasm",
    "../../node_modules/@jsquash/webp/codec/enc/webp_enc.wasm",
    "../../node_modules/@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm",
  ];
  const binaries = await Promise.all(
    wasmPaths.map((path) => readFile(new URL(path, import.meta.url))),
  );
  const modules = await Promise.all(
    binaries.map((binary) =>
      WebAssembly.compile(
        binary.buffer.slice(
          binary.byteOffset,
          binary.byteOffset + binary.byteLength,
        ) as ArrayBuffer,
      ),
    ),
  );
  globalThis.__HEAVIX_WASM_MODULES__ = {
    JPEG_DEC_WASM: modules[0],
    PNG_WASM: modules[1],
    WEBP_DEC_WASM: modules[2],
    WEBP_ENC_WASM: modules[3],
    RESIZE_WASM: modules[4],
  };
});

describe("optimizeImageBuffer", () => {
  it("uses the Node codec when the Cloudflare WASM registry is absent", async () => {
    const registry = globalThis.__HEAVIX_WASM_MODULES__;
    delete globalThis.__HEAVIX_WASM_MODULES__;
    try {
      const input = await sharp({
        create: {
          width: 40,
          height: 24,
          channels: 4,
          background: { r: 30, g: 120, b: 210, alpha: 0.6 },
        },
      }).png().toBuffer();

      const output = await optimizeImageBuffer(input, "png", 256 * 1024);
      const metadata = await sharp(output.buffer).metadata();

      expect(output.type).toBe("webp");
      expect(output.mime).toBe("image/webp");
      expect(output.reencoded).toBe(true);
      expect(metadata.format).toBe("webp");
      expect(metadata.hasAlpha).toBe(true);
      expect(output.buffer.length).toBeLessThanOrEqual(256 * 1024);
    } finally {
      globalThis.__HEAVIX_WASM_MODULES__ = registry;
    }
  });

  it("resizes a 48MP phone photo on the Vercel/Node codec path", async () => {
    const input = await sharp({
      create: {
        width: 8064,
        height: 6048,
        channels: 3,
        background: { r: 90, g: 130, b: 170 },
      },
    }).jpeg({ quality: 40 }).toBuffer();
    expect(input.length).toBeLessThan(4 * 1024 * 1024);

    const registry = globalThis.__HEAVIX_WASM_MODULES__;
    delete globalThis.__HEAVIX_WASM_MODULES__;
    try {
      const output = await optimizeImageBuffer(input, "jpeg", 2 * 1024 * 1024);
      const metadata = await sharp(output.buffer).metadata();

      expect(output.type).toBe("webp");
      expect(output.reencoded).toBe(true);
      expect(metadata.width).toBeLessThanOrEqual(1920);
      expect(metadata.height).toBeLessThanOrEqual(1920);
      expect(output.buffer.length).toBeLessThanOrEqual(2 * 1024 * 1024);
    } finally {
      globalThis.__HEAVIX_WASM_MODULES__ = registry;
    }
  });

  it("re-encodes JPEG with orientation applied and embedded metadata removed", async () => {
    const input = await sharp({
      create: {
        width: 32,
        height: 16,
        channels: 3,
        background: { r: 200, g: 80, b: 20 },
      },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();

    const output = await optimizeImageBuffer(input, "jpeg");
    const metadata = await sharp(output.buffer).metadata();

    expect(output.reencoded).toBe(true);
    expect(["jpeg", "webp"]).toContain(output.type);
    expect(metadata.orientation).toBeUndefined();
    expect(metadata.width).toBe(16);
    expect(metadata.height).toBe(32);
    expect(output.ext).toBe(output.type === "jpeg" ? "jpg" : "webp");
    expect(output.mime).toBe(output.type === "jpeg" ? "image/jpeg" : "image/webp");
  });

  it("keeps PNG lossless and strips metadata while selecting a safe output format", async () => {
    const input = await sharp({
      create: {
        width: 24,
        height: 24,
        channels: 4,
        background: { r: 20, g: 160, b: 220, alpha: 0.5 },
      },
    })
      .png()
      .withMetadata({ density: 144 })
      .toBuffer();

    const output = await optimizeImageBuffer(input, "png");
    const metadata = await sharp(output.buffer).metadata();

    expect(output.reencoded).toBe(true);
    expect(["png", "webp"]).toContain(output.type);
    expect(metadata.density).not.toBe(144);
    expect(output.mime).toBe(output.type === "png" ? "image/png" : "image/webp");
  });

  it("validates bounded metadata-free WebP with only the decoder and skips re-encoding", async () => {
    const input = await sharp({
      create: {
        width: 40,
        height: 24,
        channels: 3,
        background: { r: 12, g: 140, b: 210 },
      },
    }).webp().toBuffer();

    const registry = globalThis.__HEAVIX_WASM_MODULES__;
    globalThis.__HEAVIX_WASM_MODULES__ = {
      WEBP_DEC_WASM: registry!.WEBP_DEC_WASM,
    } as unknown as NonNullable<typeof registry>;
    try {
      const output = await optimizeImageBuffer(input, "webp", 256 * 1024);
      expect(output.buffer).toBe(input);
      expect(output.type).toBe("webp");
      expect(output.reencoded).toBe(false);
      expect(output.buffer.length).toBeLessThanOrEqual(256 * 1024);
    } finally {
      globalThis.__HEAVIX_WASM_MODULES__ = registry;
    }
  });

  it("does not add another lossy generation when normalizing WebP", async () => {
    const input = await sharp({
      create: {
        width: 18,
        height: 12,
        channels: 3,
        background: { r: 12, g: 140, b: 210 },
      },
    })
      .webp({ quality: 65 })
      .toBuffer();
    const before = await sharp(input).raw().toBuffer();

    const output = await optimizeImageBuffer(input, "webp");
    const after = await sharp(output.buffer).raw().toBuffer();

    expect(output.type).toBe("webp");
    expect(output.reencoded).toBe(false);
    expect(after.equals(before)).toBe(true);
  });

  it("rejects images over the configured dimension limit", async () => {
    const oversized = await sharp({
      create: {
        width: 6001,
        height: 1,
        channels: 3,
        background: { r: 1, g: 2, b: 3 },
      },
    })
      .png()
      .toBuffer();

    await expect(optimizeImageBuffer(oversized, "png")).rejects.toThrow(
      "Image dimensions exceed the supported limit",
    );
  });

  it("rejects malformed buffers even when called directly", async () => {
    await expect(
      optimizeImageBuffer(Buffer.from("not an image"), "jpeg"),
    ).rejects.toThrow();
  });
});
