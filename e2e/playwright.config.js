// @ts-check
const { defineConfig, devices } = require("@playwright/test");

// The suite builds the real frontend and serves it with `vite preview`
// (port 4173), which proxies /api to the mock backend (port 3001, see
// mock-backend.js). No outside network is used.
const CI = !!process.env.CI;

module.exports = defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: CI ? 2 : undefined,
  reporter: CI ? [["list"], ["html", { open: "never" }]] : "list",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: "http://localhost:4173",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command: "node mock-backend.js",
      url: "http://localhost:3001/",
      reuseExistingServer: !CI,
      timeout: 30_000,
    },
    {
      command: "npm run build && npm run preview -- --port 4173 --strictPort",
      // The saved-snapshot fallback reads from the mock backend, not GitHub.
      env: { VITE_SNAPSHOT_URL: "/api/beaches-snapshot" },
      cwd: "../frontend",
      url: "http://localhost:4173/",
      reuseExistingServer: !CI,
      timeout: 120_000,
    },
  ],
});
