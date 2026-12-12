import { expect, test } from '@playwright/test';

for (const width of [320, 390, 1440]) {
  test(`pricing tabs follow actions and gates reflect all eight fields at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/detergents/formula-lab', { waitUntil: 'domcontentloaded' });
    const tabs = page.getByRole('tablist', { name: 'تسعير الطلبية ومسوداتها' });
    await expect(tabs).toBeVisible();
    expect(await tabs.evaluate((el) => el.getBoundingClientRect().top >= document.querySelector('.page-header')!.getBoundingClientRect().bottom - 1)).toBe(true);
    const step = page.locator('#lab-step-2');
    await expect(step).toHaveClass(/is-locked/);
    await expect(step.locator('.lab-step-locked-gate-list li')).toHaveCount(8);
    await expect(step.locator('.lab-step-locked-gate-list .bravo-badge')).toHaveCount(8);
    for (const item of await step.locator('.lab-requirement-item').all()) {
      await expect(item).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(item).toHaveCSS('box-shadow', 'none');
      await expect(item.locator('.bravo-badge')).toHaveCount(1);
    }
    const badgeSkin = await step.locator('.lab-step-locked-gate-list .bravo-badge').first().evaluate((el) => ({ background: getComputedStyle(el).backgroundImage, radius: getComputedStyle(el).borderRadius, reflection: getComputedStyle(el, '::after').content }));
    expect(badgeSkin.background).toContain('linear-gradient');
    expect(badgeSkin.radius).toBe('10px');
    expect(await step.locator('.lab-requirement-item.is-missing .bravo-badge').first().evaluate(el => el.getAttribute('style'))).toContain('#dc2626');
    expect(badgeSkin.reflection).not.toBe('none');
    await page.getByRole('textbox', { name: 'اسم التركيبة', exact: true }).fill('اختبار ترتيب التسعير');
    await page.getByRole('textbox', { name: 'وصف التركيبة', exact: true }).fill('وصف اختبار بدون حفظ');
    await page.getByRole('textbox', { name: 'حجم الطلبية', exact: true }).fill('10');
    await page.getByRole('textbox', { name: 'كود التركيبة', exact: true }).fill('QA-001');
    await page.getByRole('button', { name: 'قسم التركيبة', exact: true }).click();
    await page.getByRole('option').first().click();
    await page.getByRole('button', { name: 'حالة التركيبة', exact: true }).click();
    await page.getByRole('option', { name: 'مسودة', exact: true }).click();
    await page.locator('.pp-formula-info-grid .unit-select-trigger').click();
    await page.getByRole('option').first().click();
    await page.locator('.quality-btn').first().click();
    await expect(step).not.toHaveClass(/is-locked/);
    // Clearing one required field must lock the next step again.
    await page.getByRole('textbox', { name: 'وصف التركيبة', exact: true }).fill('');
    await expect(step).toHaveClass(/is-locked/);
    await expect(step.locator('.lab-step-locked-gate-list li.is-missing')).toHaveText(['وصف التركيبة مكتوب']);
    await expect(step.locator('.lab-step-gate-count')).toHaveText('مكتمل 7 من 8');
    await expect(step.locator('.lab-readiness .lab-requirement-item.is-met')).toHaveCount(7);
    expect(await step.locator('.lab-readiness .lab-requirement-item.is-met .bravo-badge').first().evaluate(el => el.getAttribute('style'))).toContain('#16a34a');
    await expect(step.locator('.lab-readiness-progress')).toHaveAttribute('value', '7');
    await page.getByRole('textbox', { name: 'اسم التركيبة', exact: true }).evaluate((input) => input.setAttribute('data-preserved-editor', 'yes'));
    await page.getByRole('tab', { name: 'مسودات التسعير', exact: true }).click();
    await expect(page.getByRole('tab', { name: 'مسودات التسعير', exact: true })).toHaveAttribute('aria-selected', 'true');
    expect(await page.locator('.formula-workspace-tabs:visible').evaluate((el) => el.getBoundingClientRect().top >= document.querySelector('[data-section-header-bar]')!.getBoundingClientRect().bottom - 1)).toBe(true);
    await page.getByRole('tab', { name: 'تسعير الطلبية', exact: true }).click();
    await expect(page.locator('.pp-formula-info-grid')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'اسم التركيبة', exact: true })).toHaveValue('اختبار ترتيب التسعير');
    await expect(page.getByRole('textbox', { name: 'اسم التركيبة', exact: true })).toHaveAttribute('data-preserved-editor', 'yes');
    await expect(page.getByRole('textbox', { name: 'كود التركيبة', exact: true })).toHaveValue('QA-001');
  });
}
