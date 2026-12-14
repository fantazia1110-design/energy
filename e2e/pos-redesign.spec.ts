import { expect, test } from '@playwright/test';

for (const width of [320, 390, 1024, 1440]) {
  test(`POS supports product, quantity and payment flow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/detergents/pos');
    const product = page.locator('.posv-product:not(:disabled)').first();
    await expect(product).toBeVisible({ timeout: 45000 });
    await product.click();
    await expect(product.locator('.posv-product-quantity')).toContainText('في السلة');
    if (width < 768) await page.getByRole('button', { name: 'السلة (1)', exact: false }).click();
    const line = page.locator('.posv-cart-line').first();
    await expect(line).toBeVisible();
    const qty = line.locator('.posv-quantity-control input');
    const previous = await qty.inputValue();
    await line.getByRole('button', { name: 'زيادة', exact: true }).click();
    await expect(qty).not.toHaveValue(previous);
    if (width < 768) await page.getByRole('button', { name: 'الدفع', exact: false }).filter({ has: page.locator('.posv-step-number') }).click();
    await expect(page.locator('.posv-payment')).toBeVisible();
    await page.getByRole('button', { name: 'الكل نقدًا', exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'مبلغ الدفعة 1', exact: true })).not.toHaveValue('0');
    const bounds = await page.evaluate(() => {
      const root = document.querySelector('.posv-redesigned')!;
      const nav = document.querySelector('.bottom-nav')!;
      return { pageWidth: document.documentElement.scrollWidth, width: innerWidth, rootWidth: root.getBoundingClientRect().width, navTop: nav.getBoundingClientRect().top, mainBottom: document.querySelector('.main-content')!.getBoundingClientRect().bottom };
    });
    expect(bounds.pageWidth).toBeLessThanOrEqual(bounds.width + 1);
    expect(bounds.rootWidth).toBeLessThanOrEqual(width + 1);
    if (width < 768) expect(bounds.mainBottom).toBeLessThanOrEqual(bounds.navTop + 1);
    // Deliberately do not submit a financial transaction in a visual smoke test.
  });
}

test('POS retains product photos returned by the API', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 1000 });
  await page.route('**/pos-test-photo.svg', (route) => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="100"><rect x="15" y="5" width="50" height="90" fill="green"/></svg>' }));
  await page.route('**/api/products?**', async (route) => {
    const response = await route.fetch();
    const json = await response.json();
    if (json.data?.[0]) json.data[0].images = ['/pos-test-photo.svg'];
    await route.fulfill({ response, json });
  });
  await page.goto('/detergents/pos');
  const photo = page.locator('.posv-product-media img').first();
  await expect(photo).toBeVisible({ timeout: 45000 });
  await expect.poll(() => photo.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('.posv-shift-actions .btn').first()).toBeVisible();
});
