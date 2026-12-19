import { defineConfig, devices } from "@playwright/test";

// Real-browser tests of the built app: laptop (Chromium), iPhone and iPad (WebKit = Safari's engine).
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:4173/JuleSpil/",
    trace: "retain-on-failure",
    // No snow or slide-in while testing: animations made 'wait until stable' time out on a
    // loaded iPad run. The app already turns them off for users who ask for reduced motion.
    reducedMotion: "reduce",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "laptop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1366, height: 800 },
      },
    },
    { name: "iphone", use: { ...devices["iPhone 13"] } },
    { name: "ipad", use: { ...devices["iPad (gen 7)"] } },
  ],
  webServer: {
    command: "npm run build && npx vite preview --port 4173 --strictPort",
    url: "http://localhost:4173/JuleSpil/",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
