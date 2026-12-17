/**
 * HEAVIX — isolated Chromium acceptance test for SALE listing creation.
 *
 * This Chromium acceptance harness runs against a local Next.js server and
 * disposable PostgreSQL database. It drives visible Wizard Steps 1–8 through
 * real Chromium controls: SALE, canonical three-level CATALOG path, required
 * basic details, technical attributes, country/province/city, price, image
 * upload, review, and per-listing promotion selection. It then validates listing
 * persistence, B2 attachment, idempotency, quota accounting, moderation, and
 * public visibility through authenticated browser API requests.
 *
 * No production/Preview endpoint is used. No test-only auth bypass is added.
 *
 * Environment guards (assertIsolatedEnvironment) ensure this script refuses to
 * run outside an explicitly isolated test database (*_test suffix, loopback
 * only) with the dev B2 bucket.
 */
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";
import { deflateSync } from "node:zlib";
import { PrismaClient } from "@prisma/client";
import { deleteAsset, getAsset } from "../../src/lib/media-service";

/* ── Playwright type shims (avoids importing playwright at module level) ── */
type PageLike = {
  url(): string;
  waitForLoadState(state?: string, options?: { timeout?: number }): Promise<void>;
  goto(url: string, options?: { waitUntil?: string }): Promise<{ status(): number } | null>;
  reload(options?: { waitUntil?: string }): Promise<{ status(): number } | null>;
  waitForURL(url: string | RegExp | ((url: URL) => boolean), options?: { waitUntil?: string }): Promise<void>;
  click(selector: string): Promise<void>;
  waitForResponse(
    predicate: (response: { url(): string; request(): { method(): string } }) => boolean,
    options?: { timeout?: number },
  ): Promise<{ status(): number; url(): string }>;
  evaluate<Arg, Result>(fn: ((arg: Arg) => Result | Promise<Result>) | string, arg: Arg): Promise<Awaited<Result>>;
  locator(selector: string): { waitFor(options?: { state?: "attached" | "detached" | "visible" | "hidden"; timeout?: number }): Promise<void>; fill(value: string, options?: { timeout?: number }): Promise<void>; click(options?: { timeout?: number }): Promise<void>; scrollIntoViewIfNeeded(): Promise<void> };
  setInputFiles(selector: string, files: Array<{ name: string; mimeType: string; buffer: Buffer }>): Promise<void>;
};
type APIResponseLike = { status(): number; headers(): Promise<Record<string, string>>; json(): Promise<unknown> };
type ContextLike = {
  addCookies(cookies: Array<{ name: string; value: string; url: string; httpOnly: boolean; sameSite: "Lax" }>): Promise<void>;
  request: {
    get(url: string, options: { maxRedirects: number }): Promise<APIResponseLike>;
    post(url: string, options: { data: Record<string, unknown>; headers: Record<string, string> }): Promise<APIResponseLike>;
  };
  newPage(): Promise<PageLike>;
  close(): Promise<void>;
};
type BrowserLike = { newContext(): Promise<ContextLike>; close(): Promise<void> };
type ChromiumLike = { launch(options: { headless: boolean }): Promise<BrowserLike> };

/* ── Environment ── */
const databaseUrl = process.env.DATABASE_URL ?? "";
const baseUrl = process.env.HEAVIX_E2E_BASE_URL ?? "http://127.0.0.1:3000";
const adminMobile = process.env.ADMIN_USERNAME ?? "";
const playwrightRoot = process.env.PLAYWRIGHT_INSTALL_DIR ?? "";
const prisma = new PrismaClient();

function assertIsolatedEnvironment(): void {
  assert.equal(process.env.HEAVIX_ENV, "preview", "HEAVIX_ENV must explicitly identify the isolated preview/test runtime");
  assert.notEqual(process.env.NODE_ENV, "production", "production runtime is forbidden");
  assert.ok(adminMobile, "ADMIN_USERNAME is required");
  assert.ok(playwrightRoot, "PLAYWRIGHT_INSTALL_DIR is required");
  const parsed = new URL(databaseUrl);
  assert.ok(["localhost", "127.0.0.1", "::1"].includes(parsed.hostname.replace(/^\[|\]$/g, "")), "database must be loopback-only");
  assert.match(decodeURIComponent(parsed.pathname), /_test$/i, "database name must end in _test");
  assert.equal(new URL(baseUrl).origin, "http://127.0.0.1:3000", "browser test may only target the local disposable app");
  assert.equal(process.env.B2_BUCKET_NAME, "heavix-dev-assets");
  assert.equal(process.env.B2_MEDIA_PREFIX, "heavix-media/");
  assert.equal(process.env.B2_REGION, "us-east-005");
  assert.equal(process.env.B2_S3_ENDPOINT, "https://s3.us-east-005.backblazeb2.com");
}

/* ── PNG fixture generator (valid PNG, ~500 bytes, under FREE plan 500KB limit) ── */
function crc32(bytes: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBytes = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])));
  return Buffer.concat([length, typeBytes, data, checksum]);
}

