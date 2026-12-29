import { expect, test } from "@playwright/test";
import { colors } from "../../shared/tokens.ts";

// Browsers resolve every *.localhost name to this machine.
const app = "http://app.localhost:51115";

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

test("a new version waits until the student accepts it", async ({ page }) => {
  await page.goto(app);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const button = page.getByRole("button", { name: "Cập nhật" });
  await expect(button).toBeHidden();

  // Another address of the same file counts as a new version.
  await page.evaluate(() => navigator.serviceWorker.register("/sw.js?v=2"));
  await expect(button).toBeVisible();
  const controller = () =>
    page.evaluate(() => navigator.serviceWorker.controller?.scriptURL.split("/").at(-1));
  expect(await controller()).toBe("sw.js");

  await Promise.all([page.waitForEvent("load"), button.click()]);
  expect(await controller()).toBe("sw.js?v=2");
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

test("both themes, the focus ring and reduced motion reach the page", async ({ page }) => {
  const rgb = (hex: string) =>
    `rgb(${[1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16)).join(", ")})`;
  await page.goto(`${app}/khong-co`);
  await page.keyboard.press("Tab");

  for (const [theme, colorScheme] of (["light", "dark"] as const).entries()) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      rgb(colors.surface[theme] ?? ""),
    );
    const link = page.getByRole("link", { name: "Về trang đầu" });
    await expect(link).toBeFocused();
    await expect(link).toHaveCSS("outline", `3px solid ${rgb(colors["on-surface"][theme] ?? "")}`);
    await expect(link).toHaveCSS("outline-offset", "2px");
    await expect(link).toHaveCSS("transition-duration", "1e-05s");
  }
});
