import { expect, test } from '@playwright/test';

for (const width of [320, 390, 768, 1440]) {
  test(`all tabs and labels fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/detergents/raw-materials/new');
    const bar = page.locator('.form-tabs').first();
    await expect(bar).toBeVisible();
    const sizes = await bar.evaluate((el) => {
      const bounds = el.getBoundingClientRect();
      return {
        scrollWidth: el.scrollWidth, width: el.clientWidth,
        tabs: Array.from(el.querySelectorAll('.form-tab')).map((tab) => {
          const rect = tab.getBoundingClientRect();
          const label = tab.querySelector('.form-tab-label')!;
          return { inside: rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1, height: rect.height, labelWidth: label.clientWidth, labelScroll: label.scrollWidth };
        }),
      };
    });
    expect(sizes.tabs.length).toBeGreaterThan(0);
    expect(sizes.scrollWidth).toBeLessThanOrEqual(sizes.width + 1);
    for (const tab of sizes.tabs) {
      expect(tab.inside).toBe(true);
      expect(tab.height).toBeGreaterThanOrEqual(47);
      expect(tab.labelScroll).toBeLessThanOrEqual(tab.labelWidth + 1);
    }
  });
}
