import { optimizeImageBuffer } from "../../src/lib/media-image-optimizer";

// Match the production OpenNext bootstrap: pass compiled WebAssembly.Module
// objects to jSquash before the first image request.
import JPEG_DEC_WASM from "../../node_modules/@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm";
import PNG_WASM from "../../node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm";
import WEBP_DEC_WASM from "../../node_modules/@jsquash/webp/codec/dec/webp_dec.wasm";
import WEBP_ENC_WASM from "../../node_modules/@jsquash/webp/codec/enc/webp_enc.wasm";
import RESIZE_WASM from "../../node_modules/@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm";

(globalThis as typeof globalThis & { __HEAVIX_WASM_MODULES__?: unknown }).__HEAVIX_WASM_MODULES__ = Object.freeze({
  JPEG_DEC_WASM,
  PNG_WASM,
  WEBP_DEC_WASM,
  WEBP_ENC_WASM,
  RESIZE_WASM,
});

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return json({ ok: true, runtime: "workerd", imageData: typeof ImageData });
    }
    if (url.pathname !== "/optimize" || request.method !== "POST") {
      return json({ error: "not_found" }, 404);
    }
    const type = url.searchParams.get("type");
    if (type !== "jpeg" && type !== "png") return json({ error: "unsupported_type" }, 400);
    // Optional maxOutputBytes query param exercises the capped-output path
    // (the fast-encode early-exit + fallback loop). Without this param, the
    // non-capped path runs (single encode, no byte limit).
    const maxOutputBytesRaw = url.searchParams.get("maxOutputBytes");
    const maxOutputBytes = maxOutputBytesRaw !== null ? Number(maxOutputBytesRaw) : undefined;
    if (maxOutputBytes !== undefined && (!Number.isSafeInteger(maxOutputBytes) || maxOutputBytes < 1)) {
      return json({ error: "invalid_maxOutputBytes" }, 400);
    }
    try {
      const bytes = Buffer.from(await request.arrayBuffer());
      const result = await optimizeImageBuffer(bytes, type, maxOutputBytes);
      return json({
        ok: true,
        inputType: type,
        inputBytes: bytes.byteLength,
        maxOutputBytes: maxOutputBytes ?? null,
        outputType: result.type,
        outputMime: result.mime,
        outputBytes: result.buffer.byteLength,
        reencoded: result.reencoded,
        withinCap: maxOutputBytes !== undefined ? result.buffer.byteLength <= maxOutputBytes : null,
      });
    } catch (error) {
      return json({
        ok: false,
        errorName: error instanceof Error ? error.name : "UnknownError",
        errorMessage: error instanceof Error ? error.message.slice(0, 240) : "unknown",
        imageData: typeof ImageData,
        wasmRegistry: Boolean((globalThis as typeof globalThis & { __HEAVIX_WASM_MODULES__?: unknown }).__HEAVIX_WASM_MODULES__),
      }, 500);
    }
  },
};
