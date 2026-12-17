import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const installDir = process.env.PLAYWRIGHT_INSTALL_DIR;
if (!installDir) throw new Error("PLAYWRIGHT_INSTALL_DIR is required.");
const { chromium } = require(path.join(installDir, "playwright"));
const baseUrl = process.env.HEAVIX_PREVIEW_URL;
if (baseUrl !== "https://integration-preview-readiness-workerd-2026-11-15-heavix-preview.heavixir.workers.dev") {
  throw new Error("Refusing to test outside the approved Integration Preview.");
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
target.searchParams.set("transactionType", "SALE");
target.searchParams.set("wantedIntent", "SALE");

try {
  let response = null;
  let pickerReady = false;
  // Integration deployment follows the branch push; wait for its unique
  // fallback marker instead of racing the Cloudflare Preview deployment.
  for (let attempt = 0; attempt < 36; attempt += 1) {
    response = await page.goto(target.toString(), { waitUntil: "domcontentloaded", timeout: 45000 });
    if (response?.status() === 200 && await page.getByTestId("category-picker").count()) {
      pickerReady = await page.getByTestId("category-picker").getAttribute("data-native-fallback") === "enabled";
      if (pickerReady) break;
    }
    await page.waitForTimeout(10000);
  }
  if (!response || response.status() !== 200 || !pickerReady) {
    throw new Error("The new native category fallback did not appear on Integration Preview within six minutes.");
  }

  const picker = page.getByTestId("category-picker");
  const next = page.getByRole("button", { name: "مرحله بعد" });
  const selected = [];
  for (let depth = 0; depth < 6; depth += 1) {
    if (await next.isEnabled()) break;
    const sections = picker.locator(":scope > section");
    const sectionCount = await sections.count();
    const targetSection = sections.nth(Math.max(0, sectionCount - 1));
    const option = targetSection.locator("button[data-category-id]").first();
    await option.waitFor({ state: "visible", timeout: 20000 });
    const name = await option.getAttribute("data-category-name");
    const id = await option.getAttribute("data-category-id");
    if (!name || !id) throw new Error("A category option is missing its stable identity.");
    const expectedPath = [...selected.map((item) => item.id), id].join(",");
    await option.click();
    await page.waitForURL(url => url.searchParams.get("selectCategoryPath") === expectedPath, { timeout: 30000 });
    const chosen = picker.locator(`button[data-category-id="${id}"]`);
    await chosen.waitFor({ state: "visible", timeout: 15000 });
    if (await chosen.getAttribute("aria-pressed") !== "true") {
      throw new Error(`Native fallback did not restore selection for "${name}".`);
    }
    await picker.getByText("مسیر انتخاب‌شده:", { exact: false }).waitFor({ state: "visible", timeout: 10000 });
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
    url: page.url(),
    selectedPath: selected,
    nextEnabled: true,
    step3Reached: true,
    browserErrors: errors,
  };
  fs.mkdirSync("artifacts/listing-wizard-native-fallback", { recursive: true });
  fs.writeFileSync("artifacts/listing-wizard-native-fallback/report.json", JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
} finally {
  await browser.close();
}
