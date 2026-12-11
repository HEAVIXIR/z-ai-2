import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const playwrightInstallDir = process.env.PLAYWRIGHT_INSTALL_DIR;
if (!playwrightInstallDir) throw new Error("PLAYWRIGHT_INSTALL_DIR is required.");
const { chromium } = require(path.join(playwrightInstallDir, "playwright"));

const baseUrl = process.env.HEAVIX_PREVIEW_URL;
if (!baseUrl || !baseUrl.startsWith("https://integration-preview-readiness-workerd-2026-11-15-heavix-preview.heavixir.workers.dev")) {
  throw new Error("Refusing to test anything except the approved Integration Preview URL.");
}

const outputDir = process.env.ARTIFACT_DIR || "artifacts/listing-wizard-preview";
fs.mkdirSync(outputDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, javaScriptEnabled: false });
const errors = [];
const failedRequests = [];
const assetResponses = [];
page.on("pageerror", error => errors.push(`pageerror: ${error.message}`));
page.on("console", message => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});
page.on("requestfailed", request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText || "unknown" }));
page.on("response", response => {
  const url = response.url();
  if (url.includes("/_next/static/")) assetResponses.push({ status: response.status(), url });
});

const genericLoadingText = "در حال آماده‌سازی این بخش";
const assertPointerReaches = async (locator, label) => {
  await locator.scrollIntoViewIfNeeded();
  const hit = await locator.evaluate((button) => {
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const top = document.elementFromPoint(x, y);
    const header = document.querySelector("header");
    return {
      reachesButton: !!top && (top === button || button.contains(top)),
      topElement: top?.tagName ?? null,
      topClass: typeof top?.className === "string" ? top.className : null,
      headerPosition: header ? getComputedStyle(header).position : null,
      buttonRect: { x, y, width: rect.width, height: rect.height },
    };
  });
  if (!hit.reachesButton) throw new Error(`${label}: pointer hit-test is intercepted: ${JSON.stringify(hit)}`);
  if (hit.headerPosition === "fixed") throw new Error(`${label}: listing header is still fixed: ${JSON.stringify(hit)}`);
  return hit;
};
const assertNoGenericLoading = async (label) => {
  const visible = await page.getByText(genericLoadingText, { exact: false }).count();
  if (visible) throw new Error(`${label}: generic deferred component placeholder is still present (${visible}).`);
};

