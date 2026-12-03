import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

const read = (file: string) => readFileSync(path.join(process.cwd(), file), "utf8");

describe("Cloudflare Integration Preview login resilience", () => {
  it("keeps the Preview Worker compatible with Cloudflare Free CPU limits", () => {
    const config = read("wrangler.jsonc");
    // Cloudflare Free rejects explicit CPU limits in Preview (API error 100328).
    expect(config).toContain("Cloudflare Free does not allow explicitly configured CPU limits in preview");
    expect(config).not.toContain('"cpu_ms"');
    expect(config).toContain('"HEAVIX_PREVIEW_ORIGIN": "https://integration-preview-readiness-workerd-2026-11-15-heavix-preview.heavixir.workers.dev"');
  });

  it("distinguishes a Worker 503 from invalid credentials", () => {
    const login = read("src/app/login/LoginForm.tsx");
    expect(login).toContain("res.status === 503");
    expect(login).toContain("این خطا به معنی اشتباه بودن رمز عبور نیست");
    expect(login).toContain("ارتباط با سرور پیش‌نمایش قطع شد");
  });

  it("redacts query strings from both base and preview Worker telemetry", () => {
    const config = read("wrangler.jsonc");
    const [baseConfig, previewConfig] = config.split('"previews": {');
    expect(baseConfig).toContain('"observability": { "enabled": true, "redact_query_string": true }');
    expect(previewConfig).toContain('"redact_query_string": true');
    expect(config.match(/"redact_query_string": true/g) ?? []).toHaveLength(2);
  });
});
