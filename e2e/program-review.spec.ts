import { expect, test } from '@playwright/test';

const destinations = ['', '/raw-materials', '/suppliers', '/purchases', '/purchases/receipts', '/formulas', '/formula-lab', '/products', '/packaging', '/production', '/inventory', '/warehouses', '/sales', '/customers', '/invoices', '/debts', '/expenses', '/reports', '/settings', '/raw-materials/new', '/suppliers/new', '/formulas/new', '/products/new', '/purchases/new', '/invoices/new'];
for (const section of ['detergents', 'cosmetics', 'perfumes']) {
  for (const width of [320, 1440]) {
    for (const destination of destinations) {
      const route = `/${section}${destination}`;
      test(`review ${route} at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 1000 });
        const errors: string[] = [];
        page.on('pageerror', error => errors.push(error.message));
        const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
        expect(response?.status()).toBe(200);
        const main = page.locator('main').first();
        await expect(main.locator('h1,h2').first()).toBeVisible();
        await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        });
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(2);
        for (const header of await main.locator('.page-header:visible').all()) {
          await expect(header).toHaveCSS('background-image', 'none');
          await expect(header).toHaveCSS('zoom', '1');
          const title = header.locator('.page-title');
          if (await title.count()) {
            const box = await title.boundingBox();
            expect(box!.x).toBeGreaterThanOrEqual(-1);
            expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
          }
        }
        const colored = main.locator('.hdr-action-btn:visible,.bravo-stat-card:visible').first();
        if (await colored.count()) {
          await expect.poll(() => colored.evaluate(el => getComputedStyle(el).backgroundImage)).toContain('linear-gradient(145deg');
        }
        expect(errors, route).toEqual([]);
        // Read-only audit: no save, submission, payment, deletion or inventory writes.
      });
    }
  }
}
