/**
 * HEAVIX — isolated Chromium acceptance test for BuyRequest media.
 *
 * This is a real Chromium browser journey against a local Next.js server and
 * disposable PostgreSQL database. It exercises the same-origin HTTP APIs and
 * actual <img> rendering and the WANTED wizard's real file input/upload path.
 * No production/Preview endpoint is used.
 *
 * Authentication fixtures are canonical hashed Session rows in the disposable
 * test database. No test-only auth bypass route is added to the application.
 */
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";
import { deflateSync } from "node:zlib";
import { PrismaClient } from "@prisma/client";
import { deleteAsset, getAsset } from "../../src/lib/media-service";

type PageLike = {
  goto(url: string, options?: { waitUntil?: string }): Promise<{ status(): number } | null>;
  waitForNavigation(options?: { waitUntil?: string }): Promise<unknown>;
  waitForURL(url: string | RegExp | ((url: URL) => boolean), options?: { waitUntil?: string }): Promise<void>;
  click(selector: string): Promise<void>;
  evaluate<Arg, Result>(fn: ((arg: Arg) => Result | Promise<Result>) | string, arg: Arg): Promise<Awaited<Result>>;
  setInputFiles(selector: string, files: Array<{ name: string; mimeType: string; buffer: Buffer }>): Promise<void>;
};
type APIResponseLike = {
  status(): number;
  headers(): Promise<Record<string, string>>;
};
type ContextLike = {
  addCookies(cookies: Array<{ name: string; value: string; url: string; httpOnly: boolean; sameSite: "Lax" }>): Promise<void>;
  request: {
    get(url: string, options: { maxRedirects: number }): Promise<APIResponseLike>;
  };
  newPage(): Promise<PageLike>;
  close(): Promise<void>;
};
type BrowserLike = {
  newContext(): Promise<ContextLike>;
  close(): Promise<void>;
};
type ChromiumLike = {
  launch(options: { headless: boolean }): Promise<BrowserLike>;
};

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
    raw[row] = 0; // PNG filter: None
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
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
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

async function createSession(userId: string): Promise<string> {
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(rawToken, "utf8").digest("hex");
  await prisma.session.create({
    data: {
      userId,
      token: tokenHash,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    },
  });
  return rawToken;
}

async function browserContext(browser: BrowserLike, rawToken?: string): Promise<{ context: ContextLike; page: PageLike }> {
  const context = await browser.newContext();
  if (rawToken) {
    await context.addCookies([{
      name: "heavix-user",
      value: rawToken,
      url: baseUrl,
      httpOnly: true,
      sameSite: "Lax",
    }]);
  }
  const page = await context.newPage();
  const response = await page.goto(`${baseUrl}/api/media/staging`, { waitUntil: "domcontentloaded" });
  assert.ok(response, "local Next.js app must respond");
  assert.equal(response.status(), rawToken ? 200 : 401, "browser context must resolve its canonical session state");
  return { context, page };
}

type FetchResult = {
  status: number;
  body: Record<string, unknown> | null;
  cacheControl: string | null;
  location: string | null;
};

async function browserFetch(page: PageLike, input: { path: string; method?: string; body?: Record<string, unknown>; fileBase64?: string; redirect?: "follow" | "manual" }): Promise<FetchResult> {
  const browserScript = `(async () => {
    const request = ${JSON.stringify(input)};
    const headers = new Headers();
    let body;
    if (request.fileBase64) {
      const binary = atob(request.fileBase64);
      const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
      const form = new FormData();
      form.append("file", new Blob([bytes], { type: "image/png" }), "wanted-media-browser-e2e.png");
      form.append("entityType", "BuyRequest");
      body = form;
    } else if (request.body) {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(request.body);
    }
    if (request.path === "/api/wanted" && request.method === "POST") headers.set("Idempotency-Key", String(request.body?.__idempotencyKey ?? ""));
    const response = await fetch(request.path, { method: request.method ?? "GET", headers, body, cache: "no-store", redirect: request.redirect ?? "follow" });
    let payload = null;
    if ((response.headers.get("content-type") ?? "").includes("application/json")) payload = await response.json();
    return { status: response.status, body: payload, cacheControl: response.headers.get("cache-control"), location: response.headers.get("location") };
  })()`;
  return page.evaluate<null, FetchResult>(browserScript, null);
}

