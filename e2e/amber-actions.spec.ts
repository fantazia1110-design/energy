import { expect, test } from '@playwright/test';
for (const width of [390, 1440]) {
  test(`amber actions share header gradient and shape at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/detergents/formula-lab', { waitUntil: 'domcontentloaded' });
    const reference = page.getByRole('button', { name: 'تصدير PDF', exact: true });
    await expect(reference).toBeVisible();
    await expect(page.getByRole('button', { name: 'نسخ التركيبة', exact: true })).toHaveCount(0);
    const skin = await reference.evaluate(el => ({ gradient:getComputedStyle(el).backgroundImage,radius:getComputedStyle(el).borderRadius }));
    expect(skin.gradient).toContain('linear-gradient');
    for (const name of ['تصدير PDF', 'اختيار تركيبة جاهزة', 'رفع صورة']) {
      const action = page.getByRole('button', { name, exact:true }).first();
      await expect(action).toBeVisible();
      expect(await action.evaluate(el => ({ gradient:getComputedStyle(el).backgroundImage,radius:getComputedStyle(el).borderRadius }))).toEqual(skin);
    }
    await page.getByRole('button', { name: 'اختيار تركيبة جاهزة', exact:true }).click();
    const action = page.locator('.formula-ready-picker .frp-card-footer .btn-primary').first();
    await expect(action).toBeVisible();
    expect(await action.evaluate(el => ({ gradient:getComputedStyle(el).backgroundImage,radius:getComputedStyle(el).borderRadius }))).toEqual(skin);
  });
}
