import { defineConfig } from "@playwright/test";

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
    baseURL: process.env.APP_URL || "http://127.0.0.1:3000",
    video: "on",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    viewport: { width: 1280, height: 800 }
  }
});
