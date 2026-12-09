import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const installDir = process.env.PLAYWRIGHT_INSTALL_DIR;
if (!installDir) throw new Error("PLAYWRIGHT_INSTALL_DIR is required.");
const { chromium } = require(path.join(installDir, "playwright"));
const baseUrl = process.env.HEAVIX_PREVIEW_URL;
if (baseUrl !== "https://heavix-preview.heavixir.workers.dev") {
  throw new Error("Refusing to test outside the approved stable Integration Preview Worker.");
}

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  javaScriptEnabled: false,
});
await context.addCookies([{
  name: "heavix-user",
  value: "readonly-preview-browser-probe",
  url: baseUrl,
  httpOnly: true,
  sameSite: "Lax",
}]);
const page = await context.newPage();
const errors = [];
page.on("pageerror", error => errors.push(error.message));
page.on("console", message => {
  if (message.type() === "error") errors.push(message.text());
});

const target = new URL("/listings/new", baseUrl);
target.searchParams.set("step", "2");
target.searchParams.set("transactionType", "WANTED");
target.searchParams.set("wantedIntent", "BUY");

try {
  let response = null;
  let pickerReady = false;
  let lastNavigationError = null;
  // This workflow runs after the Integration Preview deployment completes.
  // Keep retries short so a stale/unavailable Preview fails quickly.
  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      response = await page.goto(target.toString(), { waitUntil: "domcontentloaded", timeout: 15000 });
      if (response && response.status() >= 400 && response.status() < 500) {
        throw new Error(`Integration Preview returned HTTP ${response.status()} for ${target.pathname}.`);
      }
      if (response?.status() === 200 && await page.getByTestId("category-picker").count()) {
        pickerReady = await page.getByTestId("category-picker").getAttribute("data-native-fallback") === "enabled";
        if (pickerReady) break;
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes("returned HTTP 4")) throw error;
      lastNavigationError = error instanceof Error ? error.message : String(error);
    }
    await page.waitForTimeout(3000);
  }
  if (!response || response.status() !== 200 || !pickerReady) {
    throw new Error("Native category fallback did not appear on the deployed Integration Preview within 90 seconds."
      + (lastNavigationError ? ` Last navigation error: ${lastNavigationError}` : ""));
  }

  const picker = page.getByTestId("category-picker");
  const option = picker.locator("a[data-category-id]").first();
  await option.waitFor({ state: "visible", timeout: 10000 });
  const name = await option.getAttribute("data-category-name");
  const id = await option.getAttribute("data-category-id");
  const href = await option.getAttribute("href");
  if (!name || !id || !href) throw new Error("A native category link is missing its stable identity or href.");

  const nativeHref = new URL(href, baseUrl);
  const expectedPath = id;
  if (nativeHref.searchParams.get("transactionType") !== "WANTED"
      || nativeHref.searchParams.get("wantedIntent") !== "BUY"
      || nativeHref.searchParams.get("selectCategoryPath") !== expectedPath) {
    throw new Error("Native category href did not preserve transaction type, intent, and selected path.");
  }

  await option.click();
  await page.waitForURL(url =>
    url.searchParams.get("selectCategoryPath") === expectedPath
      && url.searchParams.get("transactionType") === "WANTED"
      && url.searchParams.get("wantedIntent") === "BUY",
    { timeout: 15000 },
  );

  const restoredPicker = page.getByTestId("category-picker");
  if (await restoredPicker.getAttribute("data-native-fallback") !== "enabled") {
    throw new Error("The native fallback marker was not restored after navigation.");
  }
  const selected = restoredPicker.locator(`a[data-category-id="${id}"]`);
  await selected.waitFor({ state: "visible", timeout: 10000 });
  if (await selected.getAttribute("aria-pressed") !== "true") {
    throw new Error(`Native fallback did not restore selection for "${name}".`);
  }
  await restoredPicker.getByText("مسیر انتخاب‌شده:", { exact: false }).waitFor({ state: "visible", timeout: 10000 });
  if (errors.length) throw new Error("Browser errors with JavaScript disabled: " + errors.join(" | "));

  const report = {
    javascriptEnabled: false,
    url: page.url(),
    selectedPath: [{ id, name, restored: true }],
    nativeHrefPreservedTransactionType: true,
    nativeHrefPreservedWantedIntent: true,
    nativeNavigation: true,
    browserErrors: errors,
  };
  fs.mkdirSync("artifacts/listing-wizard-native-fallback", { recursive: true });
  fs.writeFileSync("artifacts/listing-wizard-native-fallback/report.json", JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
}
} finally {
  await browser.close();
}
