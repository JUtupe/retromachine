import * as process from "node:process";
import { defineConfig, devices } from "@playwright/test";

const server = {
  stdout: "ignore",
  stderr: "pipe",
  env: {
    // All test traffic comes from one IP, which would trip the API rate limits.
    RATE_LIMIT_DISABLED: "true",
    ORGANIZATION_CREATION_ENABLED: "true",
  },
} as const;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Several specs drive timing-sensitive UI (animations, drag and drop);
  // high local parallelism against the dev server makes them flaky. CI tests
  // the built app and has a machine of its own.
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 4 : 2,
  reporter: process.env.CI ? "list" : "html",
  use: {
    baseURL: "http://localhost:8080",
    // The specs look for the Polish texts.
    locale: "pl-PL",
    trace: "on-first-retry",
  },
  timeout: 30_000,
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.CI
    ? // Built before. The tests start only when both of them answer.
      [
        {
          ...server,
          name: "API",
          command: "npm start",
          cwd: "../api",
          port: 3000,
        },
        { ...server, name: "Web", command: "npm start", port: 8080 },
      ]
    : {
        ...server,
        command: "cd ../.. && npm run dev",
        port: 8080,
        reuseExistingServer: true,
      },
});
