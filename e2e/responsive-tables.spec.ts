import { expect, test } from '@playwright/test';

/** Run against a local database populated by npm run seed:demo. */
for (const width of [320, 390, 768, 1024, 1440]) {
  test(`data tables keep readable cells and unclipped actions at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/detergents/raw-materials');
    const table = page.locator('.bravo-data-table');
    await expect(table.locator('tbody tr').first()).toBeVisible();
    if (width < 768) {
      await expect(page.locator('[data-table-view="records"]')).toBeVisible();
      const cells = table.locator('tbody tr').first().locator('td');
      for (const cell of await cells.all()) await expect(cell).toBeVisible();
      await page.getByRole('button', { name: 'جدول أفقي', exact: true }).click();
    }
    const layout = await table.evaluate((element) => {
      const row = element.querySelector('tbody tr')!;
      const cell = row.querySelector('[data-cell-kind="actions"]')!;
      const bounds = cell.getBoundingClientRect();
      return {
        pageWidth: document.documentElement.scrollWidth,
        viewportWidth: document.documentElement.clientWidth,
        zoom: getComputedStyle(element).zoom,
        rowDisplay: getComputedStyle(row).display,
        actions: Array.from(cell.querySelectorAll('.rm-action-btn')).map((button) => {
          const rect = button.getBoundingClientRect();
          return {
            height: rect.height,
            top: rect.top,
            inside: rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1
              && rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1,
          };
        }),
      };
    });
    expect(layout.pageWidth).toBeLessThanOrEqual(layout.viewportWidth + 1);
    expect(layout.zoom).toBe('1');
    expect(layout.rowDisplay).toBe('table-row');
    expect(layout.actions.length).toBeGreaterThan(0);
    if (layout.actions.length === 3) {
      for (const action of layout.actions) {
        expect(Math.abs(action.top - layout.actions[0].top)).toBeLessThan(1);
      }
    }
    for (const action of layout.actions) {
      expect(action.height).toBeGreaterThanOrEqual(43);
      expect(action.inside).toBe(true);
    }
    await expect(table.locator('thead')).toBeVisible();
    const label = await table.locator('tbody td').first().evaluate((cell) => getComputedStyle(cell, '::before').content);
    expect(label).toBe('none');
  });
}