function createPngFixture(): Buffer {
  const width = 64;
  const height = 64;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < width; x++) {
      const offset = row + 1 + x * 4;
      raw[offset] = 30 + (x % 180);
      raw[offset + 1] = 70 + (y % 150);
      raw[offset + 2] = 120;
      raw[offset + 3] = 255;
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

/* ── Session creation (canonical hashed Session row, no auth bypass) ── */
async function createSession(userId: string): Promise<string> {
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(rawToken, "utf8").digest("hex");
  await prisma.session.create({
    data: { userId, token: tokenHash, expiresAt: new Date(Date.now() + 30 * 60 * 1000) },
  });
  return rawToken;
}

async function browserContext(browser: BrowserLike, rawToken?: string): Promise<{ context: ContextLike; page: PageLike }> {
  const context = await browser.newContext();
  if (rawToken) {
    await context.addCookies([{ name: "heavix-user", value: rawToken, url: baseUrl, httpOnly: true, sameSite: "Lax" }]);
  }
  const page = await context.newPage();
  const response = await page.goto(`${baseUrl}/api/media/staging`, { waitUntil: "domcontentloaded" });
  assert.ok(response, "local Next.js app must respond");
  assert.equal(response.status(), rawToken ? 200 : 401, "browser context must resolve its canonical session state");
  return { context, page };
}

/* ── Browser-side fetch helper ── */
type FetchResult = { status: number; body: Record<string, unknown> | null; location: string | null };

async function browserFetch(page: PageLike, input: {
  path: string; method?: string; body?: Record<string, unknown>; fileBase64?: string; idempotencyKey?: string;
}): Promise<FetchResult> {
  const browserScript = `(async () => {
    const request = ${JSON.stringify(input)};
    const headers = new Headers();
    let body;
    if (request.fileBase64) {
      const binary = atob(request.fileBase64);
      const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
      const form = new FormData();
      form.append("file", new Blob([bytes], { type: "image/png" }), "sale-browser-e2e.png");
      form.append("entityType", "Listing");
      body = form;
    } else if (request.body) {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(request.body);
    }
    if (request.idempotencyKey) headers.set("Idempotency-Key", request.idempotencyKey);
    const response = await fetch(request.path, { method: request.method ?? "GET", headers, body, cache: "no-store", redirect: "follow" });
    let payload = null;
    if ((response.headers.get("content-type") ?? "").includes("application/json")) payload = await response.json();
    return { status: response.status, body: payload, location: response.headers.get("location") };
  })()`;
  return page.evaluate<null, FetchResult>(browserScript, null);
}

/* ── SALE wizard UI smoke: verify the browser can reach Step 1 and select SALE ── */
async function runSaleWizardUiSmoke(page: PageLike): Promise<{ ok: boolean; detail: string }> {
  const response = await page.goto(`${baseUrl}/listings/new`, { waitUntil: "domcontentloaded" });
  const result = await page.evaluate<null, { ok: boolean; detail: string }>(`(async () => {
    const pause = () => new Promise(resolve => window.setTimeout(resolve, 80));
    const diagnostics = () => ({
      url: window.location.href,
      title: document.title,
      readyState: document.readyState,
      picker: document.querySelector('[data-transaction-type-picker-hydrated]')?.getAttribute('data-transaction-type-picker-hydrated') ?? null,
      saleRadioCount: document.querySelectorAll('input[type="radio"][name="transactionType"][value="SALE"]').length,
      alertText: document.querySelector('[role="alert"]')?.textContent?.trim().slice(0, 300) ?? null,
      bodyText: document.body?.innerText?.trim().slice(0, 700) ?? null,
    });
    const waitFor = async (predicate, label) => {
      for (let attempt = 0; attempt < 150; attempt++) { if (predicate()) return; await pause(); }
      throw new Error("Timed out waiting for " + label);
    };
    try {
      await waitFor(() => !!document.querySelector('[data-transaction-type-picker-hydrated="true"]'), "hydrated transaction type picker");
      const typeResponse = await fetch("/api/transaction-types", { cache: "no-store" });
      if (!typeResponse.ok) throw new Error("transaction types API failed: " + typeResponse.status);
      const typePayload = await typeResponse.json();
      if (!(typePayload.types || []).some(item => item.key === "SALE")) throw new Error("SALE transaction type is not configured");
      await waitFor(() => { const radio = document.querySelector('input[type="radio"][name="transactionType"][value="SALE"]'); return !!radio && !radio.disabled; }, "SALE transaction radio card");
      const saleRadio = document.querySelector('input[type="radio"][name="transactionType"][value="SALE"]');
      if (!saleRadio) throw new Error("SALE transaction radio input disappeared");
      saleRadio.click();
      await waitFor(() => saleRadio.checked, "selected SALE transaction radio");
      return { ok: true, detail: "SALE transaction type selected in wizard Step 1" };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { ok: false, detail: message + "; diagnostics=" + JSON.stringify(diagnostics()) };
    }
  })()`, null);
  if (!response) return { ok: false, detail: "listing wizard navigation returned no response" };
  if (response.status() >= 400) return { ok: false, detail: `listing wizard returned HTTP ${response.status()}; ${result.detail}` };
  return result;
}

/* ── Real browser coverage for category, basic-info, and technical steps ── */
async function runSaleWizardCategoryAndDetailsUi(
  page: PageLike,
  input: { rootName: string; childName: string; leafName: string; title: string },
): Promise<{ ok: boolean; detail: string }> {
  const nextButtonSelector = 'button:has-text("مرحله بعد"):not(:disabled)';
  const waitForStep = async (label: string, predicate: string) => page.evaluate<null, { ok: boolean; detail: string }>(`(async () => {
    const pause = () => new Promise(resolve => window.setTimeout(resolve, 100));
    for (let attempt = 0; attempt < 180; attempt++) {
      if (${predicate}) return { ok: true, detail: ${JSON.stringify(label)} };
      await pause();
    }
    return { ok: false, detail: "Timed out waiting for ${label}; url=" + location.href + "; body=" + (document.body?.innerText ?? "").slice(0, 900) };
  })()`, null);

  try {
    // Wizard navigation is React state (setStep), not a URL route change.
    // Wait for the next step's actual DOM before evaluating it.
    const step1 = await waitForStep("enabled Step 1 next button", '!!Array.from(document.querySelectorAll("button")).find(button => button.textContent?.includes("مرحله بعد") && !button.disabled)');
    if (!step1.ok) return step1;
    await page.click(nextButtonSelector);
    const step2 = await waitForStep("hydrated Step 2 category picker", 'document.querySelector("[data-testid=category-picker]")?.getAttribute("data-hydrated") === "true"');
    if (!step2.ok) return step2;

    // Category selection is local React state. The href is only the native
    // no-JS fallback, so a hydrated click must not be synchronized with URL changes.
    // no-JS fallback; in the hydrated app the click is prevented and onChange
    // updates the wizard. Use Playwright clicks and assert aria-pressed instead
    // of waiting for a URL change that should not happen.
    const categorySelector = (name: string) =>
      '[data-testid="category-picker"] [data-category-name="' + name.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"]';
    const chooseCategory = async (name: string, label: string) => {
      const selector = categorySelector(name);
      const available = await waitForStep(label, '!!document.querySelector(' + JSON.stringify(selector) + ')');
      if (!available.ok) throw new Error(available.detail);
      await page.click(selector);
      const selected = await waitForStep(
        "selected " + label,
        'document.querySelector(' + JSON.stringify(selector) + ')?.getAttribute("aria-pressed") === "true"',
      );
      if (!selected.ok) throw new Error(selected.detail);
    };

    await chooseCategory(input.rootName, "fixture root category");
    await chooseCategory(input.childName, "fixture child category");
    await chooseCategory(input.leafName, "fixture leaf category");

    const categoryReady = await waitForStep(
      "terminal category selection and enabled next button",
      '!!Array.from(document.querySelectorAll("button")).find(button => button.textContent?.includes("مرحله بعد") && !button.disabled)',
    );
    if (!categoryReady.ok) return categoryReady;
    await page.click(nextButtonSelector);

    const detailsResult = await page.evaluate<null, { ok: boolean; detail: string }>(`(async () => {
      const fixture = ${JSON.stringify(input)};
      const pause = () => new Promise(resolve => window.setTimeout(resolve, 100));
      const waitFor = async (predicate, label) => {
        for (let attempt = 0; attempt < 180; attempt++) {
          if (predicate()) return;
          await pause();
        }
        throw new Error("Timed out waiting for " + label);
      };
      try {
        await waitFor(() => !!Array.from(document.querySelectorAll("input")).find(input => input.placeholder?.startsWith("مثلاً: بیل مکانیکی")), "Step 3 title field");
        const title = Array.from(document.querySelectorAll("input")).find(input => input.placeholder?.startsWith("مثلاً: بیل مکانیکی"));
        const shortDescription = Array.from(document.querySelectorAll("input")).find(input => input.placeholder === "یک جمله خلاصه وضعیت دستگاه");
        if (!(title instanceof HTMLInputElement) || !(shortDescription instanceof HTMLInputElement)) throw new Error("Step 3 required text fields were not rendered");
        const setValue = (element, value) => {
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
          setter?.call(element, value);
          element.dispatchEvent(new Event("input", { bubbles: true }));
          element.dispatchEvent(new Event("change", { bubbles: true }));
        };
        setValue(title, fixture.title);
        setValue(shortDescription, "تست واقعی مرورگر برای ثبت آگهی فروش");
        await waitFor(() => Array.from(document.querySelectorAll("button")).some(button => button.textContent?.includes("مرحله بعد") && !button.disabled), "valid Step 3 form");
        return { ok: true, detail: "required Step 3 details entered" };
      } catch (error) {
        return { ok: false, detail: (error instanceof Error ? error.message : String(error)) + "; url=" + location.href + "; body=" + (document.body?.innerText ?? "").slice(0, 900) };
      }
    })()`, null);
    if (!detailsResult.ok) return detailsResult;

    // Prove that a hard refresh does not discard the in-progress draft. The
    // wizard is client-rendered state, so this explicitly checks the browser's
    // tab-scoped recovery record and then verifies the title is restored.
    const draftPersisted = await waitForStep(
      "Step 3 draft saved before hard refresh",
      '(() => { try { const raw = sessionStorage.getItem("heavix:listings:new:draft:v1"); if (!raw) return false; const draft = JSON.parse(raw); return Array.isArray(draft.categoryPath) && draft.categoryPath.length >= 3 && JSON.stringify(draft).includes(' + JSON.stringify(input.title) + '); } catch { return false; } })()',
    );
    if (!draftPersisted.ok) return draftPersisted;
    await page.reload({ waitUntil: "domcontentloaded" });
    const restoredDraft = await waitForStep(
      "Step 3 title and draft restored after hard refresh",
      '!!Array.from(document.querySelectorAll("input")).find(input => input.placeholder?.startsWith("مثلاً: بیل مکانیکی") && input.value === ' + JSON.stringify(input.title) + ')',
    );
    if (!restoredDraft.ok) return restoredDraft;

    await page.click(nextButtonSelector);

    const step4 = await waitForStep("Step 4 technical attributes", 'document.body.innerText.includes("مشخصات تخصصی موضوع آگهی")');
    if (!step4.ok) return step4;
    const ready = await waitForStep(
      "loaded run-scoped technical attribute and stable enabled Step 4 next button",
      '!!document.querySelector(\'input[id^="attr-heavix_browser_e2e_sale_note_"]\') && !document.body.innerText.includes("در حال بارگذاری ویژگی‌های دسته") && !!Array.from(document.querySelectorAll("form button")).find(button => button.textContent?.includes("مرحله بعد") && !button.disabled)',
    );
    if (!ready.ok) return ready;
    return { ok: true, detail: "Chromium completed visible wizard Steps 1–4: SALE, three-level CATALOG selection, required basic details, and loaded technical attributes" };
  } catch (error) {
    return { ok: false, detail: (error instanceof Error ? error.message : String(error)) + "; url=" + (await page.evaluate<null, string>("location.href", null).catch(() => "unavailable")) };
  }
}

/* ── Real browser coverage for location, media, review, and per-listing promotion ── */
async function runSaleWizardFinalStepsUi(
  page: PageLike,
  input: { countryName: string; provinceName: string; cityName: string; title: string; imageBytes: Buffer },
): Promise<{ ok: boolean; detail: string; imageUrl?: string }> {
  const nextButtonSelector = 'button:has-text("مرحله بعد"):not(:disabled)';
  const clickEnabledNext = async (label: string) => page.evaluate<null, { ok: boolean; detail: string }>(`(async () => {
    const stepLabel = ${JSON.stringify(label)};
    const pause = () => new Promise(resolve => window.setTimeout(resolve, 100));
    const findNext = () => Array.from(document.querySelectorAll("button")).find(button =>
      button.textContent?.includes("مرحله بعد") && !button.disabled && button.getClientRects().length > 0
    );
    for (let attempt = 0; attempt < 120; attempt++) {
      const button = findNext();
      if (button) {
        button.click();
        return { ok: true, detail: stepLabel + ": clicked visible enabled Next button" };
      }
      await pause();
    }
    const buttons = Array.from(document.querySelectorAll("button"))
      .filter(button => button.textContent?.includes("مرحله بعد"))
      .map(button => ({ text: button.textContent?.trim(), disabled: button.disabled, visible: button.getClientRects().length > 0, form: Boolean(button.closest("form")) }));
    const invalid = Array.from(document.querySelectorAll("input,select,textarea"))
      .filter(element => element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement)
      .filter(element => !element.disabled && !element.checkValidity())
      .map(element => ({ tag: element.tagName, id: element.id, name: element.getAttribute("name"), value: ("value" in element ? String(element.value) : ""), required: element.hasAttribute("required"), message: ("validationMessage" in element ? String(element.validationMessage) : "") }));
    return { ok: false, detail: stepLabel + ": Next stayed disabled; url=" + location.href + "; buttons=" + JSON.stringify(buttons) + "; invalid=" + JSON.stringify(invalid) + "; body=" + (document.body?.innerText ?? "").slice(-1400) };
  })()`, null);

  const waitForText = async (label: string) => {
    const script = "(async () => { const target = " + JSON.stringify(label) + "; const pause = () => new Promise(resolve => window.setTimeout(resolve, 100)); for (let attempt = 0; attempt < 180; attempt++) { if (document.body?.innerText.includes(target)) return { ok: true, detail: target }; await pause(); } return { ok: false, detail: 'Timed out waiting for ' + target + '; body=' + (document.body?.innerText ?? '').slice(0, 1000) }; })()";
    return page.evaluate<null, { ok: boolean; detail: string }>(script, null);
  };

  const waitForSelectOption = async (index: number, optionText: string) => {
    const script = "(async () => { const index = " + JSON.stringify(index) + "; const optionText = " + JSON.stringify(optionText) + "; const pause = () => new Promise(resolve => window.setTimeout(resolve, 100)); for (let attempt = 0; attempt < 180; attempt++) { const select = document.querySelectorAll('select')[index]; if (select && !select.disabled && Array.from(select.options).some(option => option.textContent?.trim() === optionText)) return true; await pause(); } return false; })()";
    return page.evaluate<null, boolean>(script, null);
  };

  const selectOptionByText = async (index: number, optionText: string) => {
    const script = "(() => { const index = " + JSON.stringify(index) + "; const optionText = " + JSON.stringify(optionText) + "; const select = document.querySelectorAll('select')[index]; const option = select && Array.from(select.options).find(item => item.textContent?.trim() === optionText); if (!select || !option || select.disabled) return false; if (select.value !== option.value) { const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set; setter?.call(select, option.value); select.dispatchEvent(new Event('change', { bubbles: true })); } return true; })()";
    return page.evaluate<null, boolean>(script, null);
  };

  try {
    // The previous helper leaves the wizard on Step 4 with its Next control enabled.
    const enterStep5location = await clickEnabledNext("enter Step 5 location");
    if (!enterStep5location.ok) return enterStep5location;
    const step5 = await waitForText("موقعیت کالا، خدمت یا پروژه");
    if (!step5.ok) return step5;

    if (!(await waitForSelectOption(0, input.countryName))) return { ok: false, detail: "country option did not load in Step 5" };
    if (!(await selectOptionByText(0, input.countryName))) return { ok: false, detail: "could not select country in Step 5" };
    if (!(await waitForSelectOption(1, input.provinceName))) return { ok: false, detail: "province option did not load after country selection" };
    if (!(await selectOptionByText(1, input.provinceName))) return { ok: false, detail: "could not select province in Step 5" };
    if (!(await waitForSelectOption(2, input.cityName))) return { ok: false, detail: "city option did not load after province selection" };
    if (!(await selectOptionByText(2, input.cityName))) return { ok: false, detail: "could not select city in Step 5" };

    const locationScript = "(async () => { const pause = () => new Promise(resolve => window.setTimeout(resolve, 100)); for (let attempt = 0; attempt < 100; attempt++) { const selects = Array.from(document.querySelectorAll('select')); const next = Array.from(document.querySelectorAll('button')).find(button => button.textContent?.includes('مرحله بعد')); if (selects.length >= 3 && selects[0].value && selects[1].value && selects[2].value && next && !next.disabled) return { ok: true, detail: 'country/province/city selected; Next enabled' }; await pause(); } return { ok: false, detail: 'country/province/city selection did not enable Next' }; })()";
    const locationState = await page.evaluate<null, { ok: boolean; detail: string }>(locationScript, null);
    if (!locationState.ok) return { ok: false, detail: "Step 5 location selection failed: " + locationState.detail };
    const advancefromStep5 = await clickEnabledNext("advance from Step 5");
    if (!advancefromStep5.ok) return advancefromStep5;

    const step6 = await waitForText("جزئیات آگهی");
    if (!step6.ok) return step6;
    const priceScript = "(() => { const price = Array.from(document.querySelectorAll('input')).find(item => item.placeholder === 'مثلاً: 8500000000'); if (!price) return false; const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set; setter?.call(price, '8500000000'); price.dispatchEvent(new Event('input', { bubbles: true })); price.dispatchEvent(new Event('change', { bubbles: true })); return true; })()";
    const priceReady = await page.evaluate<null, boolean>(priceScript, null);
    if (!priceReady) return { ok: false, detail: "SALE price input was not found in Step 6" };

    const uploaderReadyScript = "(async () => { const pause = () => new Promise(resolve => window.setTimeout(resolve, 100)); for (let attempt = 0; attempt < 180; attempt++) { const fileInput = document.querySelector('input[type=file]'); if (fileInput && !fileInput.disabled) return { ok: true, detail: 'image uploader policy is ready' }; const errorNode = Array.from(document.querySelectorAll('[role]')).find(item => item.getAttribute('role') === 'alert'); const error = errorNode?.textContent?.trim(); if (error) return { ok: false, detail: 'image uploader policy error: ' + error.slice(0, 500) + '; url=' + location.href }; await pause(); } const fileInput = document.querySelector('input[type=file]'); const button = Array.from(document.querySelectorAll('button')).find(item => item.textContent?.includes('تصاویر')); return { ok: false, detail: 'image uploader did not become ready; fileInput=' + Boolean(fileInput) + '; disabled=' + String(fileInput?.disabled) + '; button=' + (button?.textContent?.trim() ?? 'none') + '; url=' + location.href + '; body=' + (document.body?.innerText ?? '').slice(0, 900) }; })()";
    const uploaderReady = await page.evaluate<null, { ok: boolean; detail: string }>(uploaderReadyScript, null);
    if (!uploaderReady.ok) return { ok: false, detail: uploaderReady.detail };

    await page.setInputFiles('input[type="file"]', [{
      name: "sale-wizard-visible-ui.png",
      mimeType: "image/png",
      buffer: input.imageBytes,
    }]);
    const imageScript = "(async () => { const pause = () => new Promise(resolve => window.setTimeout(resolve, 100)); for (let attempt = 0; attempt < 240; attempt++) { const image = Array.from(document.querySelectorAll('img')).find(item => item.alt === 'تصویر 1'); if (image) return { ok: true, imageUrl: new URL(image.src).pathname, detail: 'first uploaded image rendered in the real wizard' }; const errorNode = Array.from(document.querySelectorAll('[role]')).find(item => item.getAttribute('role') === 'alert'); const error = errorNode?.textContent?.trim(); if (error) return { ok: false, detail: 'image uploader error: ' + error.slice(0, 400) }; await pause(); } return { ok: false, detail: 'timed out waiting for image preview; body=' + (document.body?.innerText ?? '').slice(0, 900) }; })()";
    const imageReady = await page.evaluate<null, { ok: boolean; imageUrl?: string; detail: string }>(imageScript, null);
    if (!imageReady.ok || !imageReady.imageUrl) return { ok: false, detail: imageReady.detail };

    const step6ReadyScript = "(async () => { const pause = () => new Promise(resolve => window.setTimeout(resolve, 100)); for (let attempt = 0; attempt < 100; attempt++) { const next = Array.from(document.querySelectorAll('button')).find(button => button.textContent?.includes('مرحله بعد')); if (next && !next.disabled) return true; await pause(); } return false; })()";
    const step6Ready = await page.evaluate<null, boolean>(step6ReadyScript, null);
    if (!step6Ready) return { ok: false, detail: "Step 6 did not enable Next after price and image upload" };
    const advancefromStep6 = await clickEnabledNext("advance from Step 6");
    if (!advancefromStep6.ok) return advancefromStep6;

    const step7 = await waitForText("بازبینی و تأیید");
    if (!step7.ok) return step7;
    const reviewScript = "(() => { const body = document.body?.innerText ?? ''; const title = " + JSON.stringify(input.title) + "; const valid = body.includes(title) && body.includes('تصاویر') && body.includes('1 تصویر'); return { ok: valid, detail: valid ? 'review shows the run-specific title and one uploaded image' : 'review content mismatch; body=' + body.slice(-1200) }; })()";
    const review = await page.evaluate<null, { ok: boolean; detail: string }>(reviewScript, null);
    if (!review.ok) return review;
    // Use a real Chromium click so React's controlled checkbox state updates.
    // Setting DOM.checked and dispatching synthetic events bypasses React's
    // value tracker and leaves termsAccepted=false, keeping Next disabled.
    const consentBefore = await page.evaluate<null, {
      campaignExists: boolean;
      campaignChecked: boolean;
      termsExists: boolean;
      termsChecked: boolean;
      nextDisabled: boolean;
    }>(`(() => {
      const campaign = document.querySelector("#sell-in-7-days-opt-in");
      const terms = document.querySelector("#listing-terms-accepted");
      const next = Array.from(document.querySelectorAll("button")).find(button => button.textContent?.includes("مرحله بعد"));
      return {
        campaignExists: !!campaign,
        campaignChecked: campaign instanceof HTMLInputElement ? campaign.checked : false,
        termsExists: terms instanceof HTMLInputElement,
        termsChecked: terms instanceof HTMLInputElement ? terms.checked : false,
        nextDisabled: next?.disabled ?? true,
      };
    })()`, null);
    if (!consentBefore.campaignExists || consentBefore.campaignChecked) {
      return { ok: false, detail: "Step 7 must show an optional campaign checkbox that is unchecked by default" };
    }
    if (!consentBefore.termsExists || consentBefore.termsChecked || !consentBefore.nextDisabled) {
      return { ok: false, detail: "Step 7 must require legal consent before enabling the next step" };
    }
    // Use a real Chromium click so React's controlled checkbox state updates.
    await page.click("#listing-terms-accepted");
    const consentAfter = await page.evaluate<null, {
      campaignChecked: boolean;
      termsChecked: boolean;
      nextDisabled: boolean;
    }>(`(() => {
      const campaign = document.querySelector("#sell-in-7-days-opt-in");
      const terms = document.querySelector("#listing-terms-accepted");
      const next = Array.from(document.querySelectorAll("button")).find(button => button.textContent?.includes("مرحله بعد"));
      return {
        campaignChecked: campaign instanceof HTMLInputElement ? campaign.checked : false,
        termsChecked: terms instanceof HTMLInputElement ? terms.checked : false,
        nextDisabled: next?.disabled ?? true,
      };
    })()`, null);
    if (!consentAfter.termsChecked || consentAfter.campaignChecked || consentAfter.nextDisabled) {
      return { ok: false, detail: "Accepting legal terms must enable Step 7 continuation without opting into the campaign" };
    }
    const advancefromStep7review = await clickEnabledNext("advance from Step 7 review");
    if (!advancefromStep7review.ok) return advancefromStep7review;

    const step8 = await waitForText("نوع نمایش آگهی");
    if (!step8.ok) return step8;
    const planScript = "(async () => { const pause = () => new Promise(resolve => window.setTimeout(resolve, 100)); for (let attempt = 0; attempt < 180; attempt++) { const body = document.body?.innerText ?? ''; const buttons = Array.from(document.querySelectorAll('button')); const ready = body.includes('آگهی پایه') && body.includes('ویژه‌سازی همین آگهی') && body.includes('۱۰۰٬۰۰۰') && body.includes('طرح فعلی حساب') && !body.includes('طرح‌های اشتراک هویکس') && !body.includes('اشتراک پریمیوم') && buttons.some(button => button.textContent?.includes('ثبت نهایی آگهی پایه') && !button.disabled); if (ready) return true; await pause(); } return false; })()";
    const planReady = await page.evaluate<null, boolean>(planScript, null);
    if (!planReady) {
      const body = await page.evaluate<null, string>("document.body.innerText.slice(-1200)", null);
      return { ok: false, detail: "Step 8 did not render the subscription quota summary, one-off 100,000 Toman promotion, and final base-submit control; body=" + body };
    }

    // Verify that selecting the one-off promotion loads both configured
    // payment methods, then return to the free base option for the main flow.
    await page.click('[data-testid="listing-promotion-featured"]');
    const methodsReady = await page.evaluate<null, boolean>(`(async () => {
      const pause = () => new Promise(resolve => window.setTimeout(resolve, 100));
      for (let attempt = 0; attempt < 120; attempt++) {
        const manual = document.querySelector('[data-testid="listing-payment-manual"]');
        const zarinpal = document.querySelector('[data-testid="listing-payment-zarinpal"]');
        if (manual instanceof HTMLButtonElement && zarinpal instanceof HTMLButtonElement && !manual.disabled && !zarinpal.disabled) return true;
        await pause();
      }
      return false;
    })()`, null);
    if (!methodsReady) {
      const body = await page.evaluate<null, string>("document.body.innerText.slice(-1200)", null);
      return { ok: false, detail: "one-off promotion did not expose both configured payment methods; body=" + body };
    }
    await page.click('[data-testid="listing-promotion-base"]');
    return {
      ok: true,
      detail: "Chromium completed Steps 5–8, verified the 100,000 Toman per-listing promotion and both card-transfer/Zarinpal methods, then selected the free base listing",
      imageUrl: imageReady.imageUrl,
    };
  } catch (error) {
    const url = await page.evaluate<null, string>("location.href", null).catch(() => "unavailable");
    return { ok: false, detail: (error instanceof Error ? error.message : String(error)) + "; url=" + url };
  }
}

/* ── Submit the actual Step 8 form and capture its real API request/response ── */
async function submitSaleWizardUi(page: PageLike): Promise<{
  ok: boolean;
  detail: string;
  requestBody?: Record<string, unknown>;
  idempotencyKey?: string;
  responseStatus?: number;
  responseBody?: Record<string, unknown>;
}> {
  const installed = await page.evaluate<null, boolean>(`(() => {
    const key = "__heavixE2ESaleCreateCapture";
    if (window[key]?.installed) return true;
    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof Request ? input.url : String(input);
      const method = String(init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
      const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
      const body = typeof init?.body === "string" ? init.body : "";
      const response = await originalFetch(input, init);
      if (method === "POST" && new URL(url, location.href).pathname === "/api/listings") {
        window[key] = {
          installed: true,
          idempotencyKey: headers.get("Idempotency-Key"),
          requestBody: body,
          responseStatus: response.status,
          responseBody: await response.clone().text(),
        };
      }
      return response;
    };
    window[key] = { installed: true };
    return true;
  })()`, null);
  if (!installed) return { ok: false, detail: "could not install the SALE submission capture" };

  await page.click('button[type="submit"]');
  const success = await page.evaluate<null, { ok: boolean; detail: string }>(`(async () => {
    const pause = () => new Promise(resolve => window.setTimeout(resolve, 100));
    for (let attempt = 0; attempt < 300; attempt++) {
      const body = document.body?.innerText ?? "";
      if (body.includes("آگهی شما ثبت شد!")) return { ok: true, detail: "actual Step 8 form submission reached the listing success screen" };
      const error = body.match(/ثبت آگهی ناموفق بود[^\\n]*|ایجاد پرداخت ویژه‌سازی ناموفق بود[^\\n]*/);
      if (error) return { ok: false, detail: "actual Step 8 submission showed an error: " + error[0] };
      await pause();
    }
    return { ok: false, detail: "timed out waiting for actual listing submission success; body=" + (document.body?.innerText ?? "").slice(-1400) };
  })()`, null);
  if (!success.ok) return success;

  const captured = await page.evaluate<null, {
    idempotencyKey?: string | null;
    requestBody?: string;
    responseStatus?: number;
    responseBody?: string;
  }>('window["__heavixE2ESaleCreateCapture"] ?? {}', null);
  if (!captured.idempotencyKey || !captured.requestBody || !captured.responseBody) {
    return { ok: false, detail: "success screen appeared but the real POST /api/listings request was not captured" };
  }
  let requestBody: Record<string, unknown>;
  let responseBody: Record<string, unknown>;
  try {
    requestBody = JSON.parse(captured.requestBody) as Record<string, unknown>;
    responseBody = JSON.parse(captured.responseBody) as Record<string, unknown>;
  } catch {
    return { ok: false, detail: "could not parse the actual listing submission request/response" };
  }
  if (requestBody.termsAccepted !== true) {
    return { ok: false, detail: "the actual browser submission did not include termsAccepted=true" };
  }
  if (![200, 201].includes(Number(captured.responseStatus)) || !responseBody.id) {
    return { ok: false, detail: "actual listing POST returned HTTP " + captured.responseStatus + ": " + JSON.stringify(responseBody) };
  }
  return {
    ok: true,
    detail: success.detail,
    requestBody,
    idempotencyKey: captured.idempotencyKey,
    responseStatus: captured.responseStatus,
    responseBody,
  };
}

/* ── Main acceptance flow ── */
async function main(): Promise<void> {
  assertIsolatedEnvironment();

  // All setup and test operations share one cleanup scope. A failed fixture
  // seed must not bypass session, browser, asset, or listing cleanup.
  let buyerToken: string | null = null;
  let adminToken: string | null = null;
  let browser: BrowserLike | null = null;
  const contexts: ContextLike[] = [];
  let listingId: string | null = null;
  let assetId: string | null = null;
  const paymentIds: string[] = [];
  const receiptAssetIds: string[] = [];
  let cleanupAdminId: string | null = null;
  let createdAdminRoleAssignment: { userId: string; roleId: string } | null = null;
  let originalPaymentSettings: {
    manualPaymentEnabled: boolean;
    manualPaymentCardNumber: string | null;
    manualPaymentCardholder: string | null;
    zarinpalEnabled: boolean;
    zarinpalMerchantIdEncrypted: string | null;
  } | null = null;
  let paymentSettingsCreated = false;
  const runId = randomUUID();
  const listingTitle = `HEAVIX isolated SALE browser acceptance ${runId.slice(0, 8)}`;
  const createdFixtureIds: {
    transactionTypeIds: string[];
    countryId: string | null;
    provinceId: string | null;
    cityId: string | null;
    categoryIds: string[];
    attributeDefinitionId: string | null;
    subscriptionPlanId: string | null;
  } = {
    transactionTypeIds: [],
    countryId: null,
    provinceId: null,
    cityId: null,
    categoryIds: [],
    attributeDefinitionId: null,
    subscriptionPlanId: null,
  };

  try {

  // ── Ensure the canonical Step 1 transaction types exist in the disposable DB ──
  // TransactionTypePicker intentionally refuses to render when WANTED is absent.
  // Seed the canonical seven records only when missing; never reactivate or rewrite
  // an existing row. This mirrors the real Step 1 catalog without weakening UI logic.
  const canonicalTransactionTypes = [
    { key: "SALE", nameFa: "فروش", nameEn: "Sale", icon: "🏷️", sortOrder: 1 },
    { key: "RENT", nameFa: "اجاره", nameEn: "Rent", icon: "🔑", sortOrder: 2 },
    { key: "WANTED", nameFa: "درخواست خرید", nameEn: "Buy Request", icon: "📢", sortOrder: 3 },
    { key: "QUOTE", nameFa: "استعلام قیمت", nameEn: "Quote", icon: "📄", sortOrder: 4 },
    { key: "AUCTION", nameFa: "مزایده", nameEn: "Auction", icon: "🔨", sortOrder: 5 },
    { key: "SERVICE_REQUEST", nameFa: "درخواست خدمت", nameEn: "Service Request", icon: "🛠️", sortOrder: 6 },
    { key: "SERVICE_OFFER", nameFa: "ارائه خدمت", nameEn: "Service Offer", icon: "🧰", sortOrder: 7 },
  ] as const;
  for (const spec of canonicalTransactionTypes) {
    const existing = await prisma.transactionType.findUnique({ where: { key: spec.key } });
    if (existing) {
      assert.equal(existing.active, true, `canonical ${spec.key} transaction type must already be active`);
      continue;
    }
    const created = await prisma.transactionType.create({ data: { ...spec, active: true } });
    createdFixtureIds.transactionTypeIds.push(created.id);
  }

  const requireFromPlaywright = createRequire(path.join(playwrightRoot, "package.json"));
  const chromium = requireFromPlaywright("playwright").chromium as ChromiumLike;

  // ── Verify test fixtures exist ──
  const buyer = await prisma.user.findUnique({ where: { email: "test-fixture-buyer-1@heavix.local" } });
  const admin = await prisma.user.findUnique({ where: { mobile: adminMobile } });
  assert.ok(buyer && buyer.status === "ACTIVE", "active buyer fixture must exist (run seed-test-fixtures first)");
  assert.ok(admin && admin.status === "ACTIVE", "active CI admin fixture must exist");
  cleanupAdminId = admin.id;
  // The admin layout intentionally authorizes only the canonical RBAC ADMIN
  // role; a legacy User.role string or a permission-only fixture is not enough.
  const canonicalAdminRole = await prisma.role.findUnique({ where: { key: "ADMIN" } });
  assert.ok(canonicalAdminRole, "canonical ADMIN RBAC role must exist in the disposable database");
  const existingAdminAssignment = await prisma.userRole.findUnique({
    where: { userId_roleId: { userId: admin.id, roleId: canonicalAdminRole.id } },
  });
  if (!existingAdminAssignment) {
    await prisma.userRole.create({ data: { userId: admin.id, roleId: canonicalAdminRole.id } });
    createdAdminRoleAssignment = { userId: admin.id, roleId: canonicalAdminRole.id };
  }

  // Configure disposable payment capabilities so Chromium can exercise both
  // card-transfer receipt submission and the isolated Zarinpal mock callback.
  originalPaymentSettings = await prisma.siteSettings.findUnique({
    where: { id: "main" },
    select: {
      manualPaymentEnabled: true,
      manualPaymentCardNumber: true,
      manualPaymentCardholder: true,
      zarinpalEnabled: true,
      zarinpalMerchantIdEncrypted: true,
    },
  });
  paymentSettingsCreated = !originalPaymentSettings;
  await prisma.siteSettings.upsert({
    where: { id: "main" },
    update: {
      manualPaymentEnabled: true,
      manualPaymentCardNumber: "6037990000000000",
      manualPaymentCardholder: "HEAVIX E2E TEST",
      zarinpalEnabled: true,
      zarinpalMerchantIdEncrypted: "e2e-mock-merchant",
    },
    create: {
      id: "main",
      manualPaymentEnabled: true,
      manualPaymentCardNumber: "6037990000000000",
      manualPaymentCardholder: "HEAVIX E2E TEST",
      zarinpalEnabled: true,
      zarinpalMerchantIdEncrypted: "e2e-mock-merchant",
    },
  });

  // ── Create uniquely named location fixtures; cleanup removes only these rows ──
  const suffix = runId.slice(0, 8);
  const country = await prisma.country.create({
    data: { name: `HEAVIX Browser E2E Country ${suffix}`, nameEn: `HEAVIX Browser E2E Country ${suffix}` },
  });
  createdFixtureIds.countryId = country.id;
  const province = await prisma.province.create({
    data: { countryId: country.id, name: `HEAVIX Browser E2E Province ${suffix}`, nameEn: `HEAVIX Browser E2E Province ${suffix}` },
  });
  createdFixtureIds.provinceId = province.id;
  const city = await prisma.city.create({
    data: { provinceId: province.id, name: `HEAVIX Browser E2E City ${suffix}`, nameEn: `HEAVIX Browser E2E City ${suffix}` },
  });
  createdFixtureIds.cityId = city.id;

  // ── Build the disposable three-level path under the canonical CATALOG root ──
  // The listing taxonomy intentionally exposes third-level children for the
  // canonical "machinery" root. Reuse that root rather than inventing a root
  // slug that the production picker does not expand.
  let rootCategory = await prisma.category.findUnique({ where: { slug: "machinery" } });
  if (!rootCategory) {
    rootCategory = await prisma.category.create({
      data: {
        name: "ماشین‌آلات سنگین",
        nameEn: "Heavy Machinery",
        slug: "machinery",
        layer: "CATALOG",
        domain: "MACHINE",
        parentId: null,
        level: 0,
        active: true,
      },
    });
    createdFixtureIds.categoryIds.push(rootCategory.id);
  }
  assert.equal(rootCategory.layer, "CATALOG", "canonical machinery root must belong to CATALOG");
  assert.equal(rootCategory.level, 0, "canonical machinery root must be a level-0 root");
  assert.equal(rootCategory.active, true, "canonical machinery root must be active");
  const childCategory = await prisma.category.create({
    data: {
      name: `HEAVIX Browser E2E Excavator Type ${suffix}`,
      nameEn: `HEAVIX Browser E2E Excavator Type ${suffix}`,
      slug: `heavix-browser-e2e-${suffix}-excavator-type`,
      layer: "CATALOG",
      domain: "MACHINE",
      parentId: rootCategory.id,
      level: 1,
      active: true,
    },
  });
  createdFixtureIds.categoryIds.push(childCategory.id);
  const leafCategory = await prisma.category.create({
    data: {
      name: `HEAVIX Browser E2E Excavator ${suffix}`,
      nameEn: `HEAVIX Browser E2E Excavator ${suffix}`,
      slug: `heavix-browser-e2e-${suffix}-excavator`,
      layer: "CATALOG",
      domain: "MACHINE",
      parentId: childCategory.id,
      level: 2,
      active: true,
    },
  });
  createdFixtureIds.categoryIds.push(leafCategory.id);

  // The canonical machinery root has inherited production attributes. This
  // isolated fixture exercises the wizard lifecycle, not the completeness of
  // every machinery specification, so explicitly override inherited required
  // flags at the disposable leaf. Production category policies remain intact.
  const inheritedRootLinks = await prisma.categoryAttribute.findMany({
    where: { categoryId: rootCategory.id, active: true },
    select: { attributeId: true, filterable: true, searchable: true, sortable: true, displayOrder: true },
  });
  if (inheritedRootLinks.length > 0) {
    await prisma.categoryAttribute.createMany({
      data: inheritedRootLinks.map((link) => ({
        categoryId: leafCategory.id,
        attributeId: link.attributeId,
        active: true,
        required: false,
        filterable: link.filterable,
        searchable: link.searchable,
        sortable: link.sortable,
        displayOrder: link.displayOrder,
      })),
      skipDuplicates: true,
    });
  }

  // ── Create a run-scoped optional attribute and category association ──
  const e2eAttribute = await prisma.attributeDefinition.create({
    data: {
      key: `heavix_browser_e2e_sale_note_${suffix}`,
      name: "ویژگی آزمایشی SALE",
      nameEn: "Browser E2E SALE note",
      type: "TEXT",
      required: false,
      visibleOnDetail: true,
    },
  });
  createdFixtureIds.attributeDefinitionId = e2eAttribute.id;
  await prisma.categoryAttribute.create({
    data: { categoryId: leafCategory.id, attributeId: e2eAttribute.id, active: true, required: false, displayOrder: 0 },
  });

  // ── Require an active BASIC plan; create a disposable one only if absent ──
  const existingBasicPlan = await prisma.subscriptionPlan.findUnique({ where: { code: "BASIC" } });
  if (existingBasicPlan) {
    assert.equal(existingBasicPlan.active, true, "BASIC plan must be active in the isolated test database");
    assert.ok(existingBasicPlan.monthlyOrdinaryListings >= 1, "BASIC plan must allow at least one ordinary listing");
  } else {
    const createdBasicPlan = await prisma.subscriptionPlan.create({
      data: {
        code: "BASIC",
        nameFa: "پایه",
        nameEn: "Basic",
        priceMonthly: 0n,
        priceYearly: null,
        currency: "IRR",
        featuresJson: null,
        monthlyOrdinaryListings: 2,
        featuredCredits: 0,
        maxListings: 4,
        popular: false,
        active: true,
      },
    });
    createdFixtureIds.subscriptionPlanId = createdBasicPlan.id;
  }

  // ── Create browser sessions and launch Chromium inside the cleanup scope ──
    buyerToken = await createSession(buyer.id);
    adminToken = await createSession(admin.id);
    browser = await chromium.launch({ headless: true });

    const buyerBrowser = await browserContext(browser, buyerToken);
    contexts.push(buyerBrowser.context);
    const adminBrowser = await browserContext(browser, adminToken);
    contexts.push(adminBrowser.context);
    const publicBrowser = await browserContext(browser);
    contexts.push(publicBrowser.context);

    // ── 1. Verify wizard Step 1 SALE selection works in real Chromium ──
    const wizardUi = await runSaleWizardUiSmoke(buyerBrowser.page);
    assert.equal(wizardUi.ok, true, `SALE wizard UI flow failed: ${wizardUi.detail}`);

    // Drive the real UI through category selection, basic details, and the
    // technical-attributes readiness gate before exercising the API lifecycle.
    const wizardDetailsUi = await runSaleWizardCategoryAndDetailsUi(buyerBrowser.page, {
      rootName: rootCategory.name,
      childName: `HEAVIX Browser E2E Excavator Type ${suffix}`,
      leafName: `HEAVIX Browser E2E Excavator ${suffix}`,
      title: listingTitle,
    });
    assert.equal(wizardDetailsUi.ok, true, `SALE wizard Steps 2–4 failed: ${wizardDetailsUi.detail}`);

    const imageBytes = createPngFixture();
    const wizardFinalStepsUi = await runSaleWizardFinalStepsUi(buyerBrowser.page, {
      countryName: country.name,
      provinceName: province.name,
      cityName: city.name,
      title: listingTitle,
      imageBytes,
    });
    assert.equal(wizardFinalStepsUi.ok, true, `SALE wizard Steps 5–8 failed: ${wizardFinalStepsUi.detail}`);
    const uploadedImageUrl = wizardFinalStepsUi.imageUrl;
    assert.ok(uploadedImageUrl, "visible wizard image upload must return a media URL");
    const uploadedAssetMatch = new RegExp("^/api/media/([a-f0-9]{24})$").exec(uploadedImageUrl);
    assert.ok(uploadedAssetMatch, `visible wizard upload must use canonical private media URL: ${uploadedImageUrl}`);
    assetId = uploadedAssetMatch[1];

    // ── 2. Verify staging policy is accessible ──
    const policy = await browserFetch(buyerBrowser.page, { path: "/api/media/staging" });
    assert.equal(policy.status, 200, "authenticated staging policy must be available");
    assert.ok(Number((policy.body?.policy as Record<string, unknown> | undefined)?.maxImages ?? 0) >= 1);

    // ── 3. Reconcile the asset created by the real wizard image uploader ──
    const stagedAsset = await getAsset(assetId);
    assert.ok(stagedAsset, "visible wizard upload must create a private B2 staging asset");
    assert.equal(stagedAsset.status, "STAGED", "wizard image must remain private/staged before listing submission");
    assert.equal(stagedAsset.uploadedBy, buyer.id);

    // ── 4. Submit the real Step 8 form, then reuse its exact request for idempotency ──
    const uiSubmission = await submitSaleWizardUi(buyerBrowser.page);
    assert.equal(uiSubmission.ok, true, `actual SALE form submission failed: ${uiSubmission.detail}`);
    const createBody = uiSubmission.requestBody!;
    const idempotencyKey = uiSubmission.idempotencyKey!;
    const created: FetchResult = {
      status: uiSubmission.responseStatus!,
      body: uiSubmission.responseBody!,
      location: null,
    };
    assert.ok([200, 201].includes(created.status), `Listing create failed: ${JSON.stringify(created.body)}`);
    listingId = String(created.body?.id ?? "");
    assert.ok(listingId, "Listing response must include its id");
    assert.equal(created.body?.status, "PENDING", "new listing must remain pending moderation");

    // ── 5. Verify Listing persisted in PostgreSQL ──
    const persisted = await prisma.listing.findUnique({
      where: { id: listingId },
      include: { images: { orderBy: { sortOrder: "asc" } } },
    });
    assert.ok(persisted, "Listing row must be persisted");
    assert.equal(persisted.status, "PENDING");
    assert.equal(persisted.listingType, "SALE");
    assert.equal(persisted.sellerId, buyer.id);
    assert.equal(persisted.categoryId, leafCategory.id);
    assert.equal(persisted.provinceId, province.id);
    assert.equal(persisted.cityId, city.id);
    assert.ok(persisted.price !== null && persisted.price > 0n, "price must be persisted as positive BigInt");
    assert.equal(persisted.publishedAt, null, "pending listing must not be published");

    // ── 6. Verify ListingImage persisted ──
    assert.ok(persisted.images.length >= 1, "at least one ListingImage must be persisted");
    const listingImage = persisted.images[0];
    assert.ok(listingImage.url.includes(assetId), "ListingImage URL must reference the staged B2 asset");

    // ── 7. Verify B2 asset attached to Listing ──
    const attachedAsset = await getAsset(assetId);
    assert.ok(attachedAsset, "B2 sidecar must be readable after listing create");
    assert.equal(attachedAsset.status, "ATTACHED", "asset must be ATTACHED after listing creation");
    assert.equal(attachedAsset.entityType, "Listing");
    assert.equal(attachedAsset.entityId, listingId);
    assert.equal(attachedAsset.uploadedBy, buyer.id);

    // ── 8. Verify pending listing is NOT visible to anonymous users ──
    const publicList = await browserFetch(publicBrowser.page, { path: "/api/listings?limit=100" });
    const publicRows = Array.isArray(publicList.body?.data) ? publicList.body.data as Array<Record<string, unknown>> : [];
    assert.ok(!publicRows.some((row) => row.id === listingId), "pending listing must not appear in public feed");

    // ── 9. Test idempotency replay (same key → same listing, no duplicate) ──
    const replay = await browserFetch(buyerBrowser.page, {
      path: "/api/listings",
      method: "POST",
      body: createBody,
      idempotencyKey,
    });
    assert.equal(replay.status, 200, `idempotent replay failed: ${JSON.stringify(replay.body)}`);
    assert.equal(replay.body?.id, listingId, "replay must return the same listing id");
    assert.equal(replay.body?.idempotentReplay, true, "replay must be flagged as idempotent");

    // ── 10. Verify no duplicate listing was created ──
    const listingCount = await prisma.listing.count({
      where: { sellerId: buyer.id, title: listingTitle },
    });
    assert.equal(listingCount, 1, "idempotent replay must not create a duplicate listing");

    // ── 11. Exercise the one-time card-transfer promotion and receipt flow ──
    const manualPayment = await browserFetch(buyerBrowser.page, {
      path: "/api/payments/manual/featured/create",
      method: "POST",
      body: { listingId },
      idempotencyKey: randomUUID(),
    });
    assert.equal(manualPayment.status, 200, `manual featured payment creation failed: ${JSON.stringify(manualPayment.body)}`);
    const manualPaymentId = String(manualPayment.body?.paymentId ?? "");
    assert.ok(manualPaymentId, "manual featured payment must return a payment id");
    paymentIds.push(manualPaymentId);
    assert.equal(manualPayment.body?.amount, "100000", "manual featured payment amount must be server-fixed at 100,000 Toman");

    const manualPageResponse = await buyerBrowser.page.goto(
      `${baseUrl}/account/payments/manual/${encodeURIComponent(manualPaymentId)}`,
      { waitUntil: "domcontentloaded" },
    );
    assert.ok(manualPageResponse && manualPageResponse.status() < 400, "manual featured payment page must load");
    const manualPageReady = await buyerBrowser.page.evaluate<null, boolean>(`(async () => {
      const pause = () => new Promise(resolve => window.setTimeout(resolve, 100));
      for (let attempt = 0; attempt < 100; attempt++) {
        const body = document.body?.innerText ?? "";
        if (body.includes("ویژه‌سازی آگهی با کارت‌به‌کارت") && document.querySelector('[data-testid="manual-payment-receipt-file"]')) return true;
        await pause();
      }
      return false;
    })()`, null);
    assert.equal(manualPageReady, true, "manual payment page must identify the listing promotion and expose receipt upload");

    await buyerBrowser.page.setInputFiles('[data-testid="manual-payment-receipt-file"]', [{
      name: "featured-payment-receipt.png",
      mimeType: "image/png",
      buffer: imageBytes,
    }]);
    await buyerBrowser.page.click('[data-testid="manual-payment-receipt-submit"]');
    let receiptState: { receiptUrl: string | null; receiptSubmittedAt: Date | null; status: string } | null = null;
    for (let attempt = 0; attempt < 80; attempt++) {
      receiptState = await prisma.payment.findUnique({
        where: { id: manualPaymentId },
        select: { receiptUrl: true, receiptSubmittedAt: true, status: true },
      });
      if (receiptState?.receiptUrl && receiptState.receiptSubmittedAt) break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    assert.ok(receiptState?.receiptUrl && receiptState.receiptSubmittedAt, "card-transfer receipt must persist");
    assert.equal(receiptState.status, "PENDING", "receipt submission must await admin verification");
    const receiptPath = new URL(receiptState.receiptUrl, baseUrl).pathname;
    const receiptMatch = new RegExp("^/api/media/([a-f0-9]{24})$").exec(receiptPath);
    assert.ok(receiptMatch, `receipt must use a private canonical media URL: ${receiptState.receiptUrl}`);
    receiptAssetIds.push(receiptMatch[1]);

    const manualApproval = await browserFetch(adminBrowser.page, {
      path: `/api/payments/${encodeURIComponent(manualPaymentId)}/verify`,
      method: "POST",
      body: { status: "PAID", reason: "E2E verified the uploaded card-transfer receipt" },
    });
    assert.equal(manualApproval.status, 200, `manual payment approval failed: ${JSON.stringify(manualApproval.body)}`);
    const paidManual = await prisma.payment.findUnique({ where: { id: manualPaymentId } });
    assert.equal(paidManual?.status, "PAID", "manual featured payment must transition to PAID");
    const pendingFeaturedListing = await prisma.listing.findUnique({
      where: { id: listingId },
      select: { featured: true, featuredUntil: true, featuredSource: true, status: true },
    });
    assert.equal(pendingFeaturedListing?.featured, true, "verified manual payment must reserve the featured entitlement");
    assert.equal(pendingFeaturedListing?.featuredUntil, null, "promotion clock must not run while moderation is pending");
    assert.equal(pendingFeaturedListing?.featuredSource, "PURCHASE");

    // ── 12. Verify the paid overage credit was granted and consumed exactly once ──
    const quotaRows = await prisma.listingQuotaUsage.findMany({
      where: { sellerId: buyer.id, listingId },
      select: { quotaType: true },
      orderBy: { quotaType: "asc" },
    });
    assert.deepEqual(
      quotaRows.map((row) => row.quotaType),
      ["FEATURED", "FEATURED_PURCHASE"],
      "paid overage must create one purchased credit and consume it for this featured listing",
    );

    // ── 12. Admin moderation: approve the listing ──
    const approved = await browserFetch(adminBrowser.page, {
      path: `/api/admin/listings/${listingId}`,
      method: "PATCH",
      body: { status: "PUBLISHED" },
    });
    assert.equal(approved.status, 200, `admin moderation request failed: ${JSON.stringify(approved.body)}`);
    const published = await prisma.listing.findUnique({ where: { id: listingId } });
    assert.equal(published?.status, "PUBLISHED", "admin moderation must persist PUBLISHED status");
    assert.ok(published?.publishedAt, "published listing must have a publication timestamp");
    assert.equal(published?.featured, true, "paid promotion must remain attached through moderation");
    assert.equal(published?.featuredSource, "PURCHASE");
    assert.ok(published?.featuredUntil && published.featuredUntil.getTime() > Date.now(), "one-month promotion clock must start when the listing is published");

    // ── 13. Verify the admin edit page renders the saved listing ──
    const editPageResponse = await adminBrowser.page.goto(
      `${baseUrl}/admin/listings/${encodeURIComponent(listingId)}/edit`,
      { waitUntil: "domcontentloaded" },
    );
    assert.ok(editPageResponse && editPageResponse.status() < 400, "admin listing edit route must respond successfully");
    const editFormReady = await adminBrowser.page.evaluate<null, boolean>(
      `(async () => {
        const deadline = Date.now() + 15000;
        while (Date.now() < deadline) {
          const body = document.body?.innerText ?? "";
          const titleControl = document.querySelector('[data-testid="listing-edit-title"]');
          const firstStep = document.querySelector('[data-testid="listing-edit-step-1"]');
          if (body.includes("ویرایش آگهی") && titleControl && firstStep) return true;
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
        return false;
      })()`,
      null,
    );
    assert.equal(
      editFormReady,
      true,
      `admin edit form did not hydrate after route load; url=${adminBrowser.page.url()}; body=${await adminBrowser.page.evaluate<null, string>("document.body?.innerText ?? ''", null)}`,
    );
    const editPageState = await adminBrowser.page.evaluate<null, { body: string; titleValue: string | null }>(
      `(() => {
        const expectedTitle = ${JSON.stringify(listingTitle)};
        const body = document.body?.innerText ?? "";
        const controls = Array.from(document.querySelectorAll("input,textarea"));
        const titleControl = controls.find((element) => "value" in element && String(element.value) === expectedTitle);
        return { body: body.slice(0, 1800), titleValue: titleControl ? String(titleControl.value) : null };
      })()`,
      null,
    );
    assert.ok(editPageState.body.includes("ویرایش آگهی"), `admin edit page did not render its form: ${editPageState.body}`);
    assert.equal(editPageState.titleValue, listingTitle, "admin edit form must load the persisted listing title");

    // The edit experience must expose the same eight-step structure, with
    // existing values prefilled and previously empty fields available to add.
    const editStepCount = await adminBrowser.page.evaluate<null, number>(
      'document.querySelectorAll(\'[data-testid^="listing-edit-step-"]\').length',
      null,
    );
    assert.equal(editStepCount, 8, "admin edit must expose all eight wizard steps");
    // DOMContentLoaded can precede React hydration in the local Next.js
    // acceptance server. Retry real button clicks until React acknowledges
    // the selected step; do not mistake server-rendered hidden markup for a
    // working interactive editor.
    const activateEditStep = async (stepNumber: number) => {
      const button = adminBrowser.page.locator(`[data-testid="listing-edit-step-${stepNumber}"]`);
      const active = adminBrowser.page.locator(`[data-testid="listing-edit-step-${stepNumber}"][aria-current="step"]`);
      for (let attempt = 0; attempt < 10; attempt += 1) {
        await button.click({ timeout: 3000 }).catch(() => undefined);
        try {
          await active.waitFor({ state: "visible", timeout: 1000 });
          return;
        } catch {
          // React may not have hydrated yet; retry after Playwright's actionability wait.
        }
      }
      throw new Error(`Admin editor Step ${stepNumber} did not become active after hydration retries`);
    };
    await activateEditStep(3);
    const editFieldsReady = await adminBrowser.page.evaluate<null, { title: string | null; shortDesc: string | null }>(
      `(() => ({
        title: document.querySelector('[data-testid="listing-edit-title"]')?.value ?? null,
        shortDesc: document.querySelector('[data-testid="listing-edit-short-desc"]')?.value ?? null,
      }))()`,
      null,
    );
    assert.equal(editFieldsReady.title, listingTitle, "edit Step 3 must preload the listing title");
    const addedShortDesc = "توضیح تکمیلی ویرایش آزمایشی";
    // Use Playwright's real fill() interaction so React's controlled input
    // state receives the change; setting the native value property alone can
    // update the DOM while leaving the component state unchanged.
    await adminBrowser.page.locator('[data-testid="listing-edit-short-desc"]').fill(addedShortDesc, { timeout: 10000 });
    const shortDescFilled = await adminBrowser.page.evaluate<null, string | null>(
      'document.querySelector(\'[data-testid="listing-edit-short-desc"]\')?.value ?? null',
      null,
    );
    assert.equal(shortDescFilled, addedShortDesc, "the optional edit field must reflect the real browser input");
    await activateEditStep(8);
    const editSaveButton = adminBrowser.page.locator('[data-testid="listing-edit-save"]');
    await editSaveButton.waitFor({ state: "visible", timeout: 10000 });
    // Assert the actual save contract, not a transient React toast. The
    // editor may be reloaded by Next.js while the PATCH is in flight, which
    // can discard the toast before Playwright observes it. Waiting for the
    // matching response proves the request completed; the database assertion
    // below proves the changed value was committed.
    await editSaveButton.scrollIntoViewIfNeeded();
    await editSaveButton.click();
    // The admin edit API may complete while Next.js replaces the page and
    // Playwright's response event can be lost during that navigation. The
    // authoritative acceptance criterion is the committed database value.
    let editedListing: { shortDesc: string | null } | null = null;
    for (let attempt = 0; attempt < 90; attempt += 1) {
      editedListing = await prisma.listing.findUnique({
        where: { id: listingId },
        select: { shortDesc: true },
      });
      if (editedListing?.shortDesc === addedShortDesc) break;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    assert.equal(
      editedListing?.shortDesc,
      addedShortDesc,
      "the newly added optional field must persist after the admin edit save action",
    );

    // ── Verify Zarinpal mock checkout and paid promotion extension ──
    const beforeZarinpal = await prisma.listing.findUnique({
      where: { id: listingId },
      select: { featuredUntil: true, featured: true },
    });
    assert.equal(beforeZarinpal?.featured, true);
    assert.ok(beforeZarinpal?.featuredUntil, "published listing must already have an active promotion period");
    // Switch the disposable test settings to the server-side mock provider.
    // The UI availability assertion above already proved both methods render;
    // no real merchant credential or live payment is used by this callback test.
    await prisma.siteSettings.update({
      where: { id: "main" },
      data: { zarinpalEnabled: false, zarinpalMerchantIdEncrypted: null },
    });
    // Use the browser-context API client rather than page.evaluate(fetch): the
    // API client shares authenticated browser cookies and avoids a page
    // lifecycle/navigation race in the local Next.js acceptance server.
    const zarinpalResponse = await buyerBrowser.context.request.post(
      `${baseUrl}/api/payments/featured/create`,
      {
        data: { listingId },
        headers: { Origin: baseUrl, "Idempotency-Key": randomUUID() },
      },
    );
    const zarinpalBody = await zarinpalResponse.json() as { paymentId?: string; gatewayUrl?: string; error?: string };
    assert.equal(zarinpalResponse.status(), 200, `Zarinpal featured checkout creation failed: ${JSON.stringify(zarinpalBody)}`);
    const zarinpalPaymentId = String(zarinpalBody.paymentId ?? "");
    const zarinpalGatewayUrl = String(zarinpalBody.gatewayUrl ?? "");
    assert.ok(zarinpalPaymentId && zarinpalGatewayUrl, "Zarinpal checkout must return a payment id and gateway URL");
    paymentIds.push(zarinpalPaymentId);
    // Use the browser context API client so redirects complete without a page-navigation race.
    const gatewayResponse = await buyerBrowser.context.request.get(zarinpalGatewayUrl, { maxRedirects: 5 });
    assert.equal(gatewayResponse.status(), 200, "isolated Zarinpal callback must complete successfully");
    let zarinpalStatus: { status: string; trackingCode: string | null } | null = null;
    for (let attempt = 0; attempt < 80; attempt++) {
      zarinpalStatus = await prisma.payment.findUnique({
        where: { id: zarinpalPaymentId },
        select: { status: true, trackingCode: true },
      });
      if (zarinpalStatus?.status === "PAID") break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    assert.equal(zarinpalStatus?.status, "PAID", "Zarinpal mock callback must settle the payment");
    assert.ok(zarinpalStatus?.trackingCode, "settled Zarinpal payment must retain provider reference");
    const afterZarinpal = await prisma.listing.findUnique({ where: { id: listingId }, select: { featured: true, featuredUntil: true } });
    assert.equal(afterZarinpal?.featured, true);
    assert.ok(
      afterZarinpal?.featuredUntil && beforeZarinpal.featuredUntil &&
      afterZarinpal.featuredUntil.getTime() > beforeZarinpal.featuredUntil.getTime(),
      "a second paid promotion must extend the existing featured period",
    );

    // Verify published listing IS visible to anonymous users.
    const publicListAfter = await browserFetch(publicBrowser.page, { path: "/api/listings?limit=100" });
    assert.equal(publicListAfter.status, 200, "anonymous public feed must remain available after moderation");
    const publicRowsAfter = Array.isArray(publicListAfter.body?.data) ? publicListAfter.body.data as Array<Record<string, unknown>> : [];
    assert.ok(publicRowsAfter.some((row) => row.id === listingId), "published listing must appear in public feed");

    console.log(JSON.stringify({
      result: "PASS",
      browser: "Chromium",
      database: "disposable PostgreSQL *_test",
      storage: "isolated Backblaze B2 bucket/prefix",
      checks: [
        "real Chromium SALE wizard: visible Steps 1–8, including location cascade, price, image upload, review, and one-off listing promotion choice",
        "authenticated private B2 staging upload",
        "POST /api/listings with SALE + CATALOG category + price + image",
        "Listing row persisted with correct status (PENDING), type (SALE), seller, category, price",
        "ListingImage row persisted referencing the B2 asset",
        "B2 sidecar attached: status=ATTACHED, entityType=Listing, entityId=listing",
        "pending listing hidden from anonymous public feed",
        "idempotent replay returns same listing id, no duplicate created",
        "quota usage recorded exactly once",
        "admin moderation approval persisted as PUBLISHED with publishedAt",
      ],
      listingId,
      assetId,
      slug: persisted.slug,
    }, null, 2));
  } finally {
    for (const context of contexts) await context.close().catch(() => {});
    await browser?.close().catch(() => {});

    // Delete only the exact sessions successfully created by this run.
    const createdSessionHashes = [buyerToken, adminToken]
      .filter((token): token is string => token !== null)
      .map((token) => createHash("sha256").update(token, "utf8").digest("hex"));

    const cleanupErrors: Error[] = [];
    const attemptCleanup = async (label: string, operation: () => Promise<unknown>) => {
      try {
        await operation();
      } catch (error) {
        cleanupErrors.push(new Error(`${label}: ${error instanceof Error ? error.message : String(error)}`));
      }
    };

    // Do not remove the database ownership trail if B2 deletion fails.
    // Keeping the Listing + ListingImage + taxonomy fixtures makes the exact
    // asset/listing pair recoverable for a later cleanup retry.
    let b2CleanupSucceeded = !assetId;
    if (assetId && cleanupAdminId) {
      try {
        const asset = await getAsset(assetId);
        const deleted = asset?.status === "ATTACHED" && listingId
          ? await deleteAsset(assetId, cleanupAdminId, {
              actorType: "ADMIN",
              policy: "LISTING_ADMIN",
              expectedEntityId: listingId,
            })
          : await deleteAsset(assetId, cleanupAdminId);
        if (!deleted.ok) throw new Error(deleted.error ?? "unknown media deletion error");
        b2CleanupSucceeded = true;
      } catch (error) {
        b2CleanupSucceeded = false;
        cleanupErrors.push(new Error(
          `B2 asset cleanup (assetId=${assetId}, listingId=${listingId ?? "not-created"}): ${error instanceof Error ? error.message : String(error)}`,
        ));
      }
    }

    let listingCleanupSucceeded = !listingId;
    if (listingId && b2CleanupSucceeded) {
      try {
        const auditEntityIds = [listingId, assetId].filter((id): id is string => Boolean(id));
        await prisma.$transaction(async (tx) => {
          await tx.listingImage.deleteMany({ where: { listingId: listingId! } });
          await tx.listingQuotaUsage.deleteMany({ where: { listingId: listingId! } });
          await tx.analyticsEvent.deleteMany({ where: { listingId: listingId! } });
          if (auditEntityIds.length > 0) {
            await tx.auditLog.deleteMany({ where: { entityId: { in: auditEntityIds } } });
          }
          await tx.listing.deleteMany({ where: { id: listingId! } });
        });
        listingCleanupSucceeded = true;
      } catch (error) {
        cleanupErrors.push(new Error(
          `listing graph cleanup (listingId=${listingId}, assetId=${assetId ?? "none"}): ${error instanceof Error ? error.message : String(error)}`,
        ));
      }
    } else if (listingId && !b2CleanupSucceeded) {
      cleanupErrors.push(new Error(
        `listing graph retained for safe retry because B2 cleanup failed (listingId=${listingId}, assetId=${assetId ?? "none"})`,
      ));
    }

    // If upload succeeded but listing creation did not, remove the B2 audit
    // receipt only after the standalone asset itself was deleted.
    if (!listingId && assetId && b2CleanupSucceeded) {
      await attemptCleanup("asset audit receipt cleanup", () =>
        prisma.auditLog.deleteMany({ where: { entityId: assetId! } }),
      );
    }
    if (createdSessionHashes.length > 0) {
      await attemptCleanup("session cleanup", () => prisma.session.deleteMany({ where: { token: { in: createdSessionHashes } } }));
    }
    if (createdAdminRoleAssignment) {
      await attemptCleanup("temporary canonical ADMIN role assignment cleanup", () =>
        prisma.userRole.deleteMany({
          where: {
            userId: createdAdminRoleAssignment!.userId,
            roleId: createdAdminRoleAssignment!.roleId,
          },
        }),
      );
    }
    if (originalPaymentSettings) {
      await attemptCleanup("restore payment settings", () =>
        prisma.siteSettings.update({ where: { id: "main" }, data: originalPaymentSettings! }),
      );
    } else if (paymentSettingsCreated) {
      await attemptCleanup("remove temporary payment settings", () =>
        prisma.siteSettings.deleteMany({ where: { id: "main" } }),
      );
    }

    // Keep taxonomy/location fixtures if the listing graph was retained after
    // a failed B2 or database cleanup; deleting them would break retryability.
    if (listingCleanupSucceeded) {
    // Remove only fixture rows created by this invocation, in FK-safe order.
    if (createdFixtureIds.categoryIds.length > 0) {
      await attemptCleanup("category attribute fixture cleanup", () => prisma.categoryAttribute.deleteMany({ where: { categoryId: { in: createdFixtureIds.categoryIds } } }));
    }
    if (createdFixtureIds.attributeDefinitionId) {
      await attemptCleanup("attribute definition fixture cleanup", () => prisma.attributeDefinition.deleteMany({ where: { id: createdFixtureIds.attributeDefinitionId! } }));
    }
    for (const categoryId of [...createdFixtureIds.categoryIds].reverse()) {
      await attemptCleanup("category fixture cleanup", () => prisma.category.deleteMany({ where: { id: categoryId } }));
    }
    if (createdFixtureIds.cityId) {
      await attemptCleanup("city fixture cleanup", () => prisma.city.deleteMany({ where: { id: createdFixtureIds.cityId! } }));
    }
    if (createdFixtureIds.provinceId) {
      await attemptCleanup("province fixture cleanup", () => prisma.province.deleteMany({ where: { id: createdFixtureIds.provinceId! } }));
    }
    if (createdFixtureIds.countryId) {
      await attemptCleanup("country fixture cleanup", () => prisma.country.deleteMany({ where: { id: createdFixtureIds.countryId! } }));
    }
    for (const transactionTypeId of createdFixtureIds.transactionTypeIds) {
      await attemptCleanup("transaction type fixture cleanup", () => prisma.transactionType.deleteMany({ where: { id: transactionTypeId } }));
    }
    if (createdFixtureIds.subscriptionPlanId) {
      await attemptCleanup("BASIC plan fixture cleanup", () => prisma.subscriptionPlan.deleteMany({ where: { id: createdFixtureIds.subscriptionPlanId! } }));
    }
    }

    if (cleanupErrors.length > 0) {
      throw new AggregateError(cleanupErrors, "One or more SALE E2E cleanup operations failed");
    }
  }
}

main()
  .catch((error) => {
    console.error("[sale-listing-browser-e2e] FAIL", error instanceof Error ? error.stack ?? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
