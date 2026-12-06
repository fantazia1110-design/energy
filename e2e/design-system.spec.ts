import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const SHOT_DIR = path.join('test-results', 'design-system');
test.beforeAll(() => { fs.mkdirSync(SHOT_DIR, { recursive: true }); });

test('Settings organization tab renders with real components', async ({ page }) => {
  // لوحة «استوديو التصميم»/قسم appearance اتشالوا قصدًا؛ الصفحة الحالية
  // تبدأ دائمًا بتبويب بيانات المؤسسة حتى لو ورد section غير معروف.
  await page.goto('/settings?section=appearance');
  await expect(page.getByRole('tab', { name: /بيانات المؤسسة/ })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'بيانات المؤسسة' })).toBeVisible({ timeout: 20_000 });
  await page.screenshot({ path: path.join(SHOT_DIR, 'organization.png') });
  const overflow: number = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(20);
});
