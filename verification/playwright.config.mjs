import { defineConfig } from "@playwright/test";

const appUrl = (process.env.APP_URL || "http://127.0.0.1:3000").replace(/\/$/, "");

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  outputDir: "./artifacts/results",
  reporter: [
    ["list"],
    ["html", { outputFolder: "./artifacts/report", open: "never" }]
  ],
  use: {
    baseURL: appUrl,
    video: "on",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    viewport: { width: 1280, height: 800 }
  },
  webServer: {
    command: "npm start",
    url: `${appUrl}/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000
  }
});
