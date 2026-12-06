import { defineConfig } from '@playwright/test';

const base = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3100';
const webCommand = process.env.E2E_WEB_COMMAND || 'npm run start -- -p 3100';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 2,
  reporter: [['list']],
  use: {
    baseURL: base,
    headless: true,
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: webCommand,
    url: base,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
