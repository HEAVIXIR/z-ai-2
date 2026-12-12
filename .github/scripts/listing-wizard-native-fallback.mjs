import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const installDir = process.env.PLAYWRIGHT_INSTALL_DIR;
if (!installDir) throw new Error("PLAYWRIGHT_INSTALL_DIR is required.");
const { chromium } = require(path.join(installDir, "playwright"));
const baseUrl = process.env.HEAVIX_PREVIEW_URL;
if (!baseUrl) throw new Error("HEAVIX_PREVIEW_URL is required.");

const preview = new URL(baseUrl);
const stableHost = "heavix-preview.heavixir.workers.dev";
const branchHostPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*-heavix-preview\.heavixir\.workers\.dev$/;
if (preview.protocol !== "https:" || (preview.hostname !== stableHost && !branchHostPattern.test(preview.hostname))) {
  throw new Error("Refusing to test outside the approved HEAVIX Preview Worker host.");
}
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  javaScriptEnabled: false,
});
// This is a UI-only probe. The listing page middleware requires a non-empty
// user cookie to render; no authenticated API, mutation, or account data is used.
await context.addCookies([{
  name: "heavix-user",
  value: "listing-wizard-acceptance-probe",
  url: baseUrl,
  httpOnly: true,
  secure: true,
  sameSite: "Lax",
}]);
const page = await context.newPage();
const errors = [];
page.on("pageerror", error => errors.push(error.message));
page.on("console", message => {
  if (message.type() === "error") errors.push(message.text());
});

// Step 1 must render its transaction options from server data even with
// JavaScript disabled; a loading shell here is the original multi-minute blocker.
try {
const step1Target = new URL("/listings/new", baseUrl);
step1Target.searchParams.set("step", "1");
const step1Response = await page.goto(step1Target.toString(), { waitUntil: "domcontentloaded", timeout: 30000 });
if (!step1Response || step1Response.status() !== 200) {
  throw new Error(`Listing Step 1 did not render: HTTP ${step1Response?.status() ?? "no response"}`);
}
const transactionInputs = page.locator('input[name="transactionType"]');
const transactionTypeCount = await transactionInputs.count();
const transactionTypes = await transactionInputs.evaluateAll((elements) => elements.map((element) => element.value));
const missingRequiredTypes = ["SALE", "RENT", "WANTED"].filter((type) => !transactionTypes.includes(type));
const pickerMarker = page.locator("[data-transaction-type-picker-hydrated]");
const pickerHydration = await pickerMarker.getAttribute("data-transaction-type-picker-hydrated");
const transactionTypeError = await page.getByText("دریافت فهرست نوع معامله در حال حاضر ممکن نیست", { exact: false }).count();
if (transactionTypeCount < 7 || missingRequiredTypes.length || pickerHydration !== "false" || transactionTypeError > 0) {
  throw new Error("Server-rendered Step 1 transaction types are incomplete: " + JSON.stringify({
    transactionTypeCount, transactionTypes, missingRequiredTypes, pickerHydration, transactionTypeError,
  }));
}
const step1Report = {
  status: step1Response.status(),
  transactionTypeCount,
  transactionTypes,
  serverRenderedWithoutJavaScript: true,
};

const target = new URL("/listings/new", baseUrl);
target.searchParams.set("step", "2");
target.searchParams.set("transactionType", "SALE");
target.searchParams.set("wantedIntent", "SALE");

  let response = null;
  let pickerReady = false;
  let lastNavigationError = null;
  // Cloudflare Worker Preview builds can take several minutes. Poll the exact
  // branch preview rather than failing before the deployment is ready.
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
        || nativeHref.searchParams.get("wantedIntent") !== "SALE"
        || nativeHref.searchParams.get("selectCategoryPath") !== expectedPath) {
      throw new Error("Native category href did not preserve transaction type, intent, and selected path.");
    }

    await option.click();
    await page.waitForURL(url =>
      url.searchParams.get("selectCategoryPath") === expectedPath
        && url.searchParams.get("transactionType") === "SALE"
        && url.searchParams.get("wantedIntent") === "SALE",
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
  await page.waitForURL(url => url.searchParams.get("step") === "3", { timeout: 30000 });
  await page.getByText("اطلاعات پایه", { exact: true }).first().waitFor({ state: "visible", timeout: 15000 });
  if (errors.length) throw new Error("Browser errors with JavaScript disabled: " + errors.join(" | "));

  const report = {
    javascriptEnabled: false,
    step1: step1Report,
    url: page.url(),
    selectedPath: selected,
    nextEnabled: true,
    step3Reached: true,
    nativeHrefPreservedTransactionType: true,
    nativeHrefPreservedWantedIntent: true,
    nativeNavigation: true,
    browserErrors: errors,
  };
  fs.mkdirSync("artifacts/listing-wizard-native-fallback", { recursive: true });
  fs.writeFileSync("artifacts/listing-wizard-native-fallback/report.json", JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
}
