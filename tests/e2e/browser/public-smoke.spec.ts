import { expect, test } from "@playwright/test";

const publicRoutes = ["/", "/community", "/listings", "/rentals", "/brands", "/store", "/login"];

test.describe("HEAVIX current Integration browser smoke", () => {
  for (const route of publicRoutes) {
    test(route + " renders as a Persian RTL page", async ({ page }) => {
      const pageErrors: string[] = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));
      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      if (!response) throw new Error("No document response for " + route);
      expect(response.status(), "HTTP status for " + route).toBe(200);
      await expect(page.locator("body")).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", "fa");
      await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
      expect(pageErrors, "Uncaught browser errors on " + route).toEqual([]);
    });
  }

  test("homepage does not introduce horizontal overflow at the active viewport", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const dimensions = await page.evaluate(() => ({
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
    }));
    expect(dimensions.documentWidth, "homepage must not overflow horizontally")
      .toBeLessThanOrEqual(dimensions.viewportWidth + 1);
  });

  test("desktop primary navigation follows the canonical public menu and is keyboard accessible", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium-desktop-1280", "Desktop navigation only.");
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const navigation = page.getByRole("navigation", { name: "منوی اصلی" });
    const listingsLink = navigation.getByRole("link", { name: "آگهی‌ها" });
    await expect(listingsLink).toBeVisible();
    await expect(listingsLink).toHaveAttribute("href", "/listings");
    await listingsLink.focus();
    await expect(listingsLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\\/listings\\/?$/);
  });

  test("mobile menu opens from the keyboard", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium-mobile-320", "Mobile navigation only.");
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const menuButton = page.getByRole("button", { name: "منو" });
    await menuButton.focus();
    await page.keyboard.press("Enter");
    const rentalLinks = page.getByRole("link", { name: "اجاره" });
    await expect(rentalLinks.last()).toBeVisible();
  });

  test("login and registration fields expose accessible names without submitting data", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium-mobile-320", "Form accessibility smoke runs once.");
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("textbox", { name: "موبایل / ایمیل" })).toBeVisible();
    await expect(page.getByLabel("رمز عبور", { exact: true })).toHaveAttribute("autocomplete", "current-password");
    await page.goto("/register", { waitUntil: "domcontentloaded" });
    await expect(page.getByPlaceholder("نام", { exact: true })).toBeVisible();
    await expect(page.getByPlaceholder("نام خانوادگی", { exact: true })).toBeVisible();
    await expect(page.getByPlaceholder("09123456789")).toHaveAttribute("required", "");
    await expect(page.getByPlaceholder("you@example.com")).toHaveAttribute("type", "email");
    await expect(page.getByPlaceholder("حداقل ۸ کاراکتر")).toHaveAttribute("type", "password");
    await expect(page.getByPlaceholder("نام شرکت", { exact: true })).toBeVisible();
  });

  test("anonymous Store catalog APIs provide read-only search and filter envelopes", async ({ request }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium-mobile-320", "Store API smoke runs once.");
    const partsResponse = await request.get("/api/store/parts?q=__heavix_e2e_no_matching_part__");
    expect(partsResponse.status()).toBe(200);
    expect(partsResponse.headers()["content-type"]).toContain("application/json");
    const parts = await partsResponse.json();
    expect(Array.isArray(parts.parts)).toBe(true);
    expect(typeof parts.total).toBe("number");
    expect(parts.currency).toBeTruthy();
    const categoriesResponse = await request.get("/api/store/categories");
    expect(categoriesResponse.status()).toBe(200);
    expect(Array.isArray((await categoriesResponse.json()).categories)).toBe(true);
    const brandsResponse = await request.get("/api/store/brands");
    expect(brandsResponse.status()).toBe(200);
    expect(Array.isArray((await brandsResponse.json()).brands)).toBe(true);
  });

  test("anonymous visitors are redirected before the Store admin page renders", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium-mobile-320", "Admin redirect checked once.");
    await page.goto("/admin/store/inventory", { waitUntil: "domcontentloaded" });
    const currentUrl = new URL(page.url());
    expect(currentUrl.pathname).toBe("/login");
    expect(currentUrl.searchParams.get("redirect")).toBe("/admin/store/inventory");
  });

  test("anonymous users cannot read or mutate protected admin inventory APIs", async ({ request }) => {
    const protectedRequests = [
      { method: "GET", path: "/api/admin/users", statuses: [401] },
      { method: "GET", path: "/api/admin/store/inventory", statuses: [401] },
      { method: "POST", path: "/api/admin/store/inventory", statuses: [401, 403] },
      { method: "GET", path: "/api/admin/store/inventory/low-stock", statuses: [401] },
      { method: "GET", path: "/api/admin/store/inventory/__anonymous_probe__", statuses: [401] },
      { method: "POST", path: "/api/admin/store/inventory/reserve", statuses: [401, 403] },
      { method: "POST", path: "/api/admin/store/inventory/release", statuses: [401, 403] },
    ] as const;
    for (const { method, path, statuses } of protectedRequests) {
      const response = await request.fetch(path, { method });
      expect(statuses, "Anonymous " + method + " " + path + " must be rejected").toContain(response.status());
    }
  });
});
