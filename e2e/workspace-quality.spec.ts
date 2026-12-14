import { expect, test } from '@playwright/test';

for (const width of [320, 390, 1440]) {
  test(`invoice items are editable without hidden fields at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/detergents/invoices/new');
    const table = page.locator('.invoice-lines-table');
    await expect(table).toBeVisible();
    await expect(table.locator('tbody tr')).toHaveCount(1);
    const quantity = table.locator('td[data-column-key="quantity"] input');
    await quantity.fill('2');
    await expect(quantity).toHaveValue('2');
    await page.getByRole('button', { name: 'إضافة بند', exact: true }).click();
    await expect(table.locator('tbody tr')).toHaveCount(2);
    await table.getByRole('button', { name: 'حذف البند', exact: true }).last().click();
    await expect(table.locator('tbody tr')).toHaveCount(1);
    if (width < 768) {
      for (const control of await table.locator('input,.select-trigger,button[aria-label="حذف البند"]').all()) {
        const box = await control.boundingBox();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
      }
      expect(await quantity.evaluate((input) => parseFloat(getComputedStyle(input).fontSize))).toBeGreaterThanOrEqual(16);
    }
    // No save or invoice submission: all changes stay in component state.
  });
}

test('shared select supports keyboard navigation, Escape and readable values', async ({ page }) => {
  await page.goto('/detergents/invoices/new');
  const trigger = page.getByRole('button', { name: 'طريقة الدفع', exact: true });
  await expect(trigger).toBeVisible();
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  const popup = page.getByRole('listbox', { name: 'طريقة الدفع', exact: true });
  await expect(popup).toBeVisible();
  const search = popup.getByRole('textbox');
  await expect(search).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(popup.getByRole('option').first()).toBeFocused();
  await page.keyboard.press('End');
  await expect(popup.getByRole('option').last()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(popup).toHaveCount(0);
  await expect(trigger).toBeFocused();
  const colors = await trigger.evaluate((button) => ({ bg: getComputedStyle(button).backgroundColor, ink: getComputedStyle(button.querySelector('.select-value')!).color }));
  expect(colors.ink).not.toBe(colors.bg);
});
