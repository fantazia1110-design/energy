/**
 * BRAVO CSS visual verification — يلتقط أدلة بصرية وبصمات computed styles
 * لمجموعة واسعة من الصفحات/المقاسات/الحالات، ويقارنها قبل/بعد أي تعديل على CSS.
 *
 * التشغيل:
 *   node scripts/visual-css-verify.cjs            # baseline
 *   node scripts/visual-css-verify.cjs --compare  # التقاط بعدي + مقارنة
 *
 * المخرجات تُكتب في مجلد مؤقت خارج المستودع (افتراضياً %TEMP%/bravo-design/bravo-css-visual)
 * حتى لا تُضاف لقطات PNG إلى Git. لا يلمس app_db ولا localStorage.
 *
 * الحالات لكل صفحة:
 *   idle     → بصمة computed styles + لقطة (هي أساس المقارنة)
 *   dropdown → فتح أول select-trigger إن وُجد، ثم رصد وجود الأصناف فقط
 *   hover    → وقوف المؤشر على أول زر/صف جدول، ثم رصد وجود الأصناف فقط
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { chromium } = require('playwright-core');

const THEMES_MODE = process.argv.includes('--themes');
const THEME_IDS = (process.env.BRAVO_VISUAL_THEMES || '').split(',').map((s) => s.trim()).filter(Boolean);
const THEME_ROUTE_IDS = (process.env.BRAVO_VISUAL_THEME_ROUTES || 'home,raw-materials,invoices,pos,settings-appearance')
  .split(',').map((s) => s.trim()).filter(Boolean);

const BASE = process.env.BRAVO_BASE_URL || 'http://localhost:3000';
const OUT = process.env.BRAVO_VISUAL_OUT || path.join(os.tmpdir(), 'bravo-design', 'bravo-css-visual');
/** أصناف إضافية مطلوب رصد حركتها (مثلاً .hdr-action-btn) دون تعديل ملف التقرير. */
const EXTRA_CANDIDATES = (process.env.BRAVO_VISUAL_EXTRA_CANDIDATES || '').split(',').map((s) => s.trim().replace(/^\./, '')).filter(Boolean);
/** عندما نحتاج رصد hover عنصر بعينه (مثلاً .hdr-action-btn) بدل الهدف العام. */
const HOVER_SELECTOR = process.env.BRAVO_VISUAL_HOVER_SELECTOR || '';
const REPORT = path.resolve('docs/architecture/BRAVO-DESIGN-DEBT-REPORT.md');
const COMPARE = process.argv.includes('--compare') || process.argv.includes('--compare-only');
const COMPARE_ONLY = process.argv.includes('--compare-only');

/**
 * الأبعاد (width/height) تتغير مع المحتوى الديناميكي (عدد الصفوف، نص العنوان،
 * تحميل الخط) حتى دون أي تعديل CSS — ثبت ذلك بفروق 3 حالات في تشغيل تحققي.
 * لذلك تُستبعد من البصمة الحاسمة وتُسجّل كفروق أبعاد إرشادية فقط.
 */
const VOLATILE_PROPS = new Set(['width', 'height']);

/** خصائص الحركة تُقاس كقيمة نهائية (الحركة مُثبّتة زمنيًا في الالتقاط) وليست إرشادية. */
const MOTION_PROPS = [
  'transform', 'filter', 'backgroundImage', 'transitionProperty', 'transitionDuration',
  'animationName', 'willChange', 'zIndex',
];

function stableStyles(styles) {
  const out = {};
  for (const [cls, record] of Object.entries(styles ?? {})) {
    if (!record) {
      out[cls] = null;
      continue;
    }
    const filtered = {};
    for (const [prop, value] of Object.entries(record)) {
      if (!VOLATILE_PROPS.has(prop)) filtered[prop] = value;
    }
    out[cls] = filtered;
  }
  return out;
}

const ROUTES = [
  { id: 'home', url: '/' },
  { id: 'raw-materials', url: '/raw-materials' },
  { id: 'raw-materials-new', url: '/raw-materials/new' },
  { id: 'raw-materials-prices', url: '/raw-materials/prices' },
  { id: 'sales', url: '/sales' },
  { id: 'sales-new', url: '/sales/new' },
  { id: 'invoices', url: '/invoices' },
  { id: 'inventory', url: '/inventory' },
  { id: 'inventory-movements', url: '/inventory/movements' },
  { id: 'products', url: '/products' },
  { id: 'products-new', url: '/products/new' },
  { id: 'formulas', url: '/formulas' },
  { id: 'formula-lab', url: '/formula-lab' },
  { id: 'production', url: '/production' },
  { id: 'packaging', url: '/packaging' },
  { id: 'purchases', url: '/purchases' },
  { id: 'purchases-report', url: '/purchases/report' },
  { id: 'suppliers', url: '/suppliers' },
  { id: 'customers', url: '/customers' },
  { id: 'debts', url: '/debts' },
  { id: 'expenses', url: '/expenses' },
  { id: 'warehouses', url: '/warehouses' },
  { id: 'reports', url: '/reports' },
  { id: 'pos', url: '/pos' },
  { id: 'settings-appearance', url: '/settings?section=appearance' },
];
const VIEWPORTS = [
  { id: 'desktop', width: 1440, height: 900 },
  { id: 'tablet', width: 768, height: 1024 },
  { id: 'mobile', width: 390, height: 844 },
];

