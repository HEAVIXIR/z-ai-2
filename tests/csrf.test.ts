import { afterEach, describe, expect, it, vi } from "vitest";
import { checkCsrf } from "../src/lib/csrf";

const envKeys = [
  "NEXTAUTH_URL",
  "NEXT_PUBLIC_SITE_URL",
  "NODE_ENV",
  "VERCEL_ENV",
  "HEAVIX_ENV",
  "VERCEL_URL",
  "VERCEL_BRANCH_URL",
  "VERCEL_PROJECT_PRODUCTION_URL",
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
      method: "POST",
      headers: { origin: "https://heavix-app.vercel.app" },
    });
    expect(checkCsrf(req)).toBe(true);
  });

  it("allows the official production domain when explicit URL variables are absent", async () => {
    process.env.NODE_ENV = "production";
    for (const key of [
      "NEXTAUTH_URL", "NEXT_PUBLIC_SITE_URL", "VERCEL_ENV", "HEAVIX_ENV",
      "VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL",
    ]) delete process.env[key];

    vi.resetModules();
    const { checkCsrf: productionCheckCsrf } = await import("../src/lib/csrf");
    const origin = "https://heavix.ir";
    const req = new Request(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { origin, referer: `${origin}/login` },
    });
    expect(productionCheckCsrf(req)).toBe(true);
  });

  it("does not allow the Production canonical domain as a Preview origin", async () => {
    process.env.NODE_ENV = "production";
    process.env.VERCEL_ENV = "preview";
    process.env.VERCEL_URL = "preview-heavix.vercel.app";
    for (const key of [
      "NEXTAUTH_URL", "NEXT_PUBLIC_SITE_URL", "HEAVIX_ENV",
      "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL",
    ]) delete process.env[key];

    vi.resetModules();
    const { checkCsrf: previewCheckCsrf } = await import("../src/lib/csrf");
    const origin = "https://heavix.ir";
    const req = new Request(`${origin}/api/auth/login`, {
      method: "POST",
      headers: { origin },
    });
    expect(previewCheckCsrf(req)).toBe(false);
  });

  it("rejects a cross-origin POST", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXTAUTH_URL = "https://heavix.example.com";
    process.env.VERCEL_URL = "heavix-app.vercel.app";
    const req = new Request("https://heavix-app.vercel.app/api/auth/register", {
      method: "POST",
      headers: { origin: "https://attacker.example" },
    });
    expect(checkCsrf(req)).toBe(false);
  });

  it("does not trust an attacker-controlled request URL as an allowed origin", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXTAUTH_URL = "https://heavix.example.com";
    process.env.VERCEL_URL = "heavix-app.vercel.app";
    const req = new Request("https://attacker.example/api/auth/register", {
      method: "POST",
      headers: { origin: "https://attacker.example" },
    });
    expect(checkCsrf(req)).toBe(false);
  });

  it("rejects mutation requests with no Origin or Referer", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXTAUTH_URL = "https://heavix.example.com";
    process.env.VERCEL_URL = "heavix-app.vercel.app";
    const req = new Request("https://heavix-app.vercel.app/api/auth/register", {
      method: "POST",
    });
    expect(checkCsrf(req)).toBe(false);
  });

  it("rejects requests when either supplied Origin or Referer is cross-origin", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXTAUTH_URL = "https://heavix.example.com";
    process.env.VERCEL_URL = "heavix-app.vercel.app";
    const req = new Request("https://heavix-app.vercel.app/api/auth/register", {
      method: "POST",
      headers: {
        origin: "https://heavix-app.vercel.app",
        referer: "https://attacker.example/form",
      },
    });
    expect(checkCsrf(req)).toBe(false);
  });

  it("allows safe methods without Origin or Referer", () => {
    process.env.NODE_ENV = "production";
    process.env.NEXTAUTH_URL = "https://heavix.example.com";
    const req = new Request("https://heavix-app.vercel.app/api/auth/register", {
      method: "GET",
    });
    expect(checkCsrf(req)).toBe(true);
  });
});
