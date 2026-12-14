import { expect, test } from '@playwright/test';
for (const width of [390, 1440]) {
  for (const route of ['raw-materials', 'inventory', 'suppliers']) {
    test(`units and currency sit below numbers: ${route} ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(`/detergents/${route}`, { waitUntil: 'domcontentloaded' });
      const view = page.getByRole('button', { name: 'جدول', exact: true });
      if (await view.count()) await view.click();
      const table = page.locator('.bravo-data-table');
      await expect(table.locator('tbody tr').first()).toBeVisible();
      const measurements = table.locator('tbody tr').first().locator('.money,.rm-money,.rm-measure-cell,span:has(> .unit-badge)');
      expect(await measurements.count()).toBeGreaterThan(0);
      for (const measurement of await measurements.all()) {
        const number = measurement.locator('.money-number,.num-text,.rm-measure-number,.rm-price-num').first();
        const badge = measurement.locator('.unit-badge,.currency-badge').first();
        if (await number.count() && await badge.count()) {
          await expect.poll(async () => {
            const n = (await number.boundingBox())!; const b = (await badge.boundingBox())!;
            return b.y - (n.y + n.height);
          }).toBeGreaterThanOrEqual(0);
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    });
  }
}
