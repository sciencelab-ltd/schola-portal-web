import { defineConfig, devices } from "@playwright/test";

// `scripts/test-suite.sh e2e` builds the sites and starts the CMS. Wrangler serves `app` and `admin`
// with the rules of Cloudflare: headers, addresses without .html, the 404 page.
const site = (name: string, port: number) => ({
  command: `bunx wrangler@4.176.0 dev --config ${name}/wrangler.jsonc --port ${port} --inspector-port 0`,
  env: { WRANGLER_SEND_METRICS: "false" },
  url: `http://localhost:${port}`,
  timeout: 120_000,
});

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  outputDir: "reports/e2e",
  timeout: 60_000,
  webServer: [site("app", 51115), site("admin", 51116)],
  use: { ...devices["Desktop Chrome"], actionTimeout: 10_000, trace: "retain-on-failure" },
});
