import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const PAGES = [
  { id: 'dashboard', path: '/' },
  { id: 'raw-materials', path: '/raw-materials' },
  { id: 'suppliers', path: '/suppliers' },
  { id: 'formulas', path: '/formulas' },
  { id: 'formula-lab', path: '/formula-lab' },
  { id: 'production', path: '/production' },
  { id: 'products', path: '/products' },
  { id: 'inventory', path: '/inventory' },
  { id: 'sales', path: '/sales' },
  { id: 'customers', path: '/customers' },
  { id: 'reports', path: '/reports' },
  { id: 'settings', path: '/settings' },
];
const WIDTHS = [320, 360, 375, 390, 393, 414, 430];
const SHOT_DIR = path.join('docs', 'testing', 'evidence', 'mobile-layout-critical-fix');

test.describe('Mobile matrix — squeeze/clip/overlap checks', () => {
  test.beforeAll(() => fs.mkdirSync(SHOT_DIR, { recursive: true }));

  for (const p of PAGES) {
    for (const w of WIDTHS) {
      test(`${p.id} portrait ${w}px`, async ({ page }) => {
        await page.setViewportSize({ width: w, height: 844 });
        await page.goto(p.path, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(1800);
        const g = await page.evaluate(() => {
          const vw = window.innerWidth;
          const de = document.documentElement;
          const main = document.querySelector('main.main-content') || document.querySelector('.min-h-screen');
          const mr = main ? main.getBoundingClientRect() : null;
          // Exclude the sidebar logo h1 (inside the off-canvas drawer)
          const h1 = document.querySelector('main .page-title, main h1, .min-h-screen .page-title');
          const hr = h1 ? h1.getBoundingClientRect() : null;
          const cards = document.querySelectorAll('.card, .product-card, .stat-card, .landing-categories > *');
          let maxCardW = 0;
          cards.forEach((c) => { maxCardW = Math.max(maxCardW, c.getBoundingClientRect().width); });
          return {
            overflow: de.scrollWidth - de.clientWidth,
            mainW: mr ? mr.width : 0, mainLeft: mr ? mr.left : 0,
            h1W: hr ? hr.width : 0, h1Left: hr ? hr.left : 0, h1Right: hr ? hr.right : 0,
            maxCardW, cards: cards.length, scrollH: de.scrollHeight,
          };
        });
        // No horizontal overflow
        expect(g.overflow, `${p.id}@${w} overflow`).toBeLessThanOrEqual(2);
        // Main content spans (nearly) full width except side padding (≤ 56px total)
        expect(g.mainW, `${p.id}@${w} main width`).toBeGreaterThanOrEqual(w - 56);
        expect(g.mainLeft, `${p.id}@${w} main left`).toBeLessThanOrEqual(28);
        // Title fully inside viewport (no cut)
        expect(g.h1Left, `${p.id}@${w} h1 left`).toBeGreaterThanOrEqual(-1);
        expect(g.h1Right, `${p.id}@${w} h1 right`).toBeLessThanOrEqual(w + 1);
        // At least one card must span a healthy portion of width (no narrow-strip squeeze)
        if (g.cards > 0) expect(g.maxCardW, `${p.id}@${w} max card`).toBeGreaterThanOrEqual(220);
      });
    }
  }

  test('landscape 844x390 without bottom navigation', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 390 });
    for (const p of [{ id: 'products', path: '/products' }, { id: 'reports', path: '/reports' }]) {
      await page.goto(p.path, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1800);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${p.id} landscape overflow`).toBeLessThanOrEqual(2);
      expect(await page.locator('.bottom-nav').count(), `${p.id} no bottom nav`).toBe(0);
      await page.screenshot({ path: path.join(SHOT_DIR, `${p.id}-landscape-844x390.png`), fullPage: false });
    }
  });

  test('last content reachable without bottom navigation', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/products', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2000);
    expect(await page.locator('.bottom-nav').count(), 'bottom navigation removed').toBe(0);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(600);
    const lastBottom = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.main-content .card'));
      const last = cards[cards.length - 1] as HTMLElement | undefined;
      return last ? last.getBoundingClientRect().bottom : 0;
    });
    expect(lastBottom, 'last card not hidden below viewport').toBeLessThanOrEqual(846);
    await page.screenshot({ path: path.join(SHOT_DIR, 'products-bottom-clearance-390px.png'), fullPage: false });
  });

  test('home full-width screenshots', async ({ page }) => {
    for (const w of [320, 360, 375, 390, 393, 414, 430]) {
      await page.setViewportSize({ width: w, height: 844 });
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(SHOT_DIR, `home-${w}px.png`), fullPage: false });
    }
  });
});
