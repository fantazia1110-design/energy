import { expect, test } from '@playwright/test';

for (const width of [320, 390, 767]) {
  test(`navigation reserves space and the last table row is reachable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/detergents/raw-materials');
    await expect(page.locator('.bravo-data-table tbody tr').first()).toBeVisible();
    const layout = await page.evaluate(() => {
      const main = document.querySelector<HTMLElement>('.main-content')!;
      const nav = document.querySelector<HTMLElement>('.bottom-nav')!;
      main.scrollTop = main.scrollHeight;
      return { mainBottom: main.getBoundingClientRect().bottom, navTop: nav.getBoundingClientRect().top, navBottom: nav.getBoundingClientRect().bottom, height: innerHeight, scrollable: main.scrollHeight > main.clientHeight };
    });
    expect(layout.mainBottom).toBeLessThanOrEqual(layout.navTop + 1);
    expect(layout.navBottom).toBeLessThanOrEqual(layout.height + 1);
    expect(layout.scrollable).toBe(true);
    const lastRow = page.locator('.bravo-data-table tbody tr').last();
    await lastRow.scrollIntoViewIfNeeded();
    const lastAction = lastRow.locator('.rm-action-btn').last();
    await expect(lastAction).toBeVisible();
    const nav = await page.locator('.bottom-nav').boundingBox();
    const action = await lastAction.boundingBox();
    expect(action!.y + action!.height).toBeLessThanOrEqual(nav!.y + 1);
  });
}

for (const route of ['inventory', 'suppliers', 'invoices', 'raw-materials/new', 'pos']) {
  test(`shared mobile shell keeps ${route} above navigation`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/detergents/${route}`);
    await expect(page.locator('.bottom-nav')).toBeVisible();
    const bounds = await page.evaluate(() => {
      const main = document.querySelector<HTMLElement>('.main-content')!;
      const nav = document.querySelector<HTMLElement>('.bottom-nav')!;
      return { main: main.getBoundingClientRect().bottom, nav: nav.getBoundingClientRect().top, pageWidth: document.documentElement.scrollWidth, width: innerWidth };
    });
    expect(bounds.main).toBeLessThanOrEqual(bounds.nav + 1);
    expect(bounds.pageWidth).toBeLessThanOrEqual(bounds.width + 1);
  });
}
