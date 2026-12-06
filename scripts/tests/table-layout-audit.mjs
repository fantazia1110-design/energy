/**
 * فحص موحّد لشكل جداول البرنامج (RTL).
 * ---------------------------------------------------------------
 * بيشتغل على السيرفر الشغال ويقيس في كل صفحة:
 *   · تطابق محاذاة رأس العمود مع محتواه.
 *   · فيض محتوى الخلية على عرض العمود (أزرار/شارات مقصوصة).
 *   · ثبات ارتفاع الصفوف.
 *   · اتجاه الجدول RTL وعدم فيضه على الحاوية.
 * وبيلقط صور للشاشات عشان المراجعة البصرية.
 *
 * node scripts/tests/table-layout-audit.mjs [--base http://127.0.0.1:3000] [--shots]
 */
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const baseIdx = args.indexOf('--base');
const BASE = baseIdx >= 0 ? args[baseIdx + 1] : 'http://127.0.0.1:3000';
const SHOTS = args.includes('--shots');
const SHOT_DIR = resolve('test-results', 'table-layout');

const PAGES = [
  '/detergents/raw-materials',
  '/detergents/purchases',
  '/detergents/customers',
  '/detergents/invoices',
  '/detergents/production',
  '/detergents/packaging',
  '/detergents/debts',
  '/detergents/warehouses',
  '/detergents/inventory',
  '/detergents/products',
  '/detergents/suppliers',
  '/detergents/expenses',
];

/** مقاسات الفحص: ديسكتوب + موبايل (وضع الكروت) */
const VIEWPORTS = [{ width: 1440, height: 900 }];
if (process.argv.includes('--mobile')) VIEWPORTS.push({ width: 420, height: 900 });

const AUDIT = `(() => {
  const out = [];
  for (const t of document.querySelectorAll('table')) {
    const ths = [...t.querySelectorAll('thead th')];
    const rows = [...t.querySelectorAll('tbody tr')].filter(r => !r.querySelector('.skeleton'));
    const issues = [];
    const headers = ths.map(th => th.innerText.trim().slice(0, 18));
    ths.forEach((th, i) => {
      const td = rows[0]?.children[i];
      if (!td) return;
      const a = getComputedStyle(th).textAlign;
      const b = getComputedStyle(td).textAlign;
      if (a !== b) issues.push('align:' + i + ' ' + headers[i] + ' th=' + a + ' td=' + b);
    });
    rows.forEach((tr, ri) => {
      [...tr.children].forEach((td, ci) => {
        // الفيض الحقيقي: نحسب حدود العناصر الفعلية جوه الخلية
        // (scrollWidth بيحسب الـ pseudo-elements زي لمعة الشارة فيكسر القياس)
        const tdRect = td.getBoundingClientRect();
        const cs = getComputedStyle(td);
        const padL = parseFloat(cs.paddingLeft) || 0;
        const padR = parseFloat(cs.paddingRight) || 0;
        const boxL = tdRect.left + padL;
        const boxR = tdRect.right - padR;
        let over = 0;
        let worst = '';
        for (const el of td.querySelectorAll('*')) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          const d = Math.max(boxL - r.left, r.right - boxR);
          if (d > over) {
            over = d;
            worst = (el.innerText || '').trim().slice(0, 24) || el.tagName;
          }
        }
        if (over > 2) {
          issues.push('overflow r' + ri + ' c' + ci + ' ' + Math.round(over) + 'px "' + worst + '"');
        }
      });
    });
    const wrap = t.closest('.table-container');
    out.push({
      headers,
      rowCount: rows.length,
      rowHeights: [...new Set(rows.map(r => Math.round(r.getBoundingClientRect().height)))],
      padding: rows[0] ? [...rows[0].children].map(td => getComputedStyle(td).padding) : [],
      direction: getComputedStyle(t).direction,
      tableWidth: Math.round(t.getBoundingClientRect().width),
      containerWidth: wrap ? Math.round(wrap.clientWidth) : null,
      overflowsContainer: wrap ? t.scrollWidth > wrap.clientWidth + 2 : false,
      issues,
    });
  }
  return out;
})()`;

async function main() {
  if (SHOTS) mkdirSync(SHOT_DIR, { recursive: true });
  const browser = await chromium.launch();
  const report = [];

  for (const viewport of VIEWPORTS) {
    const page = await browser.newPage({ viewport });
    for (const path of PAGES) {
      await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
      await page
        .waitForFunction(
          () => {
            const t = document.querySelector('table');
            return !!t && !t.querySelector('.skeleton');
          },
          undefined,
          { timeout: 30_000 },
        )
        .catch(() => {});
      await page.waitForTimeout(2200);
      const tables = await page.evaluate(AUDIT);
      report.push({ path, viewport: `${viewport.width}x${viewport.height}`, tables });
      if (SHOTS) {
        const name =
          `${viewport.width}-` + path.replace(/[\\/]/g, '_').replace(/^_/, '') + '.png';
        await page.screenshot({ path: resolve(SHOT_DIR, name), fullPage: false });
      }
    }
    await page.close();
  }

  await browser.close();
  console.log(JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
