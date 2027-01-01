import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { config, middleware } from "@/middleware";

const rootRequest = (method: "GET" | "HEAD") =>
  new NextRequest("https://heavix-main-preview.heavixir.workers.dev/", { method });

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Preview homepage HEAD fast path", () => {
  it("matches the root path", () => {
    expect(config.matcher).toContain("/");
  });

  it("returns a lightweight no-store 200 for Preview HEAD /", async () => {
    vi.stubEnv("HEAVIX_ENV", "preview");

    const response = middleware(rootRequest("HEAD"));

    expect(response?.status).toBe(200);
    expect(response?.headers.get("cache-control")).toBe("no-store");
    expect(response?.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(response?.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(await response?.text()).toBe("");
  });

  it("keeps Preview GET / on the normal Next.js route", () => {
    vi.stubEnv("HEAVIX_ENV", "preview");

    const response = middleware(rootRequest("GET"));

    expect(response?.headers.get("x-middleware-next")).toBe("1");
  });

  it("does not change Production HEAD / behavior", () => {
    vi.stubEnv("HEAVIX_ENV", "production");

    const response = middleware(rootRequest("HEAD"));

    expect(response?.headers.get("x-middleware-next")).toBe("1");
  });
});
