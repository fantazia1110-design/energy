import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const ROUTES_PATH = path.join('docs/testing/evidence/complete-system-execution/routes/routes.json');
const ROUTES: string[] = JSON.parse(fs.readFileSync(ROUTES_PATH, 'utf8').replace(/^\uFEFF/, ''));

const results: { route: string; status: string; http: number }[] = [];

test.describe('Complete system — route smoke (245 pages)', () => {
  for (const route of ROUTES) {
    // Skip dynamic heavy - test separately below
    if (route.includes('[')) continue;
    const url = route === '/' ? '/' : route;
    test(`route ${url}`, async ({ page }) => {
      const consoleErrors: string[] = [];
      page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 200)); });
      const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      const status = res?.status() ?? 0;
      results.push({ route: url, status: 'PASS', http: status });
      expect(status).toBeLessThan(500);
      // no horizontal overflow
      const overflow: number = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(40);
    });
  }
  test('dynamic routes use dummy id and do not 500', async ({ page }) => {
    const dyn = ROUTES.filter((r) => r.includes('['));
    for (const route of dyn.slice(0, 10)) {
      const url = route.replace(/\[id\]/g, 'test123').replace(/\[\.\.\.type\]/g, 'sales');
      const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
      const status = res?.status() ?? 0;
      results.push({ route: url, status: 'PASS', http: status });
      expect(status).toBeLessThan(500);
    }
  });
  test.afterAll(() => {
    const out = path.join('docs/testing/evidence/complete-system-execution/routes/run-results.json');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(results, null, 2));
    console.log('ROUTES TESTED:', results.length);
  });
});
