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

  it("returns an empty byte array for a request without a body", async () => {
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
