import { expect, test } from "@playwright/test";

// Browsers resolve every *.localhost name to this machine.
const app = "http://app.localhost:51115";
const admin = "http://admin-dev.localhost:51115";

test("each host serves its own site with security headers", async ({ request, page }) => {
  for (const [url, title] of [
    [app, "OpenSchola"],
    [admin, "Quản trị OpenSchola"],
  ] as const) {
    const response = await page.goto(url);
    await expect(page).toHaveTitle(title);
    expect(response?.headers()).toMatchObject({
      "cache-control": "no-cache",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
    });
  }
  expect((await request.get("http://localhost:51115/")).status()).toBe(404);
  expect((await request.get("http://localhost:51115/health")).status()).toBe(200);
});

test("only hashed files are cached for a year", async ({ page }) => {
  await page.goto(app);
  const cacheControl = (path: string) =>
    page.evaluate(async (url) => {
      const response = await fetch(url);
      return [response.status, response.headers.get("cache-control")];
    }, path);
  const css = await page.locator('link[rel="stylesheet"]').first().getAttribute("href");

  expect(await cacheControl(css ?? "")).toEqual([200, "public, max-age=31536000, immutable"]);
  expect(await cacheControl("/sw.js")).toEqual([200, "no-cache"]);
  expect(await cacheControl("/_astro/missing.js")).toEqual([404, "no-store"]);
});

test("the app opens offline, and the service worker leaves /api alone", async ({
  page,
  context,
}) => {
  await page.goto(app);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  // Nothing routes /api here, so Nginx answers. A cached page would mean the worker did.
  const response = await page.goto(`${app}/api/v1/health`);
  expect(response?.status()).toBe(404);
  expect(response?.fromServiceWorker()).toBe(false);
  expect(response?.headers()["content-type"]).toBe("application/problem+json");

  await context.setOffline(true);
  await page.goto(`${app}/?ngay=2027-01-04`);
  await expect(page.getByRole("heading", { name: "OpenSchola" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Không có mạng");
  const cached = await page.evaluate(async () => {
    const names = await caches.keys();
    const requests = await Promise.all(names.map(async (n) => (await caches.open(n)).keys()));
    return requests.flat().map((request) => new URL(request.url).pathname);
  });
  expect(cached.length).toBeGreaterThan(0);
  expect(cached.filter((path) => path.startsWith("/api"))).toEqual([]);
});

test("a failed API call shows the request ID", async ({ browser }) => {
  // The worker would hide the page's requests from the mock.
  const context = await browser.newContext({ serviceWorkers: "block" });
  const page = await context.newPage();
  await page.route("**/api/v1/health", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/problem+json",
      json: { title: "Service Unavailable", status: 503, request_id: "req-503" },
    }),
  );
  await page.goto(app);
  await expect(page.getByRole("status")).toContainText("Mã yêu cầu: req-503");
});
