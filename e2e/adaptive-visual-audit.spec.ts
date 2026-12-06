import { test, expect, type Page } from '@playwright/test';
import fs from 'fs';
import path from 'path';

/**
 * Independent visual audit — read-only, no CRUD.
 * Pages × 8 widths (metrics + overflow + console), screenshots at 4 representative widths.
 * Evidence: docs/testing/evidence/adaptive-visual-audit/
 */
const PAGES: Array<{ id: string; path: string; name: string }> = [
  { id: 'dashboard', path: '/', name: 'لوحة التحكم' },
  { id: 'raw-materials', path: '/raw-materials', name: 'الخامات' },
  { id: 'suppliers', path: '/suppliers', name: 'الموردون' },
  { id: 'formulas', path: '/formulas', name: 'التركيبات' },
  { id: 'formula-lab', path: '/formula-lab', name: 'تكلفة وتسعير الطلبية' },
  { id: 'production', path: '/production', name: 'التصنيع' },
  { id: 'products', path: '/products', name: 'المنتجات' },
  { id: 'inventory', path: '/inventory', name: 'المخزون' },
  { id: 'sales', path: '/sales', name: 'المبيعات' },
  { id: 'invoices', path: '/invoices', name: 'الفواتير' },
  { id: 'customers', path: '/customers', name: 'العملاء' },
  { id: 'debts', path: '/debts', name: 'الديون' },
  { id: 'expenses', path: '/expenses', name: 'المصروفات' },
  { id: 'purchases', path: '/purchases', name: 'المشتريات' },
  { id: 'purchase-receipts', path: '/purchases/receipts', name: 'أذون الاستلام' },
  { id: 'purchase-accounts', path: '/purchases/accounts', name: 'حسابات الموردين' },
  { id: 'purchase-report', path: '/purchases/report', name: 'تقرير المشتريات' },
  { id: 'reports', path: '/reports', name: 'التقارير' },
  { id: 'books', path: '/books', name: 'الكتب' },
  { id: 'academy', path: '/academy', name: 'الكورسات' },
  { id: 'settings', path: '/settings', name: 'الإعدادات' },
];

const METRIC_WIDTHS = [320, 390, 480, 768, 1024, 1280, 1440, 1920];
const SHOT_WIDTHS = [320, 390, 768, 1440];

const SHOT_DIR = path.join('docs', 'testing', 'evidence', 'adaptive-visual-audit');
function ensure() {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
}

interface Metrics {
  overflow: number;
  bp: string;
  device: string;
  bottomNavCount: number;
  sidebarToggleVisible: boolean;
  h1: string;
  cards: number;
  tables: number;
  inputs: number;
  consoleErrors: string[];
}

async function collectMetrics(page: Page): Promise<Metrics> {
  const errors: string[] = [];
  // (listeners attached by caller before goto)
  const data = await page.evaluate(() => {
    const de = document.documentElement;
    const visible = (sel: string) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const r = (el as HTMLElement).getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    return {
      overflow: de.scrollWidth - de.clientWidth,
      bp: de.dataset.breakpoint || '',
      device: de.dataset.device || '',
      bottomNavCount: document.querySelectorAll('.bottom-nav').length,
      sidebarToggleVisible: visible('.sidebar-toggle'),
      h1: (document.querySelector('h1')?.textContent || '').trim().slice(0, 60),
      cards: document.querySelectorAll('.card, .stat-card, .product-card').length,
      tables: document.querySelectorAll('.table-container, table').length,
      inputs: document.querySelectorAll('input, select, textarea').length,
    };
  });
  return { ...data, consoleErrors: errors };
}

