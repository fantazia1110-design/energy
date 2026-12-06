/**
 * لقطة computed styles لكل عنصر (بمفتاح مسار DOM) — تُستخدم لإثبات "صفر تغيير بصري".
 * المسارات: إما أسماء معرفة داخل ALL_ROUTES، أو مسار خام يبدأ بـ `/` (مثل `/templates` أو
 * `/print/purchase-order/<id>`). المسارات ذات المعرّفات الديناميكية تُمرَّر صريحًا.
 * الاستخدام:
 *   node scripts/tests/visual-parity-snapshot.cjs --out file.json [--routes a,b,/raw/path] [--base http://127.0.0.1:3000]
 */
const fs = require('fs');
const { chromium } = require('playwright-core');

const ALL_ROUTES = {
  home: '/', 'raw-materials': '/raw-materials', 'raw-materials-new': '/raw-materials/new',
  'raw-materials-prices': '/raw-materials/prices', sales: '/sales', 'sales-new': '/sales/new',
  invoices: '/invoices', inventory: '/inventory', 'inventory-movements': '/inventory/movements',
  products: '/products', 'products-new': '/products/new', formulas: '/formulas',
  'formula-lab': '/formula-lab', production: '/production', packaging: '/packaging',
  purchases: '/purchases', 'purchases-report': '/purchases/report', suppliers: '/suppliers',
  customers: '/customers', debts: '/debts', expenses: '/expenses', warehouses: '/warehouses',
  reports: '/reports', pos: '/pos', 'settings-appearance': '/settings?section=appearance',
  templates: '/templates', 'formulas-new': '/formulas/new', 'formulas-categories': '/formulas/categories',
};
const VIEWPORTS = [
  { id: 'desktop', width: 1440, height: 900 },
  { id: 'mobile', width: 390, height: 844 },
];
const PROPS = ['color', 'backgroundColor', 'backgroundImage', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'boxShadow', 'fill', 'stroke', 'opacity', 'outlineColor', 'fontSize', 'fontWeight', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'display', 'gap', 'rowGap', 'columnGap', 'borderRadius', 'width', 'height', 'minWidth', 'minHeight', 'lineHeight', 'textAlign', 'position', 'flexDirection', 'alignItems', 'justifyContent', 'gridTemplateColumns'];

const COLLECT = `(props) => {
  const out = {};
  const pathOf = (el) => {
    const parts = [];
    let node = el;
    while (node && node.nodeType === 1) {
      let i = 1;
      let sib = node.previousElementSibling;
      while (sib) { if (sib.tagName === node.tagName) i += 1; sib = sib.previousElementSibling; }
      parts.push(node.tagName.toLowerCase() + '[' + i + ']');
      node = node.parentElement;
    }
    return parts.reverse().join('>');
  };
  for (const el of document.querySelectorAll('body *')) {
    if (/^(SCRIPT|STYLE|LINK|META|TEMPLATE)$/.test(el.tagName)) continue;
    const cs = getComputedStyle(el);
    const rec = [];
    for (const p of props) rec.push(cs[p]);
    for (const pe of ['::before', '::after']) {
      const ps = getComputedStyle(el, pe);
      if (ps && ps.content && ps.content !== 'none' && ps.content !== 'normal') rec.push(pe, ps.backgroundColor, ps.backgroundImage, ps.color);
    }
    out[pathOf(el)] = rec.join('|');
  }
  return out;
}`;

function argOf(flag, fallback) {
  const i = process.argv.indexOf(flag);
  return i === -1 ? fallback : process.argv[i + 1];
}

(async () => {
  const out = argOf('--out');
  if (!out) throw new Error('missing --out');
  const base = argOf('--base', process.env.BRAVO_BASE_URL || 'http://127.0.0.1:3000');
  const routesArg = argOf('--routes', '');
  const ids = routesArg ? routesArg.split(',').map((s) => s.trim()).filter(Boolean) : Object.keys(ALL_ROUTES);
  const entries = ids.map((id) => ({ id, url: ALL_ROUTES[id] || (id.startsWith('/') ? id : null) }));
  const unknown = entries.filter((e) => !e.url);
  if (unknown.length) throw new Error('unknown route ids: ' + unknown.map((e) => e.id).join(','));
  const viewportsArg = argOf('--viewports', 'desktop,mobile');
  const vps = VIEWPORTS.filter((v) => viewportsArg.split(',').includes(v.id));

  const browser = await chromium.launch();
  const result = {};
  for (const vp of vps) {
    for (const { id, url } of entries) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, locale: 'ar-EG' });
      const page = await context.newPage();
      await page.goto(base + url, { waitUntil: 'load', timeout: 60000 });
      await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.waitForTimeout(600);
      result[`${id}__${vp.id}`] = await page.evaluate(`(${COLLECT})(${JSON.stringify(PROPS)})`);
      await context.close();
      console.log(`captured ${id}__${vp.id}`);
    }
  }
  await browser.close();
  fs.writeFileSync(out, JSON.stringify(result), 'utf8');
  console.log(`written ${out} routes=${Object.keys(result).length}`);
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
