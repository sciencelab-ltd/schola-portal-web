import { expect, test } from "@playwright/test";

const app = "http://localhost:51115";
const admin = "http://localhost:51116";

test("each site has its own pages and security headers", async ({ request, page }) => {
  for (const [url, title] of [
    [app, "OpenSchola"],
    [admin, "Quản trị OpenSchola"],
  ] as const) {
    const response = await page.goto(url);
    await expect(page).toHaveTitle(title);
    expect(response?.headers()).toMatchObject({
      "cache-control": "public, max-age=0, must-revalidate",
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
    });
  }
  const missing = await request.get(`${app}/khong-co`);
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain("Không tìm thấy trang");
});

test("the browser icon and the icons of the installed app load at their size", async ({ page }) => {
  const size = (src: string) =>
    page.evaluate(async (url) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return `${image.naturalWidth}x${image.naturalHeight}`;
    }, src);
  for (const url of [app, admin]) {
    await page.goto(url);
    const icon = await page.locator('link[rel="icon"]').getAttribute("href");
    expect(await size(icon ?? "")).toBe("1000x1000");
  }
  await page.goto(app);
  expect(await size("/apple-touch-icon.png")).toBe("180x180");
  const { icons } = await (await page.request.get(`${app}/manifest.webmanifest`)).json();
  expect(icons.map((icon: { purpose?: string }) => icon.purpose)).toContain("maskable");
  for (const { src, sizes } of icons) {
    expect(await size(src)).toBe(sizes);
  }
});

test("the browser checks every file again, a missing one too", async ({ page }) => {
  await page.goto(app);
  const cacheControl = (path: string) =>
    page.evaluate(async (url) => {
      const response = await fetch(url);
      return [response.status, response.headers.get("cache-control")];
    }, path);
  const css = await page.locator('link[rel="stylesheet"]').first().getAttribute("href");

  const checkAgain = "public, max-age=0, must-revalidate";
  expect(await cacheControl(css ?? "")).toEqual([200, checkAgain]);
  expect(await cacheControl("/sw.js")).toEqual([200, checkAgain]);
  const [status, missing] = await cacheControl("/_astro/missing.js");
  expect(status).toBe(404);
  expect(missing ?? "").not.toMatch(/max-age=[1-9]/);
});
