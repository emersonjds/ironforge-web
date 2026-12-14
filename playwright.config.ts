import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright e2e — IronForge Web.
 * Sobe o `next dev` (com MSW via NEXT_PUBLIC_API_MOCK=enabled do .env.development)
 * e roda os specs em e2e/. Evidências visuais ficam em e2e/evidencias/<tarefa>/.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: "e2e/evidencias/_report", open: "never" }],
  ],
  use: {
    baseURL: process.env.PILOT_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.PILOT_URL
    ? undefined
    : {
        command: "npm run dev",
        url: "http://localhost:3000",
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