async function browserRedirectFetch(context: ContextLike, mediaPath: string): Promise<FetchResult> {
  // Browser fetch() intentionally exposes manual redirects as opaqueredirect
  // (status 0, no headers). Use the context-bound API client instead; it shares
  // this browser context's cookie jar and can inspect the actual 302/404.
  const response = await context.request.get(`${baseUrl}${mediaPath}`, { maxRedirects: 0 });
  const headers = await response.headers();
  return {
    status: response.status(),
    body: null,
    cacheControl: headers["cache-control"] ?? null,
    location: headers.location ?? null,
  };
}

async function loadImage(page: PageLike, mediaUrl: string): Promise<{ width: number; height: number }> {
  const browserScript = `(async () => {
    const image = new Image();
    await new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error("image load timed out")), 20000);
      image.onload = () => { window.clearTimeout(timeout); resolve(); };
      image.onerror = () => { window.clearTimeout(timeout); reject(new Error("browser could not render the media URL")); };
      image.src = ${JSON.stringify(mediaUrl)};
    });
    return { width: image.naturalWidth, height: image.naturalHeight };
  })()`;
  return page.evaluate<null, { width: number; height: number }>(browserScript, null);
}

// WANTED_MEDIA_BROWSER_E2E: exercise the real eight-step wizard's demand taxonomy entry path.
async function runWantedWizardUiSmoke(page: PageLike): Promise<{ ok: boolean; detail: string; uploadedAssetId?: string }> {
  await page.goto(baseUrl + "/listings/new", { waitUntil: "domcontentloaded" });
  // The first two steps intentionally submit GET forms. Let Playwright own the
  // document navigation instead of continuing page.evaluate across reloads.
  const firstStep = await page.evaluate<null, { ok: boolean; detail: string }>(`(async () => {
    const pause = () => new Promise(resolve => window.setTimeout(resolve, 80));
    const waitFor = async (predicate, label) => {
      for (let attempt = 0; attempt < 150; attempt++) { if (predicate()) return; await pause(); }
      throw new Error("Timed out waiting for " + label);
    };
    try {
      await waitFor(() => !!document.querySelector('[data-transaction-type-picker-hydrated="true"]'), "hydrated transaction type picker");
      const typeResponse = await fetch("/api/transaction-types", { cache: "no-store" });
      if (!typeResponse.ok) throw new Error("transaction types API failed: " + typeResponse.status);
      const typePayload = await typeResponse.json();
      if (!(typePayload.types || []).some(item => item.key === "WANTED")) throw new Error("WANTED transaction type is not configured");
      await waitFor(() => { const radio = document.querySelector('input[type="radio"][name="transactionType"][value="WANTED"]'); return !!radio && !radio.disabled; }, "WANTED transaction radio card");
      const wantedRadio = document.querySelector('input[type="radio"][name="transactionType"][value="WANTED"]');
      if (!wantedRadio) throw new Error("WANTED transaction radio input disappeared");
      wantedRadio.click();
      await waitFor(() => wantedRadio.checked, "selected WANTED transaction radio");
      await waitFor(() => document.body.innerText.includes("نوع تقاضا"), "WANTED demand intent selector");
      const buyButton = Array.from(document.querySelectorAll("button")).find(item => (item.textContent || "").replace(/\\s+/g, " ").trim() === "خرید");
      if (!buyButton) throw new Error("WANTED buy intent button is missing");
      buyButton.click();
      await waitFor(() => document.body.innerText.includes("خرید"), "selected buy intent");
      return { ok: true, detail: "WANTED transaction and buy intent selected" };
    } catch (error) { return { ok: false, detail: error instanceof Error ? error.message : String(error) }; }
  })()`, null);
  if (!firstStep.ok) return firstStep;
  await Promise.all([
    page.waitForURL((url) => url.pathname === "/listings/new" && url.searchParams.get("step") === "2", { waitUntil: "domcontentloaded" }),
    page.click('button[name="step"]'),
  ]);

  const categoryStep = await page.evaluate<null, { ok: boolean; detail: string }>(`(async () => {
    const pause = () => new Promise(resolve => window.setTimeout(resolve, 80));
    const waitFor = async (predicate, label) => {
      for (let attempt = 0; attempt < 150; attempt++) { if (predicate()) return; await pause(); }
      throw new Error("Timed out waiting for " + label);
    };
    try {
      await waitFor(() => document.body.innerText.includes("دسته‌بندی موضوع آگهی"), "catalog category step");
      await waitFor(() => !document.body.innerText.includes("در حال بارگذاری دسته‌بندی‌ها"), "marketplace taxonomy hydration");
      const taxonomyResponse = await fetch("/api/taxonomy", { cache: "no-store" });
      if (!taxonomyResponse.ok) throw new Error("taxonomy API failed: " + taxonomyResponse.status);
      const taxonomy = await taxonomyResponse.json();
      const catalogRoot = (taxonomy.catalogRoots || []).find(item => item.slug === "machinery");
      const serviceRoot = (taxonomy.serviceRoots || []).find(item => item.name === "HEAVIX Browser E2E Service");
      if (!catalogRoot || !serviceRoot) throw new Error("isolated catalog/service taxonomy fixtures are missing");
      await waitFor(() => {
        const picker = document.querySelector('[data-testid="category-picker"]');
        return !!picker && picker.getAttribute("data-hydrated") === "true" &&
          Array.from(picker.querySelectorAll('a[data-category-name]'))
            .some(item => item.getAttribute("data-category-name") === catalogRoot.name);
      }, "hydrated cascading category picker root link");
      const picker = document.querySelector('[data-testid="category-picker"]');
      const rootLink = picker
        ? Array.from(picker.querySelectorAll('a[data-category-name]')).find(item => item.getAttribute("data-category-name") === catalogRoot.name)
        : null;
      if (!rootLink) throw new Error("marketplace root link is not rendered after category picker hydration: " + catalogRoot.name);
      const selectCategoryAndWait = async (link, label) => {
        const previousSectionCount = picker.querySelectorAll("section").length;
        link.click();
        await waitFor(() => {
          const next = document.querySelector('button[name="step"]');
          const sections = picker.querySelectorAll("section").length;
          const loading = picker.innerText.includes("در حال دریافت سطح بعدی");
          const failed = !!picker.querySelector('[role="alert"]');
          return (!!next && !next.disabled) || (sections > previousSectionCount && !loading) || failed;
        }, label + " selection response");
        const error = picker.querySelector('[role="alert"]');
        if (error) throw new Error(error.textContent?.trim() || (label + " child lookup failed"));
      };

      // The real picker renders anchors, not buttons. Walk the actual cascading
      // levels until a terminal category is selected; do not assume every
      // canonical CATALOG root is itself a leaf.
      await selectCategoryAndWait(rootLink, "catalog root");
      for (let level = 0; level < 6; level++) {
        const nextStep = document.querySelector('button[name="step"]');
        if (nextStep && !nextStep.disabled) break;
        const sections = Array.from(picker.querySelectorAll("section"));
        const lastSection = sections[sections.length - 1];
        const childLink = lastSection?.querySelector('a[data-category-name]');
        if (!childLink) {
          throw new Error("category picker has no selectable child at level " + (level + 2) +
            "; selected path: " + (picker.innerText ?? "").replace(/\\s+/g, " ").trim());
        }
        await selectCategoryAndWait(childLink, "category level " + (level + 2));
      }
      await waitFor(() => {
        const nextStep = document.querySelector('button[name="step"]');
        return !!nextStep && !nextStep.disabled;
      }, "terminal category selected and next step enabled");
      return { ok: true, detail: "Catalog root selected: " + catalogRoot.name + " → terminal category" };
    } catch (error) { return { ok: false, detail: error instanceof Error ? error.message : String(error) }; }
  })()`, null);
  if (!categoryStep.ok) return categoryStep;
  // Step 2's button is intentionally intercepted by React and advances
  // locally; it does not submit the native GET form or navigate the document.
  await page.click('button[name="step"]');

  const detailsStep = await page.evaluate<null, { ok: boolean; detail: string }>(`(async () => {
    const pause = () => new Promise(resolve => window.setTimeout(resolve, 80));
    const waitFor = async (predicate, label) => {
      for (let attempt = 0; attempt < 150; attempt++) { if (predicate()) return; await pause(); }
      throw new Error("Timed out waiting for " + label);
    };
    const button = label => Array.from(document.querySelectorAll("button")).find(item => (item.textContent || "").replace(/\\s+/g, " ").trim() === label)
      || Array.from(document.querySelectorAll("button")).find(item => (item.textContent || "").replace(/\\s+/g, " ").trim().includes(label));
    const click = async label => {
      await waitFor(() => { const candidate = button(label); return !!candidate && !candidate.disabled; }, "enabled button: " + label);
      const candidate = button(label); if (!candidate) throw new Error("Button disappeared: " + label);
      candidate.click(); await pause();
    };
    const setInput = (placeholder, value) => {
      const input = Array.from(document.querySelectorAll("input")).find(item => item.placeholder === placeholder);
      if (!input) throw new Error("Missing wizard input: " + placeholder);
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
      setter.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    };
    try {
      await waitFor(() => document.body.innerText.includes("اطلاعات پایه"), "base information step");
      setInput("مثلاً: بیل مکانیکی کوماتسو PC220 کارکرده", "درخواست خرید تست مرورگر");
      setInput("یک جمله خلاصه وضعیت دستگاه", "درخواست آزمایشی برای بررسی گیت رسانه");
      await click("مرحله بعد");
      await waitFor(() => document.body.innerText.includes("مشخصات تخصصی موضوع آگهی"), "technical attributes step");
      await waitFor(() => { const next = button("مرحله بعد"); return !!next && !next.disabled; }, "technical attributes loaded");
      await click("مرحله بعد");
      await waitFor(() => document.body.innerText.includes("موقعیت کالا، خدمت یا پروژه"), "location step");
      await waitFor(() => Array.from(document.querySelectorAll("select")).some(select => select.value === "" && !select.disabled && select.options.length > 1), "available province selector");
      const provinceSelect = Array.from(document.querySelectorAll("select")).find(select => select.value === "" && !select.disabled && select.options.length > 1);
      if (!provinceSelect) throw new Error("Province selector is not available in the isolated fixture");
      const provinceOption = Array.from(provinceSelect.options).find(option => option.value);
      if (!provinceOption) throw new Error("No active province option is available");
      provinceSelect.value = provinceOption.value;
      provinceSelect.dispatchEvent(new Event("input", { bubbles: true }));
      provinceSelect.dispatchEvent(new Event("change", { bubbles: true }));
      await click("مرحله بعد");
      await waitFor(() => document.body.innerText.includes("جزئیات آگهی"), "WANTED details step");
      await waitFor(() => { const input = document.querySelector('input[type="file"]'); return !!input && !input.disabled; }, "enabled WANTED private image file input");
      return { ok: true, detail: "WANTED buy → catalog taxonomy → details step → enabled private image picker" };
    } catch (error) { return { ok: false, detail: error instanceof Error ? error.message : String(error) }; }
  })()`, null);
  if (!detailsStep.ok) return detailsStep;

  try {
    await page.setInputFiles('input[type="file"]', [{
      name: "wanted-wizard-browser-e2e.png",
      mimeType: "image/png",
      buffer: createPngFixture(),
    }]);
    const previewUrl = await page.evaluate<null, string>(`(async () => {
      for (let attempt = 0; attempt < 150; attempt++) {
        const image = document.querySelector('img[alt="تصویر 1"]');
        if (image) return image.getAttribute("src") || "";
        const error = document.querySelector('[role="alert"]');
        if (error?.textContent?.trim()) throw new Error("WANTED wizard upload failed: " + error.textContent.trim());
        await new Promise(resolve => window.setTimeout(resolve, 100));
      }
      throw new Error("WANTED wizard upload did not render its staged image preview");
    })()`, null);
    const assetId = previewUrl.match(/\/api\/media\/([a-f0-9]{24})/)?.[1];
    if (!assetId) throw new Error("WANTED wizard preview did not expose a canonical media asset URL: " + previewUrl);
    return { ...detailsStep, detail: detailsStep.detail + " → real file selected and private staged preview rendered", uploadedAssetId: assetId };
  } catch (error) { return { ok: false, detail: error instanceof Error ? error.message : String(error) }; }
}
async function main(): Promise<void> {
  assertIsolatedEnvironment();
  // This isolated DB intentionally does not run the broad production taxonomy seed.
  // Provision only the public WANTED transaction option required by the real wizard.
  await prisma.transactionType.upsert({
    where: { key: "WANTED" },
    update: { active: true },
    create: {
      key: "WANTED",
      nameFa: "درخواست خرید",
      nameEn: "Wanted",
      active: true,
      sortOrder: 3,
    },
  });
  const requireFromPlaywright = createRequire(path.join(playwrightRoot, "package.json"));
  const chromium = requireFromPlaywright("playwright").chromium as ChromiumLike;

  const buyer = await prisma.user.findUnique({ where: { email: "test-fixture-buyer-1@heavix.local" } });
  const admin = await prisma.user.findUnique({ where: { mobile: adminMobile } });
  assert.ok(buyer && buyer.status === "ACTIVE", "active buyer fixture must exist");
  assert.ok(admin && admin.status === "ACTIVE", "active CI admin fixture must exist");

  const reviewerRole = await prisma.role.findUnique({ where: { key: "MODERATOR" } });
  assert.ok(reviewerRole, "MODERATOR role must be seeded");
  const reviewer = await prisma.user.upsert({
    where: { mobile: "09129999991" },
    update: { status: "ACTIVE" },
    create: {
      firstName: "Browser",
      lastName: "Reviewer",
      email: "test-fixture-media-reviewer@heavix.local",
      mobile: "09129999991",
      passwordHash: "browser-e2e-session-only",
      role: "BUYER",
      status: "ACTIVE",
      emailVerified: true,
      mobileVerified: true,
    },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: reviewer.id, roleId: reviewerRole.id } },
    update: {},
    create: { userId: reviewer.id, roleId: reviewerRole.id },
  });

  const country = await prisma.country.upsert({
    where: { name: "HEAVIX Browser E2E Country" },
    update: {},
    create: { name: "HEAVIX Browser E2E Country", nameEn: "HEAVIX Browser E2E Country" },
  });
  const province = await prisma.province.upsert({
    where: { countryId_name: { countryId: country.id, name: "HEAVIX Browser E2E Province" } },
    update: {},
    create: { countryId: country.id, name: "HEAVIX Browser E2E Province", nameEn: "HEAVIX Browser E2E Province" },
  });
  // Reuse the canonical CATALOG root used by real machinery listings.
  // The E2E database is disposable, so create it only when the seed stack has
  // not already provided it; never rewrite an existing canonical row.
  const category = await prisma.category.upsert({
    where: { slug: "machinery" },
    update: {},
    create: {
      name: "ماشین‌آلات",
      nameEn: "Machinery",
      slug: "machinery",
      layer: "CATALOG",
      domain: "MACHINE",
      parentId: null,
      level: 0,
      active: true,
    },
  });
  await prisma.category.upsert({
    where: { slug: "heavix-browser-e2e-service" },
    update: { active: true, layer: "SERVICE", domain: "MACHINE", parentId: null, level: 0 },
    create: {
      name: "HEAVIX Browser E2E Service",
      nameEn: "HEAVIX Browser E2E Service",
      slug: "heavix-browser-e2e-service",
      layer: "SERVICE",
      domain: "MACHINE",
      parentId: null,
      level: 0,
      active: true,
    },
  });
  // The real wizard requires at least one resolved technical attribute
  // before Step 4 can advance. Keep this optional so the browser fixture does
  // not introduce a user-entered requirement unrelated to media acceptance.
  const e2eAttribute = await prisma.attributeDefinition.upsert({
    where: { key: "heavix_browser_e2e_machine_note" },
    update: { name: "ویژگی آزمایشی مرورگر", nameEn: "Browser E2E note", type: "TEXT", required: false, visibleOnDetail: true },
    create: {
      key: "heavix_browser_e2e_machine_note",
      name: "ویژگی آزمایشی مرورگر",
      nameEn: "Browser E2E note",
      type: "TEXT",
      required: false,
      visibleOnDetail: true,
    },
  });
  await prisma.categoryAttribute.upsert({
    where: { categoryId_attributeId: { categoryId: category.id, attributeId: e2eAttribute.id } },
    update: { active: true, required: false, displayOrder: 0 },
    create: { categoryId: category.id, attributeId: e2eAttribute.id, active: true, required: false, displayOrder: 0 },
  });

  const buyerToken = await createSession(buyer.id);
  const reviewerToken = await createSession(reviewer.id);

  const browser = await chromium.launch({ headless: true });
  const contexts: ContextLike[] = [];
  let requestId: string | null = null;
  let assetId: string | null = null;
  let wizardAssetId: string | null = null;
  try {
    const buyerBrowser = await browserContext(browser, buyerToken);
    contexts.push(buyerBrowser.context);
    const reviewerBrowser = await browserContext(browser, reviewerToken);
    contexts.push(reviewerBrowser.context);
    const publicBrowser = await browserContext(browser);
    contexts.push(publicBrowser.context);

    const wizardUi = await runWantedWizardUiSmoke(buyerBrowser.page);
    wizardAssetId = wizardUi.uploadedAssetId ?? null;
    assert.equal(wizardUi.ok, true, `WANTED wizard UI flow failed: ${wizardUi.detail}`);

    const policy = await browserFetch(buyerBrowser.page, { path: "/api/media/staging" });
    assert.equal(policy.status, 200, "authenticated staging policy must be available");
    assert.ok(Number((policy.body?.policy as Record<string, unknown> | undefined)?.maxImages ?? 0) >= 1);

    const imageBytes = createPngFixture();
    const upload = await browserFetch(buyerBrowser.page, {
      path: "/api/media/staging",
      method: "POST",
      fileBase64: imageBytes.toString("base64"),
    });
    assert.equal(upload.status, 200, `private B2 staging upload failed: ${JSON.stringify(upload.body)}`);
    assetId = String(upload.body?.assetId ?? "");
    assert.match(assetId, /^[a-f0-9]{24}$/);
    assert.equal(upload.body?.url, `/api/media/${assetId}`);

    const idempotencyKey = randomUUID();
    const createBody: Record<string, unknown> = {
      title: "HEAVIX isolated browser media acceptance request",
      description: "Disposable browser acceptance fixture; safe to remove after this run.",
      quantity: 1,
      intent: "SALE",
      categoryId: category.id,
      countryId: country.id,
      provinceId: province.id,
      assetIds: [assetId],
      termsAccepted: true,
      __idempotencyKey: idempotencyKey,
    };
    const created = await browserFetch(buyerBrowser.page, {
      path: "/api/wanted",
      method: "POST",
      body: createBody,
    });
    assert.ok([200, 201].includes(created.status), `BuyRequest create failed: ${JSON.stringify(created.body)}`);
    requestId = String(created.body?.id ?? "");
    assert.ok(requestId, "BuyRequest response must include its id");
    assert.equal(created.body?.status, "PENDING", "new request must remain pending moderation");
    assert.equal(created.body?.mediaStatus, "ATTACHED", "request media must reconcile to ATTACHED");
    assert.equal(created.body?.mediaPendingCount, 0);

    const persisted = await prisma.buyRequest.findUnique({
      where: { id: requestId },
      include: { images: { orderBy: { sortOrder: "asc" } } },
    });
    assert.ok(persisted, "BuyRequest row must be persisted");
    assert.equal(persisted.status, "PENDING");
    assert.equal(persisted.publishedAt, null);
    assert.equal(persisted.images.length, 1);
    assert.equal(persisted.images[0].assetId, assetId);
    assert.ok(persisted.termsAcceptedAt instanceof Date, "legal consent timestamp must be persisted");
    assert.equal(persisted.termsVersion, "heavix-marketplace-terms-2026-12-15-v1");

    const attachedAsset = await getAsset(assetId);
    assert.ok(attachedAsset, "B2 sidecar must be readable after create");
    assert.equal(attachedAsset.status, "ATTACHED");
    assert.equal(attachedAsset.visibility, "PRIVATE");
    assert.equal(attachedAsset.entityType, "BuyRequest");
    assert.equal(attachedAsset.entityId, requestId);
    assert.equal(attachedAsset.uploadedBy, buyer.id);

    const ownerRead = await browserRedirectFetch(buyerBrowser.context, `/api/media/${assetId}`);
    assert.equal(ownerRead.status, 302, "owner must receive a private signed redirect before moderation");
    assert.match(ownerRead.cacheControl ?? "", /private,\s*no-store/i);
    const ownerImage = await loadImage(buyerBrowser.page, `/api/media/${assetId}`);
    assert.ok(ownerImage.width > 0 && ownerImage.height > 0, "owner browser must render the pending private image");

    const reviewerQueue = await browserFetch(reviewerBrowser.page, {
      path: "/api/admin/requests?status=PENDING&limit=100",
    });
    assert.equal(reviewerQueue.status, 200, "request.read reviewer must access the moderation queue");
    const queueRows = Array.isArray(reviewerQueue.body?.data) ? reviewerQueue.body.data as Array<Record<string, unknown>> : [];
    const reviewRow = queueRows.find((row) => row.id === requestId);
    assert.ok(reviewRow, "moderation queue must include the pending request");
    const reviewImages = Array.isArray(reviewRow.images) ? reviewRow.images as Array<Record<string, unknown>> : [];
    assert.equal(reviewImages.length, 1);
    assert.equal(reviewImages[0].url, `/api/media/${assetId}`);

    const reviewerRead = await browserRedirectFetch(reviewerBrowser.context, `/api/media/${assetId}`);
    assert.equal(reviewerRead.status, 302, "request.read reviewer must receive a private signed redirect");
    assert.match(reviewerRead.cacheControl ?? "", /private,\s*no-store/i);
    const reviewerImage = await loadImage(reviewerBrowser.page, `/api/media/${assetId}`);
    assert.ok(reviewerImage.width > 0 && reviewerImage.height > 0, "reviewer browser must render the pending private image");

    const anonymousBeforePublish = await browserRedirectFetch(publicBrowser.context, `/api/media/${assetId}`);
    assert.equal(anonymousBeforePublish.status, 404, "anonymous users must not read pending BuyRequest media");
    const publicListBefore = await browserFetch(publicBrowser.page, { path: "/api/wanted?limit=100" });
    const publicRowsBefore = Array.isArray(publicListBefore.body?.data) ? publicListBefore.body.data as Array<Record<string, unknown>> : [];
    assert.ok(!publicRowsBefore.some((row) => row.id === requestId), "pending request must not appear in public feed");

    const approved = await browserFetch(reviewerBrowser.page, {
      path: `/api/admin/requests/${requestId}`,
      method: "PATCH",
      body: { action: "approve" },
    });
    assert.equal(approved.status, 200, `moderation approval failed: ${JSON.stringify(approved.body)}`);
    assert.equal((approved.body?.request as Record<string, unknown> | undefined)?.status, "ACTIVE");

    const published = await prisma.buyRequest.findUnique({ where: { id: requestId } });
    assert.equal(published?.status, "ACTIVE");
    assert.ok(published?.publishedAt instanceof Date && published.publishedAt.getTime() <= Date.now());

    const publicListAfter = await browserFetch(publicBrowser.page, { path: "/api/wanted?limit=100" });
    const publicRowsAfter = Array.isArray(publicListAfter.body?.data) ? publicListAfter.body.data as Array<Record<string, unknown>> : [];
    assert.ok(publicRowsAfter.some((row) => row.id === requestId), "published request must appear in public feed");

    const publicMediaRead = await browserRedirectFetch(publicBrowser.context, `/api/media/${assetId}`);
    assert.equal(publicMediaRead.status, 302, "public media route must issue a signed redirect after moderation");
    assert.match(publicMediaRead.cacheControl ?? "", /private,\s*no-store/i);
    const publicImage = await loadImage(publicBrowser.page, `/api/media/${assetId}`);
    assert.ok(publicImage.width > 0 && publicImage.height > 0, "anonymous browser must render the published image");

    const replay = await browserFetch(buyerBrowser.page, {
      path: "/api/wanted",
      method: "POST",
      body: createBody,
    });
    assert.equal(replay.status, 200, `idempotent replay failed: ${JSON.stringify(replay.body)}`);
    assert.equal(replay.body?.id, requestId);
    assert.equal(replay.body?.idempotentReplay, true);

    for (let attempt = 0; attempt < 2; attempt++) {
      const retry = await browserFetch(buyerBrowser.page, {
        path: `/api/wanted/${requestId}/media`,
        method: "POST",
        body: {},
      });
      assert.equal(retry.status, 200, `media retry attempt ${attempt + 1} failed: ${JSON.stringify(retry.body)}`);
      assert.equal(retry.body?.attachedCount, 1);
      assert.equal(retry.body?.pendingCount, 0);
    }

    const finalImageCount = await prisma.buyRequestImage.count({ where: { buyRequestId: requestId } });
    assert.equal(finalImageCount, 1, "idempotent create/retry must not duplicate relational image rows");
    const finalAsset = await getAsset(assetId);
    assert.equal(finalAsset?.status, "ATTACHED");
    assert.equal(finalAsset?.entityId, requestId);

    console.log(JSON.stringify({
      result: "PASS",
      browser: "Chromium",
      database: "disposable PostgreSQL *_test",
      storage: "isolated Backblaze B2 bucket/prefix",
      checks: [
        "real Chromium WANTED wizard: WANTED + buy intent → canonical CATALOG machinery root → details step → private image file selection/upload",
        "authenticated private staging upload",
        "BuyRequest + relational image manifest persistence",
        "B2 sidecar attachment and owner-private rendering",
        "request.read reviewer queue and private image rendering",
        "pending request/image hidden from anonymous users",
        "moderation approval and published request visibility",
        "anonymous browser rendering after publication",
        "idempotent create replay and repeated media retry",
        "single canonical BuyRequestImage row after retries",
      ],
      requestId,
      assetId,
    }, null, 2));
  } finally {
    for (const context of contexts) await context.close().catch(() => {});
    await browser.close().catch(() => {});
    if (wizardAssetId) {
      const deleted = await deleteAsset(wizardAssetId, admin.id);
      if (!deleted.ok) throw new Error(`E2E cleanup could not delete WANTED wizard B2 asset ${wizardAssetId}: ${deleted.error ?? "unknown"}`);
    }
    if (assetId) {
      const deleted = await deleteAsset(assetId, admin.id);
      if (!deleted.ok) throw new Error(`E2E cleanup could not delete B2 asset ${assetId}: ${deleted.error ?? "unknown"}`);
    }
    if (requestId) {
      await prisma.buyRequest.deleteMany({ where: { id: requestId } });
    }
  }
}

main()
  .catch((error) => {
    console.error("[wanted-media-browser-e2e] FAIL", error instanceof Error ? error.stack ?? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
