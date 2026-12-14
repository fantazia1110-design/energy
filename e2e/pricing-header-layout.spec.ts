import { expect, test } from '@playwright/test';
for (const width of [320, 390, 768, 1440]) {
  test(`history header is compact and aligned at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/detergents/formula-lab', { waitUntil: 'domcontentloaded' });
    await page.getByRole('tab', { name: 'مسودات التسعير', exact: true }).click();
    const header = page.locator('.pricing-tab-panel:visible .page-header');
    await expect(header).toBeVisible();
    const search = header.getByPlaceholder('دوّر في السجل…');
    await expect(search).toBeVisible();
    const actions = ['رجوع', 'فلترة', 'مسح الكل'].map(name => header.getByRole(name === 'رجوع' ? 'link' : 'button', { name, exact: true }));
    for (const action of actions) await expect(action).toBeVisible();
    await expect.poll(async () => {
      const boxes = await Promise.all(actions.map(action => action.boundingBox()));
      return Math.max(...boxes.map(b => b!.y)) - Math.min(...boxes.map(b => b!.y));
    }).toBeLessThan(3);
    await expect.poll(async () => (await header.boundingBox())!.height).toBeLessThan(width < 768 ? 310 : 240);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await search.fill('اختبار البحث');
    await expect(search).toHaveValue('اختبار البحث');
  });
}
