import { expect, test } from "@playwright/test";

const cms = "http://localhost:54321";
const photo = "app/public/icon-512.png";

test("an editor uploads an image in the CMS and a visitor sees it", async ({ page, browser }) => {
  // A virtual security key, so the setup wizard can register a passkey without a person.
  const devtools = await page.context().newCDPSession(page);
  await devtools.send("WebAuthn.enable");
  await devtools.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });

  await page.goto(`${cms}/_emdash/admin`);
  await page.getByLabel("Site Title").fill("OpenSchola");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Your Email").fill("editor@example.com");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Create passkey" }).click();
  await page.getByRole("button", { name: "Open the dashboard" }).click();
  await expect(page).toHaveURL(/\/_emdash\/admin\/?$/);

  await page.getByRole("button", { name: "Get Started" }).click();

  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "PUT") uploads.push(new URL(request.url()).origin);
  });

  await page.goto(`${cms}/_emdash/admin/content/posts/new`);
  await page.getByLabel("Tiêu đề").fill("Ảnh thử");
  await page.getByRole("button", { name: /browse/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Choose files to upload").setInputFiles(photo);
  // A new upload is selected at once.
  await dialog.getByRole("button", { name: "Select" }).click();
  // The S3 port is closed to browsers, so the bytes must go through the CMS.
  expect(uploads).toEqual([cms]);

  await page.getByRole("button", { name: "Save draft" }).first().click();
  await page.waitForURL(/posts\/(?!new)/);
  await page.getByRole("button", { name: "Publish now" }).click();
  const published = page.waitForResponse((response) => response.url().includes("/publish"));
  await dialog.getByRole("button", { name: "Publish now" }).click();
  expect((await published).ok()).toBe(true);

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(cms);
  await visitor.getByRole("link", { name: "Ảnh thử" }).click();
  const image = visitor.locator("article img");
  await expect(image).toBeVisible();
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBeGreaterThan(0);
});
