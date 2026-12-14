import { expect, test } from '@playwright/test';
for (const width of [320, 390, 768, 1440]) {
  test(`professional tabs remain readable and keyboard-operable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/detergents/formula-lab', { waitUntil: 'domcontentloaded' });
    const lab = page.getByRole('tab', { name: 'تسعير الطلبية', exact: true });
    await expect(lab).toBeVisible();
    const icon = lab.locator('.form-tab-icon-shell');
    await expect(icon).toBeVisible();
    expect(await icon.evaluate(el => getComputedStyle(el).boxShadow)).toContain('inset');
    expect(await icon.locator('svg').evaluate(el => getComputedStyle(el).filter)).toContain('drop-shadow');
    await expect(lab.locator('.form-tab-label')).toHaveCSS('text-overflow', 'clip');
    await expect(lab).toHaveAttribute('tabindex', '0');
    await lab.focus();
    await page.keyboard.press('ArrowLeft');
    const drafts = page.getByRole('tab', { name: 'مسودات التسعير', exact: true });
    await expect(drafts).toHaveAttribute('aria-selected', 'true');
    await expect(drafts).toBeFocused();
    await page.keyboard.press('Home');
    await expect(lab).toHaveAttribute('aria-selected', 'true');
    await expect(lab).toHaveCSS('border-radius', '11px');
    await expect(lab).toHaveCSS('transform', 'none');
    await expect(lab).toHaveCSS('text-decoration-line', 'none');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.goto('/detergents/raw-materials', { waitUntil: 'domcontentloaded' });
    const bar = page.locator('.form-tabs').first();
    await expect(bar).toBeVisible();
    for (const tab of await bar.getByRole('tab').all()) {
      await expect(tab).toBeVisible();
      const r = (await tab.boundingBox())!;
      expect(r.x).toBeGreaterThanOrEqual(-1);
      expect(r.x + r.width).toBeLessThanOrEqual(width + 1);
    }
  });
}
