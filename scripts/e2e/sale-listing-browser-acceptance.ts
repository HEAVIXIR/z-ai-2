/**
 * HEAVIX — isolated Chromium acceptance test for SALE listing creation.
 *
 * This is an initial Chromium acceptance harness against a local Next.js server
 * and disposable PostgreSQL database. It exercises Wizard Step 1 SALE selection,
 * then validates the remaining listing lifecycle through authenticated browser
 * API requests: B2 staging, listing persistence, asset attachment, idempotency,
 * quota accounting, moderation, and public visibility. Wizard Steps 2–8 are not
 * yet driven through their visible UI controls.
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
  goto(url: string, options?: { waitUntil?: string }): Promise<{ status(): number } | null>;
  waitForURL(url: string | RegExp | ((url: URL) => boolean), options?: { waitUntil?: string }): Promise<void>;
  click(selector: string): Promise<void>;
  evaluate<Arg, Result>(fn: ((arg: Arg) => Result | Promise<Result>) | string, arg: Arg): Promise<Awaited<Result>>;
  setInputFiles(selector: string, files: Array<{ name: string; mimeType: string; buffer: Buffer }>): Promise<void>;
};
type APIResponseLike = { status(): number; headers(): Promise<Record<string, string>> };
type ContextLike = {
  addCookies(cookies: Array<{ name: string; value: string; url: string; httpOnly: boolean; sameSite: "Lax" }>): Promise<void>;
  request: { get(url: string, options: { maxRedirects: number }): Promise<APIResponseLike> };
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
  await page.goto(`${baseUrl}/listings/new`, { waitUntil: "domcontentloaded" });
  const result = await page.evaluate<null, { ok: boolean; detail: string }>(`(async () => {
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
      if (!(typePayload.types || []).some(item => item.key === "SALE")) throw new Error("SALE transaction type is not configured");
      await waitFor(() => { const radio = document.querySelector('input[type="radio"][name="transactionType"][value="SALE"]'); return !!radio && !radio.disabled; }, "SALE transaction radio card");
      const saleRadio = document.querySelector('input[type="radio"][name="transactionType"][value="SALE"]');
      if (!saleRadio) throw new Error("SALE transaction radio input disappeared");
      saleRadio.click();
      await waitFor(() => saleRadio.checked, "selected SALE transaction radio");
      return { ok: true, detail: "SALE transaction type selected in wizard Step 1" };
    } catch (error) { return { ok: false, detail: error instanceof Error ? error.message : String(error) }; }
  })()`, null);
  return result;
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
  let cleanupAdminId: string | null = null;
  const runId = randomUUID();
  const listingTitle = `HEAVIX isolated SALE browser acceptance ${runId.slice(0, 8)}`;

  try {

  // ── Seed: SALE transaction type ──
  await prisma.transactionType.upsert({
    where: { key: "SALE" },
    update: { active: true },
    create: { key: "SALE", nameFa: "فروش", nameEn: "Sale", active: true, sortOrder: 1 },
  });

  const requireFromPlaywright = createRequire(path.join(playwrightRoot, "package.json"));
  const chromium = requireFromPlaywright("playwright").chromium as ChromiumLike;

  // ── Verify test fixtures exist ──
  const buyer = await prisma.user.findUnique({ where: { email: "test-fixture-buyer-1@heavix.local" } });
  const admin = await prisma.user.findUnique({ where: { mobile: adminMobile } });
  assert.ok(buyer && buyer.status === "ACTIVE", "active buyer fixture must exist (run seed-test-fixtures first)");
  assert.ok(admin && admin.status === "ACTIVE", "active CI admin fixture must exist");
  cleanupAdminId = admin.id;

  // ── Seed: country, province, city ──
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
  const city = await prisma.city.upsert({
    where: { provinceId_name: { provinceId: province.id, name: "HEAVIX Browser E2E City" } },
    update: {},
    create: { provinceId: province.id, name: "HEAVIX Browser E2E City", nameEn: "HEAVIX Browser E2E City" },
  });

  // ── Seed: 3-level CATALOG category hierarchy (root → child → leaf) ──
  const rootCategory = await prisma.category.upsert({
    where: { slug: "heavix-browser-e2e-machine" },
    update: { active: true, layer: "CATALOG", domain: "MACHINE", parentId: null, level: 0 },
    create: {
      name: "HEAVIX Browser E2E Machine",
      nameEn: "HEAVIX Browser E2E Machine",
      slug: "heavix-browser-e2e-machine",
      layer: "CATALOG",
      domain: "MACHINE",
      parentId: null,
      level: 0,
      active: true,
    },
  });
  const childCategory = await prisma.category.upsert({
    where: { slug: "heavix-browser-e2e-excavator-type" },
    update: { active: true, layer: "CATALOG", domain: "MACHINE", parentId: rootCategory.id, level: 1 },
    create: {
      name: "HEAVIX Browser E2E Excavator Type",
      nameEn: "HEAVIX Browser E2E Excavator Type",
      slug: "heavix-browser-e2e-excavator-type",
      layer: "CATALOG",
      domain: "MACHINE",
      parentId: rootCategory.id,
      level: 1,
      active: true,
    },
  });
  const leafCategory = await prisma.category.upsert({
    where: { slug: "heavix-browser-e2e-excavator" },
    update: { active: true, layer: "CATALOG", domain: "MACHINE", parentId: childCategory.id, level: 2 },
    create: {
      name: "HEAVIX Browser E2E Excavator",
      nameEn: "HEAVIX Browser E2E Excavator",
      slug: "heavix-browser-e2e-excavator",
      layer: "CATALOG",
      domain: "MACHINE",
      parentId: childCategory.id,
      level: 2,
      active: true,
    },
  });

  // ── Seed: optional attribute (non-required, so Step 4 can advance) ──
  const e2eAttribute = await prisma.attributeDefinition.upsert({
    where: { key: "heavix_browser_e2e_sale_note" },
    update: { name: "ویژگی آزمایشی SALE", nameEn: "Browser E2E SALE note", type: "TEXT", required: false, visibleOnDetail: true },
    create: {
      key: "heavix_browser_e2e_sale_note",
      name: "ویژگی آزمایشی SALE",
      nameEn: "Browser E2E SALE note",
      type: "TEXT",
      required: false,
      visibleOnDetail: true,
    },
  });
  await prisma.categoryAttribute.upsert({
    where: { categoryId_attributeId: { categoryId: leafCategory.id, attributeId: e2eAttribute.id } },
    update: { active: true, required: false, displayOrder: 0 },
    create: { categoryId: leafCategory.id, attributeId: e2eAttribute.id, active: true, required: false, displayOrder: 0 },
  });

  // ── Seed: BASIC subscription plan (for quota check) ──
  await prisma.subscriptionPlan.upsert({
    where: { code: "BASIC" },
    update: { active: true },
    create: {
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

    // ── 2. Verify staging policy is accessible ──
    const policy = await browserFetch(buyerBrowser.page, { path: "/api/media/staging" });
    assert.equal(policy.status, 200, "authenticated staging policy must be available");
    assert.ok(Number((policy.body?.policy as Record<string, unknown> | undefined)?.maxImages ?? 0) >= 1);

    // ── 3. Upload a real PNG to B2 via the staging API ──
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

    // ── 4. Create the SALE listing via the API ──
    const idempotencyKey = randomUUID();
    const createBody: Record<string, unknown> = {
      title: listingTitle,
      shortDesc: "Disposable browser acceptance fixture",
      description: "Disposable browser acceptance fixture; safe to remove after this run.",
      transactionType: "SALE",
      listingType: "SALE",
      categoryId: leafCategory.id,
      countryId: country.id,
      provinceId: province.id,
      cityId: city.id,
      condition: "USED",
      price: "8500000000",
      priceType: "NEGOTIABLE",
      images: [{ url: `/api/media/${assetId}` }],
      sellerName: "Browser E2E Seller",
      sellerPhone: "09120000001",
      featured: false,
      __idempotencyKey: idempotencyKey,
    };
    const created = await browserFetch(buyerBrowser.page, {
      path: "/api/listings",
      method: "POST",
      body: createBody,
      idempotencyKey,
    });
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

    // ── 11. Verify quota usage was recorded exactly once ──
    const quotaCount = await prisma.listingQuotaUsage.count({
      where: { sellerId: buyer.id, listingId },
    });
    assert.equal(quotaCount, 1, "exactly one quota usage record must exist for this listing");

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
        "real Chromium SALE wizard: Step 1 SALE transaction type selection",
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

    // Attempt every independent cleanup even when B2 or one DB delete fails.
    if (assetId && cleanupAdminId) {
      await attemptCleanup("B2 asset cleanup", async () => {
        const asset = await getAsset(assetId!);
        const deleted = asset?.status === "ATTACHED" && listingId
          ? await deleteAsset(assetId!, cleanupAdminId, {
              actorType: "ADMIN",
              policy: "LISTING_ADMIN",
              expectedEntityId: listingId,
            })
          : await deleteAsset(assetId!, cleanupAdminId);
        if (!deleted.ok) throw new Error(deleted.error ?? "unknown media deletion error");
      });
    }

    if (listingId) {
      await attemptCleanup("ListingImage cleanup", () => prisma.listingImage.deleteMany({ where: { listingId: listingId! } }));
      await attemptCleanup("quota usage cleanup", () => prisma.listingQuotaUsage.deleteMany({ where: { listingId: listingId! } }));
      await attemptCleanup("Listing cleanup", () => prisma.listing.deleteMany({ where: { id: listingId! } }));
    }
    if (createdSessionHashes.length > 0) {
      await attemptCleanup("session cleanup", () => prisma.session.deleteMany({ where: { token: { in: createdSessionHashes } } }));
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