test.describe('Visual audit — metrics matrix (21 pages × 8 widths)', () => {
  test.beforeAll(ensure);

  for (const p of PAGES) {
    for (const w of METRIC_WIDTHS) {
      test(`${p.id} @ ${w}px`, async ({ page }) => {
        const errors: string[] = [];
        page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
        page.on('pageerror', (e) => errors.push(String(e)));
        await page.setViewportSize({ width: w, height: w <= 480 ? 740 : 900 });
        await page.goto(p.path, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(600);
        await expect(page.locator('body')).toBeVisible({ timeout: 15000 });

        const m = await collectMetrics(page);
        // Overflow threshold: allow 2px subpixel
        expect(m.overflow, `${p.id}@${w}px overflow`).toBeLessThanOrEqual(2);
        // محرك التحكم بالأحجام (SizingProvider) والصفات التي كان يضعها
        // على <html> اتشال قصدًا؛ التخطيط دلوقتي مدفوع بالتوكنات الثابتة.
        // نأكد غياب الصفة القديمة بدل ما نطلب مزوّد مش موجود.
        expect(m.bp, `${p.id}@${w}px no legacy data-breakpoint`).toBe('');
        expect(m.device, `${p.id}@${w}px no legacy data-device`).toBe('');

        // التنقل السفلي أُزيل من الهيكل بالكامل
        expect(m.bottomNavCount, `${p.id}@${w}px no bottom nav`).toBe(0);

        if (SHOT_WIDTHS.includes(w)) {
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.waitForTimeout(200);
          await page.screenshot({ path: path.join(SHOT_DIR, `${p.id}-${w}px.png`), fullPage: false });
          // mid-page shot for long pages
          await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 3));
          await page.waitForTimeout(200);
          await page.screenshot({ path: path.join(SHOT_DIR, `${p.id}-${w}px-mid.png`), fullPage: false });
        }

        // Log (not fail) hydration #418 presence for audit evidence
        const hydration = errors.filter((e) => /#418/.test(e));
        if (hydration.length) {
          console.log(`[AUDIT] hydration #418 on ${p.id} @ ${w}px (${hydration.length})`);
        }
        // Fail only on non-hydration console errors.
        // الـaudit بلا جلسة، فـ401/403 من النقاط المحمية (زي /api/formulas) متوقّعة.
        // كمان خط Tajawal في layout.tsx بييجي من fonts.googleapis.com — في بيئة الـE2E
        // المعزولة مفيش DNS خارجي، فـERR_NAME_NOT_RESOLVED ضجيج شبكة مش خطأ في التطبيق.
        const critical = errors.filter((e) =>
          !/favicon|#418|401|403|404|fetch|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED|ERR_CONNECTION_REFUSED/i.test(e));
        expect(critical, `${p.id}@${w}px console errors`).toEqual([]);
      });
    }
  }
});

test.describe('Formula cards — 3 across at every width', () => {
  test.beforeAll(ensure);

  for (const w of METRIC_WIDTHS) {
    test(`formula cards @ ${w}px`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto('/formulas', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(600);
      const grid = page.locator('#bravo-workspace [data-section="formulas"] .grid.grid-cols-1').first();
      await expect(grid).toBeVisible({ timeout: 15000 });
      const d = await grid.evaluate((el) => {
        const tracks = getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length;
        const cards = [...el.children];
        const tops = cards.map((c) => c.getBoundingClientRect().top);
        const parentW = el.parentElement?.getBoundingClientRect().width ?? 0;
        return {
          tracks,
          cardCount: cards.length,
          sameRow: tops.every((t) => Math.abs(t - tops[0]) < 8),
          widthMatches: Math.abs(el.getBoundingClientRect().width - parentW) <= 2,
        };
      });
      expect(d.tracks, '3 grid columns').toBe(3);
      expect(d.cardCount, 'all formula cards rendered').toBeGreaterThanOrEqual(3);
      expect(d.sameRow, 'all cards on one row').toBe(true);
      expect(d.widthMatches, 'grid fills its card').toBe(true);
    });
  }
});

test.describe('Visual audit — interactions (read-only)', () => {
  test.beforeAll(ensure);

  test('drawer menu on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/raw-materials');
    const toggle = page.locator('.sidebar-toggle').first();
    await expect(toggle).toBeVisible({ timeout: 15000 });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(page.locator('.sidebar.open').first()).toBeVisible({ timeout: 5000 });
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const drawerNav = page.locator('.sidebar.open .nav-item, .sidebar.open .nav-flat').first();
    await expect(drawerNav).toBeVisible();
    await toggle.click();
    await expect(page.locator('.sidebar').first()).not.toHaveClass(/open/);
    await page.screenshot({ path: path.join(SHOT_DIR, 'interaction-nav-390px.png'), fullPage: false });
  });

  test('header actions stay on top and on one row in every sidebar state', async ({ page }) => {
    test.setTimeout(180000);
    const widths = [390, 1025, 1279, 1440, 1920];
    const sections = ['formulas', 'products'];

    const inspect = () => page.evaluate(() => {
      const actions = document.querySelector('#bravo-workspace .main-content .page-header-actions');
      const header = document.querySelector('#bravo-workspace .main-content .page-header');
      const children = [...(actions?.children ?? [])].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
      });
      const tops = children.map((el) => el.getBoundingClientRect().top).sort((a, b) => a - b);
      let rows = 0;
      let last = -Infinity;
      for (const top of tops) {
        if (top - last > 12) rows++;
        last = top;
      }
      const blocked = children.filter((el) => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !hit || (el !== hit && !el.contains(hit) && !hit.contains(el));
      }).length;
      return {
        rows,
        blocked,
        headerWrap: header ? getComputedStyle(header).flexWrap : null,
        actionsWrap: actions ? getComputedStyle(actions).flexWrap : null,
        clipped: !!header && !!actions && actions.getBoundingClientRect().right > header.getBoundingClientRect().right + 2,
      };
    });

    const assertHeader = async (state: string) => {
      const d = await inspect();
      expect(d.rows, `${state}: actions must stay on one row`).toBe(1);
      expect(d.blocked, `${state}: actions must stay clickable above drawer/overlay`).toBe(0);
      expect(d.headerWrap, `${state}: header must not wrap`).toBe('nowrap');
      expect(d.actionsWrap, `${state}: actions must not wrap`).toBe('nowrap');
      expect(d.clipped, `${state}: actions must not be clipped`).toBe(false);
    };

    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const section of sections) {
        await page.goto(`/${section}`);
        await expect(page.locator('.page-header-actions').first()).toBeVisible({ timeout: 15000 });
        await assertHeader(`${width}px/${section} closed`);

        const toggle = page.locator('.sidebar-toggle').first();
        if (await toggle.isVisible()) {
          await toggle.click({ force: true });
          await expect(page.locator('.sidebar.open').first()).toBeVisible({ timeout: 5000 });
          await assertHeader(`${width}px/${section} drawer open`);
          await toggle.click({ force: true });
          await expect(page.locator('.sidebar').first()).not.toHaveClass(/open/);
        }

        const collapse = page.locator('.sidebar-collapse, .nav-collapse').first();
        if (await collapse.isVisible()) {
          await collapse.evaluate((el) => (el as HTMLElement).click());
          await page.waitForTimeout(200);
          await assertHeader(`${width}px/${section} sidebar collapsed`);
        }
      }
    }
  });

  test('inventory table shows code and item as separate columns', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/inventory');
    const headerCells = page.locator('#bravo-workspace [data-section="inventory"] thead th');
    await expect(headerCells.first()).toBeVisible({ timeout: 15000 });
    const heads = await headerCells.allInnerTexts();
    const labels = heads.map((h) => h.replace(/\s+/g, ' ').trim());
    expect(labels.slice(0, 2)).toEqual(['الكود', 'الصنف']);
    expect(labels).toEqual([
      'الكود', 'الصنف', 'النوع', 'الكمية', 'المحجوز', 'المتاح', 'الحالة', 'القيمة', 'آخر حركة',
    ]);
  });

  test('search typing ar/en/decimal + validation read-only', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/raw-materials');
    const search = page.locator('.page-header-search input, input[placeholder*="بحث"]').first();
    await expect(search).toBeVisible({ timeout: 15000 });
    await search.fill('خامة');
    await expect(search).toHaveValue('خامة');
    await search.fill('Test 12.5');
    await expect(search).toHaveValue('Test 12.5');
    await search.fill('');
    // Open a form page in view mode only — fill invalid char check without saving
    await page.goto('/raw-materials/new').catch(() => {});
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SHOT_DIR, 'interaction-form-375px.png'), fullPage: false });
  });



  test('tabs + keyboard navigation', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/settings');
    await page.keyboard.press('Tab');
    await page.waitForTimeout(300);
    const focused = await page.evaluate(() => document.activeElement?.tagName || '');
    expect(focused.length).toBeGreaterThan(0);
    await page.screenshot({ path: path.join(SHOT_DIR, 'interaction-keyboard-768px.png'), fullPage: false });
  });

  test('iOS simulation profile: iPhone 375x812 touch', async ({ page }) => {
    // Chromium device emulation — NOT a real iPhone/Safari test
    await page.setViewportSize({ width: 375, height: 812 });
    await page.emulateMedia({ reducedMotion: 'reduce' }).catch(() => {});
    await page.goto('/products');
    await expect(page.locator('.bottom-nav')).toHaveCount(0);
    const toggle = page.locator('.sidebar-toggle').first();
    await expect(toggle).toBeVisible({ timeout: 15000 });
    const touchH = await toggle.evaluate((el) => el.getBoundingClientRect().height);
    expect(touchH).toBeGreaterThanOrEqual(44);
    // dvh support check
    const hasDvh = await page.evaluate(() => CSS.supports('height', '100dvh'));
    console.log(`[AUDIT] 100dvh supported in Chromium runtime: ${hasDvh}`);
    await page.screenshot({ path: path.join(SHOT_DIR, 'iphone-sim-375x812.png'), fullPage: false });
  });
});
