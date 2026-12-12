import { expect, test } from '@playwright/test';
for (const width of [390, 849, 1440]) {
  for (const route of ['formulas', 'raw-materials', 'suppliers']) {
    test(`balanced table and stable hover: ${route} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(`/detergents/${route}`, { waitUntil: 'domcontentloaded' });
      const tableMode = page.getByRole('button', { name: 'جدول', exact: true });
      if (await tableMode.count()) await tableMode.click();
      const table = page.locator('.bravo-data-table');
      const row = table.locator('tbody tr').first();
      await expect(row).toBeVisible();
      if (width < 768) await page.getByRole('button', { name: 'جدول أفقي', exact: true }).click();
      const viewport = page.locator('.dt-fit-viewport');
      await expect.poll(async () => (await table.boundingBox())!.width - (await viewport.boundingBox())!.width).toBeGreaterThanOrEqual(-2);
      for (const cell of await row.locator('td').all()) await expect(cell).toHaveCSS('text-align', 'center');
      await expect(table).toHaveCSS('zoom', '1');
      // Invisible heading shine used to add a phantom 281px scroll rail in RTL.
      await expect.poll(() => viewport.evaluate(el => el.scrollWidth - el.querySelector('table')!.getBoundingClientRect().width)).toBeLessThan(2);
      await viewport.evaluate(el => { el.style.scrollBehavior = 'auto'; el.scrollLeft = -100000; });
      await expect.poll(async () => Math.abs((await table.boundingBox())!.x - (await viewport.boundingBox())!.x)).toBeLessThan(2);
      await table.locator('th').last().hover();
      await expect.poll(() => viewport.evaluate(el => el.scrollWidth - el.querySelector('table')!.getBoundingClientRect().width)).toBeLessThan(2);
      await viewport.evaluate(el => { el.scrollLeft = 0; });
      await expect.poll(async () => { const t=(await table.boundingBox())!; const v=(await viewport.boundingBox())!; return Math.abs(t.x+t.width-v.x-v.width); }).toBeLessThan(2);
      const action = row.locator('.rm-action-btn').first();
      await action.scrollIntoViewIfNeeded();
      await page.mouse.move(0, 0);
      const cell = row.locator('td').first();
      const restingFill = await cell.evaluate(el => getComputedStyle(el).backgroundColor);
      const old = await action.boundingBox();
      expect(old!.width).toBeCloseTo(48, 0);
      expect(old!.height).toBeCloseTo(48, 0);
      await expect(action).toHaveCSS('border-radius', '6px');
      await action.hover();
      await expect(action).toHaveCSS('transform', 'none');
      await expect(action).toHaveCSS('filter', 'brightness(1.07)');
      await expect.poll(() => cell.evaluate(el => getComputedStyle(el).backgroundColor)).not.toBe(restingFill);
      const now = await action.boundingBox();
      expect(Math.abs(now!.width - old!.width)).toBeLessThan(1);
      expect(Math.abs(now!.height - old!.height)).toBeLessThan(1);
      await expect(row).toHaveCSS('transform', 'none');
      const inside = await row.locator('[data-cell-kind="actions"]').evaluate(cell => {
        const r = cell.getBoundingClientRect();
        return [...cell.querySelectorAll('.rm-action-btn')].every(button => { const b=button.getBoundingClientRect(); return b.left >= r.left && b.right <= r.right; });
      });
      expect(inside).toBe(true);
      const actions = await row.locator('.rm-action-btn').evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().y));
      expect(Math.max(...actions) - Math.min(...actions)).toBeLessThan(1);
      const fill = await row.locator('td').first().evaluate(el => getComputedStyle(el).backgroundColor);
      expect(fill).not.toBe('rgba(0, 0, 0, 0)');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    });
  }
}
