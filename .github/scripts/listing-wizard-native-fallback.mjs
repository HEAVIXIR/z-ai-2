import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const installDir = process.env.PLAYWRIGHT_INSTALL_DIR;
if (!installDir) throw new Error("PLAYWRIGHT_INSTALL_DIR is required.");
const { chromium } = require(path.join(installDir, "playwright"));
const baseUrl = process.env.HEAVIX_PREVIEW_URL;
if (!baseUrl) throw new Error("HEAVIX_PREVIEW_URL is required.");
const testIdentifier = process.env.HEAVIX_E2E_IDENTIFIER?.trim();
const testPassword = process.env.HEAVIX_E2E_PASSWORD;
if (!testIdentifier || !testPassword) {
  throw new Error("Authenticated Preview acceptance requires HEAVIX_E2E_IDENTIFIER and HEAVIX_E2E_PASSWORD GitHub Environment secrets.");
}

const preview = new URL(baseUrl);
const stableHost = "heavix-preview.heavixir.workers.dev";
const branchHostPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*-heavix-preview\.heavixir\.workers\.dev$/;
if (preview.protocol !== "https:" || (preview.hostname !== stableHost && !branchHostPattern.test(preview.hostname))) {
  throw new Error("Refusing to test outside the approved HEAVIX Preview Worker host.");
}

