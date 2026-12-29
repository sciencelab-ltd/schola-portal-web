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
  for (const path of ["/api", "/api/v1/health"]) {
    const response = await request.get(`${app}${path}`);
    expect(response.status()).toBe(404);
    expect(response.headers()["content-type"]).toBe("application/problem+json");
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
