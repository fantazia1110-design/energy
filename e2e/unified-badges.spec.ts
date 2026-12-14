import { expect, test } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`status, code, units and currency share one glossy skin at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/detergents/raw-materials');
    const row = page.locator('.bravo-data-table tbody tr').first();
    await expect(row).toBeVisible();
    await expect(row.locator('.currency-badge')).toHaveCount(1);
    await expect(row.locator('.currency-badge--text')).toHaveCount(0);
    for (const selector of ['.rm-code', '.rm-status-pill', '.unit-badge', '.currency-badge']) {
      const badge = row.locator(selector).first();
      const skin = await badge.evaluate((el) => {
        const s = getComputedStyle(el);
        return {
          height: s.minHeight, radius: s.borderRadius, font: s.fontSize,
          gradient: s.backgroundImage, shadow: s.boxShadow,
          shine: getComputedStyle(el, '::after').content,
        };
      });
      expect(skin.height).toBe('26px');
      expect(skin.radius).toBe('999px');
      expect(skin.gradient).toContain('linear-gradient');
      expect(skin.shadow).not.toBe('none');
      expect(skin.shine).toBe('""');
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const currency = row.locator('.currency-badge');
    await currency.hover();
    const reduced = await currency.evaluate((el) => ({
      animation: getComputedStyle(el, '::before').animationName,
      transform: getComputedStyle(el).transform,
    }));
    expect(reduced.animation).toBe('none');
    expect(reduced.transform).toBe('none');
  });
}
