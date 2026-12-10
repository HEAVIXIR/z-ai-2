import { describe, expect, it, vi } from "vitest";
import { readRequestBodyWithinLimit } from "@/lib/request-body-limit";

describe("bounded request body reader", () => {
  it("reads a body exactly at the configured byte limit", async () => {
    const request = new Request("https://example.test/upload", {
      method: "POST",
      body: new Uint8Array([1, 2, 3, 4]),
    });

    await expect(readRequestBodyWithinLimit(request, 4)).resolves.toEqual(
      new Uint8Array([1, 2, 3, 4]),
    );
  });

  it("rejects an oversized body and cancels the stream", async () => {
    let cancelled = false;
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([1, 2, 3]));
        controller.enqueue(new Uint8Array([4, 5, 6]));
      },
      cancel: vi.fn(() => {
        cancelled = true;
      }),
    });
    const request = new Request("https://example.test/upload", {
      method: "POST",
      body: stream,
      duplex: "half",
    } as RequestInit & { duplex: "half" });

    await expect(readRequestBodyWithinLimit(request, 5)).resolves.toBeNull();
    expect(cancelled).toBe(true);
  });


  it("preserves multipart form fields when the bounded bytes are parsed", async () => {
    const form = new FormData();
    form.append("assetId", "0123456789abcdef01234567");
    form.append("file", new File([new Uint8Array([1, 2, 3])], "sample.jpg", { type: "image/jpeg" }));
    const request = new Request("https://example.test/upload", { method: "POST", body: form });

    const bytes = await readRequestBodyWithinLimit(request, 1024);
    expect(bytes).not.toBeNull();
    const parsed = await new Response(Buffer.from(bytes!), { headers: request.headers }).formData();
    expect(parsed.get("assetId")).toBe("0123456789abcdef01234567");
    const file = parsed.get("file");
    expect(file).toBeInstanceOf(File);
    expect((file as File).size).toBe(3);
  });
\n  it("returns an empty byte array for a request without a body", async () => {
    const request = new Request("https://example.test/upload", { method: "POST" });
    await expect(readRequestBodyWithinLimit(request, 0)).resolves.toEqual(new Uint8Array(0));
  });

  it("rejects invalid limits before reading", async () => {
    const request = new Request("https://example.test/upload", {
      method: "POST",
      body: new Uint8Array([1]),
    });
    await expect(readRequestBodyWithinLimit(request, -1)).rejects.toThrow(RangeError);
  });
});