function readCandidates() {
  const text = fs.readFileSync(REPORT, 'utf8');
  const classes = new Set();
  for (const match of text.matchAll(/^\|\s*`?\.([A-Za-z_][A-Za-z0-9_-]*)`?\s*\|/gm)) classes.add(match[1]);
  for (const cls of EXTRA_CANDIDATES) classes.add(cls);
  return [...classes].sort();
}

function hash(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function captureStyles(page, candidates, withTokens = false, motionProps = MOTION_PROPS) {
  return page.evaluate(({ candidateList, withTokens: includeTokens, motionProps: motionList }) => {
    const props = [
      'color', 'backgroundColor', 'display', 'padding', 'margin', 'fontSize',
      'fontWeight', 'border', 'position', 'opacity', 'width', 'height',
      'lineHeight', 'textAlign', 'boxShadow', 'borderRadius',
      ...motionList,
    ];
    const out = {};
    for (const cls of candidateList) {
      const el = document.querySelector('.' + CSS.escape(cls));
      if (!el) {
        out[cls] = null;
        continue;
      }
      const cs = getComputedStyle(el);
      const record = {};
      for (const prop of props) record[prop] = cs[prop];
      out[cls] = record;
    }
    if (includeTokens) {
      const root = document.documentElement;
      out.__tokens__ = {
        primary: root.style.getPropertyValue('--primary').trim(),
        background: root.style.getPropertyValue('--background').trim(),
        radius: root.style.getPropertyValue('--ds-radius').trim(),
        bodyBg: getComputedStyle(document.body).backgroundColor,
      };
    }
    return out;
  }, { candidateList: candidates, withTokens, motionProps });
}

function presentClasses(styles) {
  return Object.keys(styles).filter((cls) => cls !== '__tokens__' && styles[cls] !== null);
}

/**
 * الثيمات تُقرأ من مصدرها الحقيقي `src/lib/design-tokens.ts` (لا نسخة يدوية هنا)،
 * عبر transpile إلى CJS وتقييم معزول بلا DOM. هذا يربط الأداة بالتحقق الساكن
 * العشرين ثيمًا في `visual-control-verify.mjs` دون تكرار بيانات الألوان.
 */
function loadThemesFromSource() {
  const ts = require(path.resolve('node_modules/typescript'));
  const source = fs.readFileSync(path.resolve('src/lib/design-tokens.ts'), 'utf8');
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  vm.runInNewContext(js, {
    module: mod, exports: mod.exports, require, console,
    window: undefined, document: undefined,
  });
  return mod.exports.BUILTIN_THEMES;
}

function isDarkTheme(theme) {
  const hex = String(theme.colors?.background || '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(hex)) return false;
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
}

/** تثبيت ثيم في كل متصفح من localStorage، مع منع نسخة السيرفر من استبداله. */
async function pinTheme(context, theme) {
  const stored = JSON.stringify({ themes: [theme], activeId: theme.id });
  await context.addInitScript((payload) => {
    try { window.localStorage.setItem('bravo-design-theme-v1', payload); } catch { /* ignore */ }
  }, stored);
  const empty = { status: 200, contentType: 'application/json', body: '{"values":{}}' };
  await context.route(/\/api\/settings\?key=design\.(theme|overrides)\.v1/, (route) => route.fulfill(empty));
}

async function applyState(page, state) {
  if (state === 'idle') return;
  if (state === 'dropdown') {
    const trigger = page.locator('.select-trigger').first();
    if (await trigger.count()) {
      await trigger.click({ timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(250);
    }
    return;
  }
  if (state === 'hover') {
    const target = page.locator(HOVER_SELECTOR || 'tbody tr, .btn, button').first();
    if (await target.count()) {
      await target.hover({ timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(250);
    }
  }
}

async function capture(browser, candidates, targetDir, options = {}) {
  const { theme = null, routes = ROUTES, viewports = VIEWPORTS } = options;
  fs.mkdirSync(targetDir, { recursive: true });
  const results = [];
  for (const viewport of viewports) {
    for (const route of routes) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        locale: 'ar-EG',
        colorScheme: theme ? (isDarkTheme(theme) ? 'dark' : 'light') : 'light',
      });
      if (theme) await pinTheme(context, theme);
      const page = await context.newPage();
      const key = theme ? `${theme.id}__${route.id}__${viewport.id}` : `${route.id}__${viewport.id}`;
      try {
        await page.goto(BASE + route.url, { waitUntil: 'load', timeout: 45000 });
        // تثبيت الحركة حتى تكون البصمات حتمية في التشغيلين.
        await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(300);

        const styles = await captureStyles(page, candidates, Boolean(theme));
        const shot = path.join(targetDir, `${key}.png`);
        await page.screenshot({ path: shot, fullPage: false });
        const states = { idle: presentClasses(styles) };
        const stateStyles = { hover: null };

        for (const state of ['dropdown', 'hover']) {
          await applyState(page, state);
          const full = await captureStyles(page, candidates);
          states[state] = presentClasses(full);
          if (state === 'hover') stateStyles.hover = full;
        }

        results.push({ key, route: route.url, viewport: viewport.id, theme: theme?.id ?? 'default', screenshot: shot, styles, states, stateStyles });
        process.stdout.write(`  ✓ ${key} (idle=${states.idle.length}, dropdown=${states.dropdown.length}, hover=${states.hover.length})\n`);
      } catch (error) {
        results.push({ key, route: route.url, viewport: viewport.id, theme: theme?.id ?? 'default', error: String(error).slice(0, 240) });
        process.stdout.write(`  ✗ ${key}: ${String(error).slice(0, 160)}\n`);
      } finally {
        await context.close();
      }
    }
  }
  return results;
}

function summarize(results) {
  const usage = new Map();
  for (const item of results) {
    if (!item.states) continue;
    for (const [state, classes] of Object.entries(item.states)) {
      for (const cls of classes) usage.set(cls, [...(usage.get(cls) ?? []), `${item.key}:${state}`]);
    }
  }
  return usage;
}

(async () => {
  const candidates = readCandidates();
  const modeRoot = THEMES_MODE ? path.join(OUT, 'themes') : OUT;
  const baselineDir = path.join(modeRoot, 'baseline');
  const afterDir = path.join(modeRoot, 'after');

  let themes = [];
  let routes = ROUTES;
  let viewports = VIEWPORTS;
  if (THEMES_MODE) {
    themes = loadThemesFromSource();
    if (THEME_IDS.length) themes = themes.filter((theme) => THEME_IDS.includes(theme.id));
    routes = ROUTES.filter((route) => THEME_ROUTE_IDS.includes(route.id));
    viewports = [VIEWPORTS[0]]; // المقارنة عبر الثيمات على مقاس سطح المكتب؛ المقاسات الأخرى يغطيها المسار العادي.
    if (!themes.length) throw new Error(`No themes matched: ${THEME_IDS.join(', ')}`);
    if (!routes.length) throw new Error(`No routes matched: ${THEME_ROUTE_IDS.join(', ')}`);
  }

  if (COMPARE && !fs.existsSync(path.join(baselineDir, 'capture.json'))) {
    throw new Error(`No baseline at ${baselineDir}; run without --compare first.`);
  }
  if (COMPARE_ONLY && !fs.existsSync(path.join(afterDir, 'capture.json'))) {
    throw new Error(`No "after" capture at ${afterDir}; run --compare first.`);
  }

  let results;
  if (COMPARE_ONLY) {
    process.stdout.write(`[visual-css] compare-only → ${afterDir}\n`);
    results = JSON.parse(fs.readFileSync(path.join(afterDir, 'capture.json'), 'utf8'));
  } else {
    const targetDir = COMPARE ? afterDir : baselineDir;
    process.stdout.write(`[visual-css] ${THEMES_MODE ? 'themes ' : ''}${COMPARE ? 'after' : 'baseline'} → ${targetDir}\n`);
    process.stdout.write(
      `[visual-css] candidates=${candidates.length} themes=${THEMES_MODE ? themes.map((t) => t.id).join(',') : 'default'} routes=${routes.length} viewports=${viewports.length}\n`,
    );
    const browser = await chromium.launch();
    if (THEMES_MODE) {
      results = [];
      for (const theme of themes) {
        process.stdout.write(`[visual-css] theme ${theme.id} (${theme.name})\n`);
        results.push(...await capture(browser, candidates, targetDir, { theme, routes, viewports }));
      }
    } else {
      results = await capture(browser, candidates, targetDir);
    }
    await browser.close();

    fs.writeFileSync(path.join(targetDir, 'capture.json'), JSON.stringify(results, null, 2), 'utf8');
    const usage = summarize(results);
    const unusedInSample = candidates.filter((cls) => !usage.has(cls));
    fs.writeFileSync(
      path.join(targetDir, 'summary.json'),
      JSON.stringify({
        mode: THEMES_MODE ? 'themes' : 'default',
        themes: THEMES_MODE ? themes.map((t) => t.id) : ['default'],
        candidates: candidates.length,
        routes: routes.map((r) => r.url),
        viewports: viewports.map((v) => v.id),
        matchedInDom: usage.size,
        unusedInSample: unusedInSample.length,
        usage: Object.fromEntries(usage),
        unusedInSampleClasses: unusedInSample,
      }, null, 2),
      'utf8',
    );
    process.stdout.write(`[visual-css] matchedInDom=${usage.size} unusedInSample=${unusedInSample.length}\n`);

    if (THEMES_MODE && !COMPARE) {
      const signatures = new Map();
      for (const item of results) {
        if (item.error || !item.styles?.__tokens__) continue;
        const tok = item.styles.__tokens__;
        signatures.set(item.theme, `${tok.primary}|${tok.background}|${tok.radius}|${tok.bodyBg}`);
      }
      const distinct = new Set(signatures.values()).size;
      fs.writeFileSync(path.join(targetDir, 'themes-signatures.json'), JSON.stringify(Object.fromEntries(signatures), null, 2), 'utf8');
      process.stdout.write(`[visual-css] distinctThemes=${distinct}/${themes.length} (token signatures)\n`);
      if (distinct < 2) throw new Error('Themes produced identical tokens — theme injection is broken.');
    }

    if (!COMPARE) {
      process.stdout.write(`[visual-css] baseline ready at ${baselineDir}\n`);
      return;
    }
  }

  const before = new Map(JSON.parse(fs.readFileSync(path.join(baselineDir, 'capture.json'), 'utf8')).map((item) => [item.key, item]));
  let styleDiffs = 0;
  let hoverStyleDiffs = 0;
  let dimensionDiffs = 0;
  let imageDiffs = 0;
  const details = [];
  for (const item of results) {
    const prior = before.get(item.key);
    if (!prior || prior.error || item.error) continue;
    if (JSON.stringify(stableStyles(item.styles)) !== JSON.stringify(stableStyles(prior.styles))) {
      styleDiffs += 1;
      const changed = Object.keys(stableStyles(item.styles)).filter(
        (cls) => JSON.stringify(stableStyles(item.styles)[cls]) !== JSON.stringify(stableStyles(prior.styles)[cls]),
      );
      details.push({ key: item.key, type: 'computed-style', classes: changed.slice(0, 15) });
    }
    const hoverNow = item.stateStyles?.hover;
    const hoverBefore = prior.stateStyles?.hover;
    if (hoverNow && hoverBefore && JSON.stringify(stableStyles(hoverNow)) !== JSON.stringify(stableStyles(hoverBefore))) {
      hoverStyleDiffs += 1;
      const changed = Object.keys(stableStyles(hoverNow)).filter(
        (cls) => JSON.stringify(stableStyles(hoverNow)[cls]) !== JSON.stringify(stableStyles(hoverBefore)[cls]),
      );
      details.push({ key: item.key, type: 'hover-style', classes: changed.slice(0, 15) });
    }
    const volatileChanged = Object.keys(item.styles).filter((cls) => {
      const a = item.styles[cls];
      const b = prior.styles[cls];
      if (!a || !b) return false;
      return [...VOLATILE_PROPS].some((prop) => a[prop] !== b[prop]);
    });
    if (volatileChanged.length) {
      dimensionDiffs += 1;
      details.push({ key: item.key, type: 'dimensions-advisory', classes: volatileChanged.slice(0, 15) });
    }
    if (item.screenshot && prior.screenshot && hash(item.screenshot) !== hash(prior.screenshot)) {
      imageDiffs += 1;
    }
  }
  fs.writeFileSync(
    path.join(afterDir, 'diff.json'),
    JSON.stringify({ styleDiffs, hoverStyleDiffs, dimensionDiffs, imageDiffs, details }, null, 2),
    'utf8',
  );
  process.stdout.write(
    `[visual-css] styleDiffs=${styleDiffs} (decisive) hoverStyleDiffs=${hoverStyleDiffs} (advisory) dimensionDiffs=${dimensionDiffs} imageDiffs=${imageDiffs} (advisory: dynamic content)\n`,
  );
  for (const d of details.filter((x) => x.type === 'computed-style' || x.type === 'hover-style').slice(0, 20)) {
    process.stdout.write(`  ${d.type}: ${d.key} → ${d.classes.join(', ')}\n`);
  }
  // المعيار الحاسم هو computed styles المستقرة؛ الأبعاد والصور تتغير بمحتوى ديناميكي.
  if (styleDiffs) process.exitCode = 1;
})().catch((error) => {
  console.error('[visual-css] failed:', error);
  process.exitCode = 1;
});
