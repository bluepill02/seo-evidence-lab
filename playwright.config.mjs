import { defineConfig, devices } from "@playwright/test";

const pages = process.env.PAGES_TEST === "1";
const url = pages
  ? "http://127.0.0.1:3000/seo-evidence-lab/"
  : "http://127.0.0.1:3000/";
export default defineConfig({
  testDir: "./e2e",
  retries: 0,
  use: {
    baseURL: url,
    ...devices["Desktop Chrome"],
    launchOptions: process.env.CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.CHROMIUM_EXECUTABLE }
      : {},
  },
  webServer: {
    command: pages
      ? "node scripts/serve-pages.mjs"
      : "npm run start -- --hostname 127.0.0.1",
    url,
    reuseExistingServer: false,
    timeout: 60000,
  },
});
