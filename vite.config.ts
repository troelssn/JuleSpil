import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// GitHub Pages serves the site from /JuleSpil/.
export default defineConfig({
  base: "/JuleSpil/",
  plugins: [react()],
  test: {
    // Unit and component tests. Browser tests live in e2e/ and run with Playwright.
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["src/test-setup.ts"],
  },
});
