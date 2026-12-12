import { expect, test } from '@playwright/test';

for (const width of [320, 390, 1440]) {
  test(`pricing tabs and both headers share amber at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/detergents/formula-lab', { waitUntil: 'domcontentloaded' });
    const reference = page.getByRole('button', { name: 'تصدير PDF', exact: true });
    await expect(reference).toBeVisible();
    const gradient = await reference.evaluate(el => getComputedStyle(el).backgroundImage);
    expect(gradient).toContain('linear-gradient');
    for (const tabName of ['تسعير الطلبية', 'مسودات التسعير', 'تسعير الطلبية']) {
      const tab = page.getByRole('tab', { name: tabName, exact: true });
      await tab.click();
      await expect(tab).toHaveAttribute('aria-selected', 'true');
      await expect(tab.locator('xpath=..')).toHaveAttribute('data-tabs-template', 'standard');
      const panel = page.locator('.pricing-tab-panel:visible');
      for (const target of [panel.locator('.formula-workspace-tabs .form-tab[aria-selected="true"]')]) {
        await expect(target).toBeVisible();
        await expect.poll(() => target.evaluate(el => getComputedStyle(el).backgroundImage)).toBe(gradient);
      }
      const inactive = panel.locator('.formula-workspace-tabs .form-tab[aria-selected="false"]');
      await expect(inactive).toHaveCSS('background-image', 'none');
      expect(await inactive.locator('.form-tab-label').evaluate(el => getComputedStyle(el).color)).not.toBe('rgb(255, 255, 255)');
      await expect(tab.locator('.form-tab-label')).toHaveCSS('text-decoration-line', 'none');
      const title = panel.locator('.page-header .page-title');
      await expect(panel.locator('.page-header')).toHaveCSS('background-image', 'none');
      expect(await title.evaluate(el => getComputedStyle(el).color)).not.toBe('rgb(255, 255, 255)');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