try {
  const target = new URL("/listings/new", baseUrl);
  target.searchParams.set("step", "2");
  target.searchParams.set("transactionType", "SALE");
  target.searchParams.set("wantedIntent", "SALE");
  // This synthetic marker is only for the read-only page GET: middleware checks
  // cookie presence, while the page itself only reads public taxonomy data.
  // No write API is called and no real user/session credential is used.
  await page.context().addCookies([{
    name: "heavix-user",
    value: "readonly-preview-browser-probe",
    url: baseUrl,
    httpOnly: true,
    sameSite: "Lax",
  }]);

  const response = await page.goto(target.toString(), { waitUntil: "domcontentloaded", timeout: 45000 });
  if (!response) throw new Error("Step 2 navigation returned no document response.");
  if (response.status() !== 200) throw new Error(`Step 2 document returned HTTP ${response.status()}.`);

  await page.waitForTimeout(1000);
  const pageStateBeforeAssertions = await page.evaluate(() => ({
    url: location.href,
    title: document.title,
    bodyText: document.body.innerText.slice(0, 4000),
    headings: Array.from(document.querySelectorAll("h1,h2,h3")).map(item => item.textContent?.trim()).filter(Boolean),
    categoryCount: document.querySelectorAll("a[data-category-name]").length,
    stylesheets: Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(item => item.href),
  }));
  if (!pageStateBeforeAssertions.bodyText.includes("دسته‌بندی موضوع آگهی")) {
    throw new Error("Step 2 heading is absent after the authenticated read-only page load: " + JSON.stringify(pageStateBeforeAssertions));
  }
  await page.waitForFunction(() => {
    const buttons = document.querySelectorAll("a[data-category-name]");
    return buttons.length > 0 && !document.body.innerText.includes("در حال بارگذاری دسته‌بندی‌ها");
  }, { timeout: 25000 });
  await assertNoGenericLoading("Direct Step 2 load");

  // Exercise the actual Step 2 category interaction, not merely button presence.
  const firstCategory = page.locator("a[data-category-name]").first();
  const firstCategoryName = await firstCategory.getAttribute("data-category-name");
  const rootHitTest = await assertPointerReaches(firstCategory, "Root category");
  if (!firstCategoryName) throw new Error("First category button has no accessible category name.");
  await firstCategory.click();
  await page.waitForURL(url => url.searchParams.has("categoryPath"), { timeout: 20000 });
  await page.waitForFunction((name) => {
    const button = Array.from(document.querySelectorAll("a[data-category-name]"))
      .find(item => item.getAttribute("data-category-name") === name);
    return button?.getAttribute("aria-current") === "step";
  }, firstCategoryName, { timeout: 8000 });
  await page.getByText("مسیر انتخاب‌شده:", { exact: false }).waitFor({ state: "visible", timeout: 8000 });
  const selectedRoot = await page.evaluate((name) => {
    const button = Array.from(document.querySelectorAll("a[data-category-name]"))
      .find(item => item.getAttribute("data-category-name") === name);
    return {
      name,
      pressed: button?.getAttribute("aria-current"),
      pathText: Array.from(document.querySelectorAll("div"))
        .map(item => item.innerText)
        .find(value => value.startsWith("مسیر انتخاب‌شده:")) ?? null,
      categoryCount: document.querySelectorAll("a[data-category-name]").length,
    };
  }, firstCategoryName);
  if (selectedRoot.pressed !== "step" || !selectedRoot.pathText?.includes(firstCategoryName)) {
    throw new Error("Step 2 category click did not update selection state: " + JSON.stringify(selectedRoot));
  }
  fs.writeFileSync(path.join(outputDir, "step-2-category-click.json"), JSON.stringify({ ...selectedRoot, hitTest: rootHitTest }, null, 2));

  // Walk the actual cascading picker until a terminal category is selected.
  // This catches the reported case where roots render but deeper options cannot be selected.
  const categoryLevels = [];
  const nextButton = page.getByRole("button", { name: "مرحله بعد" });
  for (let depth = 1; depth <= 6; depth++) {
    const sections = page.locator("main section").filter({ has: page.locator("a[data-category-id]") });
    const sectionCount = await sections.count();
    if (sectionCount <= depth) {
      if (!(await nextButton.isEnabled())) {
        throw new Error(`Category path stopped at depth ${depth} without enabling Step 2 continuation.`);
      }
      break;
    }
    const currentSection = sections.nth(depth);
    const option = currentSection.locator("a[data-category-id]").first();
    await option.waitFor({ state: "visible", timeout: 8000 });
    const nestedHitTest = await assertPointerReaches(option, `Nested category depth ${depth + 1}`);
    const optionName = await option.getAttribute("data-category-name");
    const optionId = await option.getAttribute("data-category-id");
    if (!optionName || !optionId) throw new Error(`Category at depth ${depth} is missing its identity.`);
    await option.click();
    await page.waitForURL(url => url.searchParams.has("categoryPath"), { timeout: 20000 });
    await page.waitForFunction(({ id, name }) => {
      const button = Array.from(document.querySelectorAll("a[data-category-id]"))
        .find(item => item.getAttribute("data-category-id") === id && item.getAttribute("data-category-name") === name);
      return button?.getAttribute("aria-current") === "step";
    }, { id: optionId, name: optionName }, { timeout: 8000 });
    await page.waitForFunction(() => !document.body.innerText.includes("در حال دریافت سطح بعدی…"), { timeout: 15000 });
    categoryLevels.push({ depth: depth + 1, id: optionId, name: optionName, selected: true, hitTest: nestedHitTest });
    const updatedSectionCount = await page.locator("main section").filter({ has: page.locator("a[data-category-id]") }).count();
    if (updatedSectionCount <= depth) {
      if (!(await nextButton.isEnabled())) {
        throw new Error(`Terminal category "${optionName}" was clicked but Step 2 continuation stayed disabled.`);
      }
      break;
    }
  }
  if (!(await nextButton.isEnabled())) {
    throw new Error("No terminal category selection enabled the Step 2 Next button: " + JSON.stringify(categoryLevels));
  }
  fs.writeFileSync(path.join(outputDir, "step-2-category-cascade.json"), JSON.stringify({ root: selectedRoot, levels: categoryLevels, nextEnabled: true }, null, 2));

  // Repeat category selection with touch input on a narrow mobile viewport.
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    javaScriptEnabled: false,
  });
  await mobileContext.addCookies([{
    name: "heavix-user",
    value: "readonly-preview-browser-probe",
    url: baseUrl,
    httpOnly: true,
    sameSite: "Lax",
  }]);
  const mobilePage = await mobileContext.newPage();
  const mobileErrors = [];
  mobilePage.on("pageerror", error => mobileErrors.push(error.message));
  mobilePage.on("console", message => {
    if (message.type() === "error") mobileErrors.push(message.text());
  });
  await mobilePage.goto(target.toString(), { waitUntil: "domcontentloaded", timeout: 45000 });
  await mobilePage.waitForFunction(() =>
    document.querySelectorAll("a[data-category-name]").length > 0 &&
    !document.body.innerText.includes("در حال بارگذاری دسته‌بندی‌ها"),
    null,
    { timeout: 25000 },
  );
  const mobileRoot = mobilePage.locator("a[data-category-name]").first();
  const mobileRootName = await mobileRoot.getAttribute("data-category-name");
  await mobileRoot.scrollIntoViewIfNeeded();
  await mobileRoot.tap();
  await mobilePage.waitForURL(url => url.searchParams.has("categoryPath"), { timeout: 20000 });
  await mobilePage.waitForFunction(name => {
    const button = Array.from(document.querySelectorAll("a[data-category-name]"))
      .find(item => item.getAttribute("data-category-name") === name);
    return button?.getAttribute("aria-current") === "step";
  }, mobileRootName, { timeout: 8000 });
  const mobileChild = mobilePage.locator("a[data-category-id]").first();
  const mobileChildName = await mobileChild.getAttribute("data-category-name");
  await mobileChild.scrollIntoViewIfNeeded();
  await mobileChild.tap();
  await mobilePage.waitForURL(url => url.searchParams.has("categoryPath"), { timeout: 20000 });
  await mobilePage.waitForFunction(name => {
    const button = Array.from(document.querySelectorAll("a[data-category-id]"))
      .find(item => item.getAttribute("data-category-name") === name);
    return button?.getAttribute("aria-current") === "step";
  }, mobileChildName, { timeout: 8000 });
  const mobileReport = { viewport: mobilePage.viewportSize(), root: mobileRootName, rootSelected: true, child: mobileChildName, childSelected: true, errors: mobileErrors };
  fs.writeFileSync(path.join(outputDir, "mobile-category-tap.json"), JSON.stringify(mobileReport, null, 2));
  if (mobileErrors.length) throw new Error("Mobile category tap reported browser errors: " + mobileErrors.join(" | "));
  await mobileContext.close();

  const state = await page.evaluate(() => {
    const heading = Array.from(document.querySelectorAll("h1,h2,h3")).find(el => (el.textContent || "").includes("ثبت آگهی"));
    const categories = Array.from(document.querySelectorAll("a[data-category-name]")).map(el => ({
      name: el.getAttribute("data-category-name"),
      visible: !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length),
    }));
    const body = getComputedStyle(document.body);
    const root = getComputedStyle(document.documentElement);
    const main = document.querySelector("main");
    return {
      title: document.title,
      bodyText: document.body.innerText.slice(0, 5000),
      bodyBackground: body.backgroundColor,
      bodyColor: body.color,
      rootBackground: root.backgroundColor,
      mainVisible: !!main && !!(main.offsetWidth || main.offsetHeight || main.getClientRects().length),
      headingVisible: !!heading && !!(heading.offsetWidth || heading.offsetHeight || heading.getClientRects().length),
      categoryCount: categories.length,
      visibleCategoryCount: categories.filter(item => item.visible).length,
      categories: categories.slice(0, 20),
      stylesheets: Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(link => link.href),
      scripts: Array.from(document.querySelectorAll("script[src]")).map(script => script.src).filter(Boolean),
      loadingVisible: document.body.innerText.includes("در حال بارگذاری دسته‌بندی‌ها"),
      genericDeferredLoadingVisible: document.body.innerText.includes("در حال آماده‌سازی این بخش"),
    };
  });

  await page.screenshot({ path: path.join(outputDir, "listing-step-2.png"), fullPage: true });

  // Exercise the real Step 1 -> Step 2 native GET navigation as well.
  await page.goto(new URL("/listings/new", baseUrl).toString(), { waitUntil: "domcontentloaded", timeout: 45000 });
  const saleRadio = page.locator('input[name="transactionType"][value="SALE"]');
  await saleRadio.waitFor({ state: "attached", timeout: 20000 });
  await page.locator("label").filter({ has: saleRadio }).click();
  await page.waitForFunction(() => document.querySelector('input[name="transactionType"][value="SALE"]')?.checked === true, null, { timeout: 5000 });
  await page.getByRole("button", { name: "مرحله بعد" }).click();
  await page.waitForURL(url => url.pathname === "/listings/new" && url.searchParams.get("step") === "2", { timeout: 25000 });
  await page.getByRole("heading", { name: "دسته‌بندی موضوع آگهی" }).waitFor({ state: "visible", timeout: 20000 });
  await page.waitForFunction(() => document.querySelectorAll("a[data-category-name]").length > 0 && !document.body.innerText.includes("در حال بارگذاری دسته‌بندی‌ها"), null, { timeout: 25000 });
  await assertNoGenericLoading("Step 1 to Step 2 navigation");
  const flow = await page.evaluate(() => ({
    url: location.href,
    categoryCount: document.querySelectorAll("a[data-category-name]").length,
    visibleCategoryCount: Array.from(document.querySelectorAll("a[data-category-name]")).filter(item => !!(item.offsetWidth || item.offsetHeight || item.getClientRects().length)).length,
    loadingVisible: document.body.innerText.includes("در حال بارگذاری دسته‌بندی‌ها"),
    genericDeferredLoadingVisible: document.body.innerText.includes("در حال آماده‌سازی این بخش"),
  }));
  if (flow.categoryCount === 0 || flow.visibleCategoryCount === 0 || flow.loadingVisible || flow.genericDeferredLoadingVisible) {
    throw new Error("Native Step 1 to Step 2 navigation did not render categories immediately: " + JSON.stringify(flow));
  }
  fs.writeFileSync(path.join(outputDir, "step-1-to-step-2-flow.json"), JSON.stringify(flow, null, 2));
  await page.screenshot({ path: path.join(outputDir, "listing-step-1-to-step-2.png"), fullPage: true });

  const cssFailures = assetResponses.filter(item => item.status >= 400 && item.url.includes(".css"));
  const jsFailures = assetResponses.filter(item => item.status >= 400 && item.url.includes(".js"));
  const report = { url: target.toString(), documentStatus: response.status(), state, assetResponses, cssFailures, jsFailures, errors, failedRequests };
  fs.writeFileSync(path.join(outputDir, "report.json"), JSON.stringify(report, null, 2));

  if (!state.mainVisible || !state.headingVisible) throw new Error("Step 2 main content is not visible.");
  if (state.categoryCount === 0 || state.visibleCategoryCount === 0) throw new Error("Step 2 taxonomy buttons did not render visibly.");
  if (state.loadingVisible || state.genericDeferredLoadingVisible) throw new Error("Step 2 is still stuck on a loading placeholder.");
  if (cssFailures.length || jsFailures.length) throw new Error("One or more Next.js CSS/JS assets returned an HTTP error.");
  if (errors.length) throw new Error("Browser reported runtime/console errors: " + errors.join(" | "));
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  await page.screenshot({ path: path.join(outputDir, "listing-step-2-failure.png"), fullPage: true }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}

// Re-run acceptance against the Integration Preview deployment for the latest merged commit.
