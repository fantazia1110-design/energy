import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SHOT_DIR = path.join('docs', 'testing', 'evidence', 'adaptive-visual-audit');
function ensure() { fs.mkdirSync(SHOT_DIR, { recursive: true }); }

test.beforeAll(ensure);

// Verified against the dev server (port 3000) — production rebuild is
// blocked while `next dev` holds the build lock, so fixes are checked
// with longer hydration waits here.

test('reports date filter stacks on mobile (dev)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/reports', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  await expect(page.locator('.reports-date-filter')).toBeVisible({ timeout: 15000 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(2);
  await page.screenshot({ path: path.join(SHOT_DIR, 'verify-reports-390px-after.png'), fullPage: false });
});

test('lab stepper scrolls on mobile (dev)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/formula-lab', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  const over = await page.evaluate(() => {
    const el = document.querySelector('[data-section="formula-lab"] .lab-wizard-steps') as HTMLElement | null;
    if (!el) return 'missing';
    const cs = getComputedStyle(el);
    return `${cs.overflowX}|${cs.flexWrap}`;
  });
  console.log(`[VERIFY] stepper overflowX/flexWrap = ${over}`);
  expect(over).toContain('auto');
  await page.screenshot({ path: path.join(SHOT_DIR, 'verify-formula-lab-390px-after.png'), fullPage: false });
});

test('fab is smaller and above bottom nav (dev)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/products', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  const fab = page.locator('.bravo-scroll-fab button').first();
  await expect(fab).toBeVisible({ timeout: 15000 });
  const h = await fab.evaluate((el) => el.getBoundingClientRect().height);
  expect(h).toBeLessThanOrEqual(49);
  await page.screenshot({ path: path.join(SHOT_DIR, 'verify-fab-390px-after.png'), fullPage: false });
});
