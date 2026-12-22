import { expect, test } from "@playwright/test";

test("opens offline after the first visit and keeps the deployed runtime config", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  // The second load goes through the service worker, which then caches /env-config.js.
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.reload();

  const precached = await page.evaluate(async () => {
    const names = (await caches.keys()).filter((name) => name.includes("precache"));
    const keys = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
    return keys.flat().map((request) => new URL(request.url).pathname);
  });
  expect(precached).toContain("/index.html");
  expect(precached).not.toContain("/env-config.js");

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "System Status" })).toBeVisible();
  expect(await page.evaluate(() => "__APP_CONFIG__" in window)).toBe(true);
});
