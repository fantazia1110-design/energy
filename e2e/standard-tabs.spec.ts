import { expect, test } from '@playwright/test';
for (const width of [320, 390, 1440]) {
  test(`all tabs use the purchases template at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    let reference: { padding:string; radius:string; minHeight:string; iconWidth:string } | undefined;
    for (const route of ['purchases', 'inventory', 'raw-materials', 'formula-lab', 'raw-materials/new', 'suppliers/new']) {
      await page.goto(`/detergents/${route}`, { waitUntil: 'domcontentloaded' });
      const bar = page.locator('.form-tabs:visible').first();
      await expect(bar).toBeVisible();
      await expect(bar).toHaveAttribute('data-tabs-template', 'standard');
      const tab = bar.getByRole('tab').first();
      await expect(tab).toBeVisible();
      const skin = await tab.evaluate(el => ({padding:getComputedStyle(el).padding,radius:getComputedStyle(el).borderRadius,minHeight:getComputedStyle(el).minHeight,iconWidth:el.querySelector('.form-tab-icon-shell') ? getComputedStyle(el.querySelector('.form-tab-icon-shell')!).width : '32px'}));
      await expect(bar).toHaveCSS('border-top-width','2px');
      await expect(tab).toHaveCSS('border-top-width','2px');
      expect(await tab.evaluate(el => getComputedStyle(el).borderTopColor)).not.toBe('rgba(0, 0, 0, 0)');
      reference ??= skin;
      expect(skin).toEqual(reference);
      const selected = bar.locator('[aria-selected="true"]');
      await expect(selected).toHaveCount(1);
      expect(await selected.evaluate(el => getComputedStyle(el).backgroundImage)).toContain('linear-gradient(145deg');
      await expect.poll(() => selected.evaluate(el => getComputedStyle(el,'::after').content)).toBe('none');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    }
  });
}
