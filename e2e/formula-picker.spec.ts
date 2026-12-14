import { expect, test } from '@playwright/test';
for (const width of [320, 390, 768, 1440]) {
  test(`formula importer stays readable and imports at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/detergents/formula-lab', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'اختيار تركيبة جاهزة', exact: true }).click();
    const modal = page.locator('.formula-ready-picker');
    const card = modal.locator('.frp-card').first();
    await expect(card).toBeVisible();
    const referenceGradient = await card.locator('.frp-card-footer button').evaluate(el => getComputedStyle(el).backgroundImage);
    for (const tile of await card.locator('.frp-details > div').all()) {
      await expect(tile).toHaveCSS('background-image', referenceGradient);
      await expect(tile.locator('dt')).toHaveCSS('color', 'rgb(255, 255, 255)');
      await expect(tile.locator('dd')).toHaveCSS('color', 'rgb(255, 255, 255)');
    }
    const name = (await card.locator('h3').innerText()).trim();
    const fonts = await card.evaluate((el) => ({ heading:getComputedStyle(el.querySelector('h3')!).fontFamily, button:getComputedStyle(el.querySelector('button')!).fontFamily, body:getComputedStyle(document.body).fontFamily }));
    expect(fonts.button).toBe(fonts.body);
    expect(fonts.heading).toBe(fonts.body);
    const field = page.getByRole('textbox', { name: 'البحث في التركيبات الجاهزة', exact: true });
    await field.fill('لايوجدهذاالصنف999999');
    await expect(modal.locator('.frp-empty')).toBeVisible();
    await field.fill('');
    await expect(card).toBeVisible();
    await expect(card.locator('.frp-details > div')).toHaveCount(6);
    expect(await card.locator('.frp-details').evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length)).toBe(width < 768 ? 2 : 3);
    const overflow = await modal.evaluate((el) => ({ width:el.clientWidth,scroll:el.scrollWidth,body:(el.querySelector('.modal-body') as HTMLElement).scrollWidth,bodyWidth:(el.querySelector('.modal-body') as HTMLElement).clientWidth }));
    expect(overflow.scroll).toBeLessThanOrEqual(overflow.width + 1);
    expect(overflow.body).toBeLessThanOrEqual(overflow.bodyWidth + 1);
    await card.getByRole('button', { name: `استيراد ${name}`, exact: true }).click();
    await expect(modal).toHaveCount(0);
    await expect(page.getByRole('textbox', { name: 'اسم التركيبة', exact: true })).toHaveValue(name);
    // Import populates local editor state only; never save a formula or sale.
  });
}
