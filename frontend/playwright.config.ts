import { defineConfig } from "@playwright/test";

const executablePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  (process.platform === "win32"
    ? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
    : undefined);
const applicationTests = process.env.FOLLOWTRACE_APP_E2E === "1";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  fullyParallel: false,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? (applicationTests ? "http://127.0.0.1:3105" : "http://localhost:3000"),
    headless: true,
    launchOptions: executablePath ? { executablePath } : undefined,
  },
  webServer: applicationTests ? {
    command: "npm run start -- --hostname 127.0.0.1 --port 3105",
    url: "http://127.0.0.1:3105/sign-in", timeout: 120000, reuseExistingServer: false,
  } : undefined,
});
