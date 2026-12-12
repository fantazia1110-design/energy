import { expect, test } from '@playwright/test';
for (const width of [320, 390, 1440]) {
  test(`search controls are readable and icons never overlap at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    for (const route of ['/detergents/suppliers', '/detergents/inventory', '/detergents/pos', '/detergents/formula-lab']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      if (route.endsWith('formula-lab')) await page.getByRole('tab', { name: 'مسودات التسعير', exact: true }).click();
      const fields = page.locator('input[data-search-control="true"]:visible');
      await expect(fields.first()).toBeVisible();
      for (const field of await fields.all()) {
        await expect(field).toHaveCSS('text-align', 'start');
        const style = await field.evaluate(el => ({ color:getComputedStyle(el).color, placeholder:getComputedStyle(el,'::placeholder').color, size:parseFloat(getComputedStyle(el).fontSize) }));
        expect(style.size).toBeGreaterThanOrEqual(16);
        expect(style.color).not.toBe('rgb(217, 119, 6)');
        expect(style.placeholder).not.toBe('rgb(217, 119, 6)');
        await expect.poll(() => field.evaluate(el => {
          const icon = el.parentElement?.querySelector(':scope > svg');
          if (!icon) return true;
          const a=el.getBoundingClientRect(), b=icon.getBoundingClientRect();
          return a.right <= b.left || b.right <= a.left;
        })).toBe(true);
      }
      await fields.first().fill('اختبار');
      await expect(fields.first()).toHaveValue('اختبار');
      await fields.first().fill('');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
}
