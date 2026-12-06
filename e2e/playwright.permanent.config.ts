import { defineConfig } from '@playwright/test';

/** Permanent local config: runs against the already-running dev server (port 3000).
 *  Does NOT start/stop any server. Dev hydration is slow; specs wait/poll. */
export default defineConfig({
  testDir: './',
  timeout: 120_000,
  expect: { timeout: 30_000 },
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3000',
    headless: true,
    viewport: { width: 1440, height: 900 },
  },
});
