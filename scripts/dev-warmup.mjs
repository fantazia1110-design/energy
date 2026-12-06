/**
 * تسخين (warmup) routes التطبيق بعد استعداد next dev —
 * عشان أول مرة تتنقل فيها بين الأقسام متاخدش وقت الترجمة
 * (Compiling ...) . بيجيب كل صفحة قسم مرة واحدة في الخلفية
 * بترتيب محدود، ويسيبها مترجمة جاهزة في الذاكرة.
 *
 *   node scripts/dev-warmup.cjs [--port 3000]
 */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const args = process.argv.slice(2);
const portIdx = args.indexOf('--port');
const port = portIdx !== -1 && args[portIdx + 1] ? Number(args[portIdx + 1]) : 3000;
const BASE = `http://localhost:${port}`;

const MODULES = ['/detergents', '/cosmetics', '/perfumes'];
const SECTION_SUB = [
  '/raw-materials',
  '/raw-materials/prices',
  '/formulas',
  '/formulas/categories',
  '/formula-lab',
  '/products',
  '/production',
  '/inventory',
  '/inventory/add',
  '/inventory/movements',
  '/sales',
  '/invoices',
  '/customers',
  '/debts',
  '/debts/collect',
  '/expenses',
  '/reports',
];
const GLOBAL = ['/', '/settings', '/academy', '/books'];

/* الـ API routes الوحيدة بتترجم كمان أول مرة المتصفح يستدعيها من الصفحة
   (useSectionList بتجيب data بـ ?section=) — لو مترجمةش نقرة القسم
   لسه هتبقى واقفة. بنسخنها لكل وحدة. */
const MODULE_SECTION_IDS = ['detergents', 'cosmetics', 'perfumes'];
const API_BY_SECTION = MODULE_SECTION_IDS.flatMap((s) => [
  `/api/raw-materials?section=${s}`,
  `/api/raw-material-form-options?section=${s}`,
  `/api/products?section=${s}`,
  `/api/production-batches?section=${s}`,
  `/api/formulas?section=${s}`,
  `/api/categories?section=${s}`,
  `/api/customers?section=${s}`,
  `/api/invoices?section=${s}`,
  `/api/expenses?section=${s}`,
  `/api/suppliers?section=${s}`,
  `/api/units?section=${s}`,
  `/api/rates?section=${s}`,
]);
const API_GLOBAL = ['/api/health', '/api/rates', '/api/currencies'];

const routes = [
  ...GLOBAL,
  ...MODULES.flatMap((m) => [m, ...SECTION_SUB.map((s) => `${m}${s}`)]),
  ...API_BY_SECTION,
  ...API_GLOBAL,
];

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchRoute(pathname) {
  try {
    const res = await fetch(`${BASE}${pathname}`, { redirect: 'follow' });
    return { pathname, ok: res.ok || res.status === 404, status: res.status };
  } catch {
    return { pathname, ok: false, status: 0 };
  }
}

async function main() {
  console.log(`[warmup] waiting for ${BASE} ...`);
  let ready = false;
  for (let i = 0; i < 300; i++) {
    try {
      const r = await fetch(BASE + '/');
      if (r.status === 200) {
        ready = true;
        break;
      }
    } catch {
      /* still booting */
    }
    await wait(1000);
  }
  if (!ready) {
    console.log('[warmup] server not ready after 5min — skipping.');
    return;
  }
  console.log(`[warmup] server ready — warming ${routes.length} routes ...`);

  /* concurrency ~2 حتى لا نثقل السيرفر بالـ compile المتوازية */
  const results = [];
  let idx = 0;
  async function worker() {
    while (idx < routes.length) {
      const cur = idx++;
      const r = await fetchRoute(routes[cur]);
      if (!r.ok) results.push(r);
      if (cur > 0 && cur % 15 === 0) console.log(`[warmup] ${cur}/${routes.length}`);
    }
  }
  await Promise.all([worker(), worker()]);
  console.log(`[warmup] done — ${routes.length - results.length}/${routes.length} ok.`);
  if (results.length) {
    console.log('[warmup] failures (ignored):', results.map((r) => `${r.pathname}:${r.status}`).join(', '));
  }
}

main().catch((e) => {
  console.error('[warmup] error:', e.message);
});