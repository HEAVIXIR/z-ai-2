import { afterEach, describe, expect, it, vi } from "vitest";
import { checkCsrf } from "../src/lib/csrf";

const envKeys = [
  "NEXTAUTH_URL", "NEXT_PUBLIC_SITE_URL", "NODE_ENV", "HEAVIX_ENV",
  "VERCEL_ENV", "HEAVIX_PREVIEW_URL", "HEAVIX_PREVIEW_ORIGIN",
  "VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL",
] as const;

const originalEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));

afterEach(() => {
  for (const key of envKeys) {
    const value = originalEnv[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe("checkCsrf", () => {
  it("allows same-origin POSTs on a configured Vercel alias when NEXTAUTH_URL is canonical", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXTAUTH_URL = "https://heavix.example.com";
    process.env.VERCEL_URL = "heavix-app.vercel.app";
    const req = new Request("https://heavix-app.vercel.app/api/auth/register", {
      method: "POST", headers: { origin: "https://heavix-app.vercel.app" },
    });
    expect(checkCsrf(req)).toBe(true);
  });

  it("allows the explicitly configured canonical Cloudflare Preview origin", () => {
    process.env.NODE_ENV = "production";
    process.env.HEAVIX_ENV = "preview";
    process.env.HEAVIX_PREVIEW_ORIGIN = "https://heavix-preview.heavixir.workers.dev";
    const origin = "https://heavix-preview.heavixir.workers.dev";
    const req = new Request(`${origin}/api/auth/login`, {
      method: "POST", headers: { origin, referer: `${origin}/login` },
    });
    expect(checkCsrf(req)).toBe(true);
  });

  it("allows the exact configured canonical Preview origin in both vars and previews.vars", () => {
    process.env.NODE_ENV = "production";
    process.env.HEAVIX_ENV = "preview";
    process.env.HEAVIX_PREVIEW_ORIGIN = "https://heavix-preview.heavixir.workers.dev";
    const origin = "https://heavix-preview.heavixir.workers.dev";
    const req = new Request(`${origin}/api/auth/login`, {
      method: "POST", headers: { origin, referer: `${origin}/login` },
    });
    expect(checkCsrf(req)).toBe(true);
  });

  it("allows same-origin POSTs on a unique Cloudflare branch Preview hostname", () => {
    process.env.NODE_ENV = "production";
    process.env.HEAVIX_ENV = "preview";
    process.env.HEAVIX_PREVIEW_ORIGIN = "https://heavix-preview.heavixir.workers.dev";
    const origin = "https://b5668384-heavix-preview.heavixir.workers.dev";
    const req = new Request(`${origin}/api/auth/login`, {
      method: "POST", headers: { origin, referer: `${origin}/login` },
    });
    expect(checkCsrf(req)).toBe(true);
  });

  it("rejects a cross-origin request to a branch Preview even when the attacker is also on workers.dev", () => {
    process.env.NODE_ENV = "production";
    process.env.HEAVIX_ENV = "preview";
    process.env.HEAVIX_PREVIEW_ORIGIN = "https://heavix-preview.heavixir.workers.dev";
    const req = new Request("https://b5668384-heavix-preview.heavixir.workers.dev/api/auth/login", {
      method: "POST", headers: {
        origin: "https://attacker.heavixir.workers.dev",
        referer: "https://attacker.heavixir.workers.dev/login",
      },
    });
    expect(checkCsrf(req)).toBe(false);
  });

  it("does not enable branch Preview origins in Production", () => {
    process.env.NODE_ENV = "production";
    process.env.HEAVIX_ENV = "production";
    delete process.env.VERCEL_ENV;
    process.env.NEXT_PUBLIC_SITE_URL = "https://heavix.ir";
    const origin = "https://b5668384-heavix-preview.heavixir.workers.dev";
    const req = new Request(`${origin}/api/auth/login`, {
      method: "POST", headers: { origin, referer: `${origin}/login` },
    });
    expect(checkCsrf(req)).toBe(false);
  });

  it("allows the official production domain when NEXT_PUBLIC_SITE_URL is omitted", async () => {
    process.env.NODE_ENV = "production";
    process.env.HEAVIX_ENV = "production";
    for (const key of ["NEXTAUTH_URL", "NEXT_PUBLIC_SITE_URL", "HEAVIX_PREVIEW_URL",
      "HEAVIX_PREVIEW_ORIGIN", "VERCEL_URL", "VERCEL_BRANCH_URL",
      "VERCEL_PROJECT_PRODUCTION_URL"]) delete process.env[key];
    vi.resetModules();
    const { checkCsrf: checkProductionCsrf } = await import("../src/lib/csrf");
    const origin = "https://heavix.ir";
    const req = new Request(`${origin}/api/auth/login`, {
      method: "POST", headers: { origin, referer: `${origin}/login` },
    });
    expect(checkProductionCsrf(req)).toBe(true);
  });

  it("does not trust a stale Preview origin in Production", async () => {
    process.env.NODE_ENV = "production";
    process.env.HEAVIX_ENV = "production";
    for (const key of ["NEXTAUTH_URL", "NEXT_PUBLIC_SITE_URL", "HEAVIX_PREVIEW_URL",
      "VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL"]) {
      delete process.env[key];
    }
    process.env.HEAVIX_PREVIEW_ORIGIN = "https://heavix-preview.heavixir.workers.dev";
    vi.resetModules();
    const { checkCsrf: checkProductionCsrf } = await import("../src/lib/csrf");
    const origin = "https://heavix-preview.heavixir.workers.dev";
    const req = new Request(`${origin}/api/auth/login`, {
      method: "POST", headers: { origin, referer: `${origin}/login` },
    });
    expect(checkProductionCsrf(req)).toBe(false);
  });

  it("rejects a cross-origin POST", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXTAUTH_URL = "https://heavix.example.com";
    process.env.VERCEL_URL = "heavix-app.vercel.app";
    const req = new Request("https://heavix-app.vercel.app/api/auth/register", {
      method: "POST", headers: { origin: "https://attacker.example" },
    });
    expect(checkCsrf(req)).toBe(false);
  });

  it("does not trust an attacker-controlled request URL as an allowed origin", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXTAUTH_URL = "https://heavix.example.com";
    process.env.VERCEL_URL = "heavix-app.vercel.app";
    const req = new Request("https://attacker.example/api/auth/register", {
      method: "POST", headers: { origin: "https://attacker.example" },
    });
    expect(checkCsrf(req)).toBe(false);
  });

  it("rejects mutation requests with no Origin or Referer", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXTAUTH_URL = "https://heavix.example.com";
    process.env.VERCEL_URL = "heavix-app.vercel.app";
    const req = new Request("https://heavix-app.vercel.app/api/auth/register", { method: "POST" });
    expect(checkCsrf(req)).toBe(false);
  });

  it("rejects requests when either supplied Origin or Referer is cross-origin", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXTAUTH_URL = "https://heavix.example.com";
    process.env.VERCEL_URL = "heavix-app.vercel.app";
    const req = new Request("https://heavix-app.vercel.app/api/auth/register", {
      method: "POST",
      headers: { origin: "https://heavix-app.vercel.app", referer: "https://attacker.example/form" },
    });
    expect(checkCsrf(req)).toBe(false);
  });

  it("does not treat unverified authentication headers as a CSRF bypass", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXTAUTH_URL = "https://heavix.example.com";
    for (const header of ["authorization", "x-cron-key", "x-webhook-signature", "x-api-key"]) {
      const req = new Request("https://heavix.example.com/api/mutation", {
        method: "POST", headers: { [header]: "arbitrary-value" },
      });
      expect(checkCsrf(req)).toBe(false);
    }
  });

  it("allows safe methods without Origin or Referer", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXTAUTH_URL = "https://heavix.example.com";
    const req = new Request("https://heavix-app.vercel.app/api/auth/register", { method: "GET" });
    expect(checkCsrf(req)).toBe(true);
  });
});
