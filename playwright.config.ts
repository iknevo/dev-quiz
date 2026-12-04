import { defineConfig, devices } from "@playwright/test";

import { BASE_URL } from "./e2e/constants";

/**
 * `bun run e2e`. global-setup starts an in-memory replica set, builds and
 * starts the app on :3123, so the tests never touch Atlas or Gmail. Tests
 * share one database and run in order.
 */
export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  workers: 1,
  fullyParallel: false,
  timeout: 60_000,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: BASE_URL, trace: "retain-on-failure" },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Headless WebGL for the Pixel Blast background.
        launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
      },
    },
  ],
});