const browser = await chromium.launch({ headless: true });
const errors = [];
try {
  // Step 1 must render from SSR data/seed without a multi-second client waterfall.
  // Keep a 20s hard timeout for diagnostics, but enforce a 5s readiness budget.
  const step1Context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const step1Page = await step1Context.newPage();
  const loginUrl = new URL("/login", baseUrl);
  loginUrl.searchParams.set("redirect", "/listings/new?step=1");
  const loginResponse = await step1Page.goto(loginUrl.toString(), { waitUntil: "domcontentloaded", timeout: 30000 });
  if (!loginResponse || loginResponse.status() !== 200) {
    throw new Error(`Preview login page did not render: HTTP ${loginResponse?.status() ?? "no response"}`);
  }
  await step1Page.locator('input[name="identifier"]').fill(testIdentifier);
  await step1Page.locator('input[name="password"]').fill(testPassword);
  await step1Page.getByRole("button", { name: "ورود" }).click();
  await step1Page.waitForURL((url) =>
    url.hostname === preview.hostname
      && url.pathname === "/listings/new"
      && url.searchParams.get("step") === "1",
    { timeout: 30000 },
  );
  const authenticatedCookies = await step1Context.cookies(baseUrl);
  if (!authenticatedCookies.some((cookie) => cookie.name === "heavix-user" && cookie.value.length > 0)) {
    throw new Error("Preview login returned to the listing route without the canonical heavix-user session cookie.");
  }

  const step1Errors = [];
  let transactionTypesApiStatus = null;
  step1Page.on("pageerror", (error) => step1Errors.push(error.message));
  step1Page.on("console", (message) => {
    if (message.type() === "error") step1Errors.push(message.text());
  });
  step1Page.on("response", (response) => {
    try {
      if (new URL(response.url()).pathname === "/api/transaction-types") {
        transactionTypesApiStatus = response.status();
      }
    } catch {
      // Ignore non-URL browser responses.
    }
  });

  const step1Target = new URL("/listings/new", baseUrl);
  step1Target.searchParams.set("step", "1");
  const step1StartedAt = Date.now();
  const step1Response = await step1Page.goto(step1Target.toString(), {
    waitUntil: "domcontentloaded",
    timeout: 30000,
  });
  if (!step1Response || step1Response.status() !== 200) {
    throw new Error(`Listing Step 1 did not render: HTTP ${step1Response?.status() ?? "no response"}`);
  }

  const hydratedPicker = step1Page.locator('[data-transaction-type-picker-hydrated="true"]');
  try {
    await hydratedPicker.waitFor({ state: "visible", timeout: 20000 });
  } catch {
    const bodyText = (await step1Page.locator("body").innerText()).slice(0, 1800);
    throw new Error("Step 1 transaction types did not become ready within 20s: " + JSON.stringify({
      finalUrl: step1Page.url(),
      transactionTypesApiStatus,
      bodyText,
    }));
  }

  const transactionInputs = step1Page.locator('input[name="transactionType"]');
  const transactionTypeCount = await transactionInputs.count();
  const transactionTypes = await transactionInputs.evaluateAll((elements) => elements.map((element) => element.value));
  const canonicalTransactionTypes = ["SALE", "RENT", "WANTED", "QUOTE", "AUCTION", "SERVICE_REQUEST", "SERVICE_OFFER"];
  const missingRequiredTypes = canonicalTransactionTypes.filter((type) => !transactionTypes.includes(type));
  const transactionTypeError = await step1Page.getByText(
    "دریافت فهرست نوع معامله در حال حاضر ممکن نیست",
    { exact: false },
  ).count();
  const step1ElapsedMs = Date.now() - step1StartedAt;
  const step1ReadyBudgetMs = 5_000;
  if (step1ElapsedMs > step1ReadyBudgetMs) {
    throw new Error("Step 1 exceeded the 5s transaction-picker readiness budget: " + JSON.stringify({
      transactionTypeCount,
      transactionTypes,
      transactionTypesApiStatus,
      step1ElapsedMs,
      step1ReadyBudgetMs,
      browserErrors: step1Errors,
    }));
  }
  if (new Set(transactionTypes).size < canonicalTransactionTypes.length || missingRequiredTypes.length || transactionTypeError > 0 || step1Errors.length > 0) {
    throw new Error("Step 1 transaction types are incomplete: " + JSON.stringify({
      transactionTypeCount,
      transactionTypes,
      missingRequiredTypes,
      transactionTypeError,
      transactionTypesApiStatus,
      step1ElapsedMs,
      browserErrors: step1Errors,
    }));
  }
  const step1Report = {
    status: step1Response.status(),
    transactionTypeCount,
    transactionTypes,
    transactionTypesApiStatus,
    elapsedMs: step1ElapsedMs,
    readyWithin5Seconds: true,
    browserErrors: step1Errors,
  };
  // Preserve the authenticated session for the no-JavaScript Step 2 check.
  await step1Context.close();

  // Step 2 must retain native category links without JavaScript.
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    javaScriptEnabled: false,
  });
  await context.addCookies(authenticatedCookies);
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  const target = new URL("/listings/new", baseUrl);
  target.searchParams.set("step", "2");
  target.searchParams.set("transactionType", "SALE");

  let response = null;
  let pickerReady = false;
  let lastNavigationError = null;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      response = await page.goto(target.toString(), { waitUntil: "domcontentloaded", timeout: 15000 });
      const status = response?.status() ?? 0;
      if ([400, 401, 403, 410].includes(status)) {
        throw new Error(`Integration Preview returned non-retryable HTTP ${status} for ${target.pathname}.`);
      }
      if (status === 200 && await page.getByTestId("category-picker").count()) {
        pickerReady = await page.getByTestId("category-picker").getAttribute("data-native-fallback") === "enabled";
        if (pickerReady) break;
      } else {
        lastNavigationError = `Preview not ready (HTTP ${status || "no response"}).`;
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes("non-retryable HTTP")) throw error;
      lastNavigationError = error instanceof Error ? error.message : String(error);
    }
    await page.waitForTimeout(5000);
  }
  if (!response || response.status() !== 200 || !pickerReady) {
    throw new Error("Native category fallback did not appear on the branch Preview within approximately 7 minutes."
      + (lastNavigationError ? ` Last navigation error: ${lastNavigationError}` : ""));
  }

  const picker = page.getByTestId("category-picker");
  const next = page.getByRole("button", { name: "مرحله بعد" });
  const selected = [];
  for (let depth = 0; depth < 6; depth += 1) {
    if (await next.isEnabled()) break;
    const sections = picker.locator(":scope > section");
    const sectionCount = await sections.count();
    const targetSection = sections.nth(Math.max(0, sectionCount - 1));
    const option = targetSection.locator("a[data-category-id]").first();
    await option.waitFor({ state: "visible", timeout: 20000 });
    const name = await option.getAttribute("data-category-name");
    const id = await option.getAttribute("data-category-id");
    const href = await option.getAttribute("href");
    if (!name || !id || !href) throw new Error("A native category link is missing its stable identity or href.");

    const nativeHref = new URL(href, baseUrl);
    const expectedPath = [...selected.map((item) => item.id), id].join(",");
    if (nativeHref.searchParams.get("transactionType") !== "SALE"
        || nativeHref.searchParams.has("wantedIntent")
        || nativeHref.searchParams.get("selectCategoryPath") !== expectedPath) {
      throw new Error("Native category href did not preserve transaction type and selected path, or included an irrelevant WANTED intent: " + JSON.stringify({
        href,
        transactionType: nativeHref.searchParams.get("transactionType"),
        wantedIntent: nativeHref.searchParams.get("wantedIntent"),
        selectCategoryPath: nativeHref.searchParams.get("selectCategoryPath"),
        expectedPath,
      }));
    }

    await option.click();
    await page.waitForURL((url) =>
      url.searchParams.get("selectCategoryPath") === expectedPath
        && url.searchParams.get("transactionType") === "SALE"
        && !url.searchParams.has("wantedIntent"),
      { timeout: 30000 },
    );

    const restoredPicker = page.getByTestId("category-picker");
    if (await restoredPicker.getAttribute("data-native-fallback") !== "enabled") {
      throw new Error("The native fallback marker was not restored after navigation.");
    }
    const chosen = restoredPicker.locator(`a[data-category-id="${id}"]`);
    await chosen.waitFor({ state: "visible", timeout: 15000 });
    if (await chosen.getAttribute("aria-pressed") !== "true") {
      throw new Error(`Native fallback did not restore selection for "${name}".`);
    }
    await restoredPicker.getByText("مسیر انتخاب‌شده:", { exact: false }).waitFor({ state: "visible", timeout: 10000 });
    selected.push({ depth: depth + 1, id, name, restored: true });
    if (await next.isEnabled()) break;
  }

  if (!(await next.isEnabled())) {
    throw new Error("A terminal category was not reached; Step 2 Next remains disabled: " + JSON.stringify(selected));
  }
  await next.click();
  await page.waitForURL((url) => url.searchParams.get("step") === "3", { timeout: 30000 });
  if (new URL(page.url()).searchParams.has("wantedIntent")) {
    throw new Error("SALE Step 3 unexpectedly retained a WANTED-only intent parameter.");
  }
  await page.getByText("اطلاعات پایه", { exact: true }).first().waitFor({ state: "visible", timeout: 15000 });
  if (errors.length) throw new Error("Browser errors with JavaScript disabled: " + errors.join(" | "));

  const report = {
    step1: step1Report,
    step2: {
      javascriptEnabled: false,
      url: page.url(),
      selectedPath: selected,
      nextEnabled: true,
      step3Reached: true,
      step3OmitsIrrelevantWantedIntent: true,
      nativeHrefPreservedTransactionType: true,
      nativeHrefOmitsIrrelevantWantedIntent: true,
      nativeNavigation: true,
      browserErrors: errors,
    },
  };
  fs.mkdirSync("artifacts/listing-wizard-native-fallback", { recursive: true });
  fs.writeFileSync("artifacts/listing-wizard-native-fallback/report.json", JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
}
