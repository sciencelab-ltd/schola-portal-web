import { defineConfig, devices } from "@playwright/test";

// The tests run against the real images; `scripts/test-suite.sh e2e` starts them.
export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  outputDir: "reports/e2e",
  timeout: 60_000,
  use: { ...devices["Desktop Chrome"], actionTimeout: 10_000, trace: "retain-on-failure" },
});
