import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3217";
const authDouble = "http://127.0.0.1:54529";
const external = Boolean(process.env.PLAYWRIGHT_BASE_URL);

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  timeout: 40_000,
  fullyParallel: true,
  workers: 2,
  use: { baseURL, channel: process.env.PLAYWRIGHT_CHANNEL, trace: "retain-on-failure", screenshot: "only-on-failure" },
  webServer: external ? undefined : [
    { command: "node tests/supabase-double.mjs", url: `${authDouble}/health` },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3217", url: baseURL, timeout: 120_000,
      env: {
        NEXT_PUBLIC_SUPABASE_URL: authDouble, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "local-e2e-key",
        APP_ORIGIN: baseURL, PLAYER_PRIVACY_URL: "",
      },
    },
  ],
  projects: [
    { name: "desktop", testMatch: "**/{movie,final}.spec.ts", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "mobile", testMatch: "**/mobile.spec.ts", use: {
      ...devices["iPhone 13"], defaultBrowserType: "chromium", viewport: { width: 390, height: 844 },
    } },
    { name: "auth", testMatch: "**/auth.spec.ts", use: { ...devices["Desktop Chrome"] } },
  ],
});
