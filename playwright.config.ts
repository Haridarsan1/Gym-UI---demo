import { defineConfig, devices } from "@playwright/test";

// E2E_PORT lets the tests run beside a dev server someone already has open on 5173 (which would show the Query devtools button).
const PORT = Number(process.env.E2E_PORT ?? 5173);

export default defineConfig({
  testDir: "./e2e",
  // The service worker only exists in production builds. See playwright.pwa.config.ts.
  testIgnore: "**/pwa.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    // The member app’s flow specs were written against the phone layout, so they run on the phone project. The desktop
    // project runs what is about the shells, the marketing site and the wide layouts. responsive.spec.ts sets its own viewports.
    { name: "desktop", testMatch: /(marketing|guards|login|m0|shells|responsive|desktop-flows|m2-acceptance|demo-guide|copy|trends|presenter)\.spec\.ts/, use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "phone", testIgnore: [/pwa\.spec\.ts/, /responsive\.spec\.ts/, /desktop-flows\.spec\.ts/, /webkit\.spec\.ts/], use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } } },
    // Safari: the first journeys a gym would try, at 390 px (an iPhone) and 1440 px (a Mac). `npm run e2e:webkit` runs only these.
    { name: "webkit-phone", testMatch: /webkit\.spec\.ts/, use: { ...devices["iPhone 14"], viewport: { width: 390, height: 844 } } },
    { name: "webkit-desktop", testMatch: /webkit\.spec\.ts/, use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `VITE_E2E=1 npm run dev -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
