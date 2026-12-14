import { expect, test } from '@playwright/test';

for (const width of [320, 390, 768, 1440]) {
  test(`formula identity is compact and readable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/detergents/formula-lab');
    const grid = page.locator('.pp-formula-info-grid');
    await expect(grid).toBeVisible({ timeout: 45000 });
    const columns = await grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(columns).toBe(width > 1023 ? 4 : 2);
    const name = page.getByRole('textbox', { name: 'اسم التركيبة', exact: true });
    await name.fill('تركيبة اختبار تنسيق');
    await expect(name).toHaveValue('تركيبة اختبار تنسيق');
    await page.getByRole('textbox', { name: 'حجم الطلبية', exact: true }).fill('25');
    await expect(page.getByRole('textbox', { name: 'حجم الطلبية', exact: true })).toHaveValue('25');
    const styles = await name.evaluate((el) => ({ color: getComputedStyle(el).color, shadow: getComputedStyle(el).textShadow }));
    expect(styles.color).not.toBe('rgb(255, 255, 255)');
    expect(styles.shadow).toBe('none');
    const code = page.getByRole('textbox', { name: 'كود التركيبة', exact: true });
    const status = page.getByRole('button', { name: 'حالة التركيبة', exact: true });
    await expect(code).toBeVisible();
    const rowDifference = await grid.evaluate((el) => Math.abs(el.querySelector('input[aria-label="كود التركيبة"]')!.getBoundingClientRect().y - el.querySelector('button[aria-label="حالة التركيبة"]')!.getBoundingClientRect().y));
    expect(rowDifference).toBeLessThan(3);
    for (const control of await grid.locator('input,.select-trigger,.unit-select-trigger').all()) {
      const r = await control.boundingBox();
      expect(r!.x).toBeGreaterThanOrEqual(0);
      expect(r!.x + r!.width).toBeLessThanOrEqual(width + 1);
    }
    await status.click();
    const option = page.getByRole('option', { name: 'تحت الاختبار', exact: true });
    await option.click();
    await expect(status).toContainText('تحت الاختبار');
    const qualityCards = grid.locator('.quality-family-grid .quality-btn');
    await expect(qualityCards).toHaveCount(3);
    await expect.poll(() => qualityCards.evaluateAll(cards => {
      const ys = cards.map(card => card.getBoundingClientRect().y);
      return Math.max(...ys) - Math.min(...ys);
    })).toBeLessThan(2);
    const sizes = await qualityCards.evaluateAll((cards) => cards.map((card) => {
      const r = card.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    }));
    for (const size of sizes) {
      expect(Math.abs(size.y - sizes[0].y)).toBeLessThan(2);
      expect(Math.abs(size.width - sizes[0].width)).toBeLessThan(2);
      expect(Math.abs(size.height - sizes[0].height)).toBeLessThan(2);
      expect(size.x).toBeGreaterThanOrEqual(0);
      expect(size.x + size.width).toBeLessThanOrEqual(width + 1);
    }
    await qualityCards.last().click();
    await expect(qualityCards.last()).toHaveAttribute('aria-pressed', 'true');
    // Edits remain local; never save a formula during this layout test.
  });
}

for (const route of ['products/new', 'raw-materials/new', 'invoices/new']) {
  test(`shared forms use paired mobile fields: ${route}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 1000 });
    await page.goto(`/detergents/${route}`);
    const grids = page.locator('.main-content .form-grid-2:visible,.main-content .form-grid:visible');
    await expect(grids.first()).toBeVisible();
    const cols = await grids.first().evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(cols).toBe(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
  });
}
