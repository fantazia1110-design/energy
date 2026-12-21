#!/usr/bin/env node
/**
 * BRAVO — UI acceptance audit (final design-system gate).
 *
 * Visits every page/section/tab/modal/dropdown state discoverable in
 * scripts/ui-acceptance-routes.json, in both display modes
 * (phone | desktop-phone — src/lib/display-mode.ts: localStorage
 * `bravo.displayMode.v1`, DB setting `design.display_mode.v1`) and both
 * viewports (phone 390 / desktop 1280), screenshots each state, and checks:
 *   horizontal overflow · clipped text (scroll > client) · white-on-white /
 *   low-contrast text vs effective background · overlapping interactive
 *   elements & text · dropdown-arrow overlap · empty/broken images ·
 *   console/page errors · HTTP 5xx · login redirects · blank pages ·
 *   display-mode mismatch.
 *
 * Usage:
 *   node scripts/ui-acceptance-audit.mjs --list            # no server needed
 *   BASE_URL=http://127.0.0.1:3100 BRAVO_AUDIT_EMAIL=… BRAVO_AUDIT_PASSWORD=… \
 *     node scripts/ui-acceptance-audit.mjs
 *   node scripts/ui-acceptance-audit.mjs --base https://… --section detergents \
 *     --route formula-lab --matrix smart --limit 20
 *
 * Flags:
 *   --list                 print expanded route/state matrix, exit 0
 *   --base URL             (env BASE_URL, default http://127.0.0.1:3100)
 *   --out DIR              (default ~/workspace/your_files/bravo-acceptance-final)
 *   --section a,b          detergents,cosmetics,perfumes,global
 *   --route SUBSTR         only routes whose path contains SUBSTR (repeatable)
 *   --group NAME           section|global|settings|reports|legacy
 *   --viewports phone,desktop
 *   --modes phone,desktop-phone
 *   --matrix full|smart    full = every viewport×mode (default);
 *                          smart = phone×both modes + desktop×desktop-phone
 *   --limit N              cap route count (after filters/chunk)
 *   --offset N             skip first N routes (after filters)
 *   --chunk I/N            audit only chunk I of N (1-based, deterministic
 *                          slice of the filtered route list; default --out
 *                          gets a -chunk-I-of-N suffix so chunks never
 *                          overwrite each other)
 *   --small                small-batch preset for this environment:
 *                          --concurrency 2 --shots none (explicit flags win)
 *   --concurrency N        parallel contexts (default 4; 2 with --small)
 *   --no-interactions      skip tab/dropdown/modal state discovery
 *   --max-tabs N --max-dropdowns N --max-modals N
 *   --shots all|defects|none   (default all; none with --small)
 *   --id kind=value        id for {id} routes (repeatable; kind@section=value)
 *   --ids-file FILE        JSON {"kind@section":"uuid",…} merged under --id
 *   --require-auth         exit 2 if login env missing/fails
 *   --strict-ids           unresolved {id} routes count as defects
 *   --strict-known         known white-on-amber counts as a defect
 *                          (default: separate `known-white-on-amber` warning)
 *   --min-contrast N       WCAG ratio threshold (default 4.5; large text 3)
 *   --timeout MS           per-navigation timeout (default 30000)
 *   --help                 print usage, exit 0
 *
 * Known false positives are suppressed and counted in the report
 * (`suppressed` in report.json), per docs/DESIGN-SYSTEM-BATCH2-TRIAGE-AR.md
 * §4-§5 batch C: nav-caret inside its nav link, fixed bottom-nav over
 * scrollable content, clipped-text <=6px or scroll==2x client, sandbox
 * ERR_TUNNEL console errors, contrast measured mid entry-animation
 * (ancestor opacity<1 with a running animation). Elements under
 * [data-audit-ignore] are skipped entirely. Real defects still count.
 * report.json/report.md are flushed every 10 states (partial:true) so a
 * killed chunk keeps its progress.
 *
 * Env: BASE_URL, BRAVO_AUDIT_EMAIL, BRAVO_AUDIT_PASSWORD,
 *      BRAVO_AUDIT_ID_<KIND> (e.g. BRAVO_AUDIT_ID_SUPPLIERS=12)
 *
 * Exit: 0 clean · 1 defects found · 2 usage/auth/server error.
 * Writes <out>/report.json + <out>/report.md + screenshots.
 * Read-only against the app: never clicks save/delete/confirm/pay/logout.
 */
import { readFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROUTES = JSON.parse(readFileSync(join(HERE, 'ui-acceptance-routes.json'), 'utf8'));

/* ───────────────────────── args ───────────────────────── */
const argv = process.argv.slice(2);
const arg = (name, dflt = null) => {
  const i = argv.lastIndexOf(`--${name}`);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : dflt;
};
const flag = (name) => argv.includes(`--${name}`);
const multi = (name) => argv.flatMap((a, i) => (a === `--${name}` && argv[i + 1] ? [argv[i + 1]] : []));
const csv = (v) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : null);

const KNOWN_FLAGS = ['list', 'base', 'out', 'section', 'route', 'group', 'viewports', 'modes',
  'matrix', 'limit', 'offset', 'chunk', 'small', 'concurrency', 'no-interactions', 'max-tabs',
  'max-dropdowns', 'max-modals', 'shots', 'id', 'ids-file', 'require-auth', 'strict-ids',
  'strict-known', 'min-contrast', 'timeout', 'help', 'h'];
for (const a of argv) if (a.startsWith('--') && !KNOWN_FLAGS.includes(a.slice(2)))
  console.error(`warning: unknown flag ${a} (ignored) — see --help`);

if (flag('help') || flag('h')) {
  console.log(`BRAVO UI acceptance audit — see header of scripts/ui-acceptance-audit.mjs for full docs.
  --list                       print route/state matrix, exit 0 (no server)
  --base URL                   default env BASE_URL or http://127.0.0.1:3100
  --out DIR                    report/screenshot dir
  --section a,b --group NAME --route SUBSTR (repeatable)   route filters
  --viewports phone,desktop --modes phone,desktop-phone
  --matrix full|smart          smart = phone×both modes + desktop×desktop-phone
  --chunk I/N --offset N --limit N    deterministic slice of filtered routes
  --small                      preset: --concurrency 2 --shots none
  --concurrency N --shots all|defects|none
  --no-interactions --max-tabs N --max-dropdowns N --max-modals N
  --id kind@section=uuid (repeatable) | --ids-file ids.json
  --require-auth --strict-ids --strict-known --min-contrast N --timeout MS
Env: BASE_URL, BRAVO_AUDIT_EMAIL, BRAVO_AUDIT_PASSWORD, BRAVO_AUDIT_ID_<KIND>
Exit: 0 clean · 1 defects · 2 usage/auth/server error.`);
  process.exit(0);
}

const small = flag('small');
let chunk = null;
if (arg('chunk')) {
  const m = /^(\d+)\/(\d+)$/.exec(arg('chunk'));
  if (!m || Number(m[1]) < 1 || Number(m[1]) > Number(m[2])) {
    console.error(`--chunk must be I/N with 1<=I<=N, got "${arg('chunk')}"`); process.exit(2);
  }
  chunk = { index: Number(m[1]), total: Number(m[2]) };
}
let fileIds = {};
if (arg('ids-file')) {
  try { fileIds = JSON.parse(readFileSync(resolve(arg('ids-file')), 'utf8')); }
  catch (e) { console.error(`--ids-file unreadable/invalid JSON: ${e.message}`); process.exit(2); }
}

const OPT = {
  list: flag('list'),
  base: (arg('base') || process.env.BASE_URL || 'http://127.0.0.1:3100').replace(/\/$/, ''),
  out: resolve(arg('out') || join(homedir(),
    `workspace/your_files/bravo-acceptance-final${chunk ? `-chunk-${chunk.index}-of-${chunk.total}` : ''}`)),
  sections: csv(arg('section')),
  routeFilters: multi('route'),
  group: arg('group'),
  viewports: csv(arg('viewports')) || ['phone', 'desktop'],
  modes: csv(arg('modes')) || ['phone', 'desktop-phone'],
  matrix: arg('matrix', 'full'),
  limit: Number(arg('limit', 0)) || 0,
  offset: Math.max(0, Number(arg('offset', 0)) || 0),
  chunk, small,
  concurrency: Math.max(1, Number(arg('concurrency', small ? 2 : 4)) || (small ? 2 : 4)),
  interactions: !flag('no-interactions'),
  maxTabs: Number(arg('max-tabs', 20)),
  maxDropdowns: Number(arg('max-dropdowns', 8)),
  maxModals: Number(arg('max-modals', 4)),
  shots: arg('shots', small ? 'none' : 'all'),
  requireAuth: flag('require-auth'),
  strictIds: flag('strict-ids'),
  strictKnown: flag('strict-known'),
  timeout: Number(arg('timeout', 30000)),
  minContrast: Number(arg('min-contrast', 4.5)),
  ids: { ...fileIds,
    ...Object.fromEntries(multi('id').map((s) => { const i = s.indexOf('='); return [s.slice(0, i), s.slice(i + 1)]; })) },
};
for (const [name, v, ok] of [['--matrix', OPT.matrix, ['full', 'smart']],
  ['--shots', OPT.shots, ['all', 'defects', 'none']],
  ['--viewports', OPT.viewports, ['phone', 'desktop']],
  ['--modes', OPT.modes, ['phone', 'desktop-phone']]]) {
  const bad = (Array.isArray(v) ? v : [v]).filter((x) => !ok.includes(x));
  if (bad.length) { console.error(`${name}: invalid value(s) ${bad.join(',')} (allowed: ${ok.join('|')})`); process.exit(2); }
}
const VIEWPORTS = { phone: { width: 390, height: 844 }, desktop: { width: 1280, height: 800 } };
const combos = () => {
  const all = [];
  for (const v of OPT.viewports) for (const m of OPT.modes) all.push({ viewport: v, mode: m });
  return OPT.matrix === 'smart'
    ? all.filter((c) => c.viewport === 'phone' || c.mode === 'desktop-phone')
    : all;
};

/* ───────────────────────── route expansion ───────────────────────── */
function expandRoutes() {
  const out = [];
  for (const section of ROUTES.sections) {
    for (const r of ROUTES.sectionRoutes)
      out.push({ ...r, section, group: 'section', url: `/${section}${r.path}` });
    for (const t of ROUTES.reportTypes)
      out.push({ path: `/reports/${t}`, name: `تقرير ${t}`, section, group: 'reports', url: `/${section}/reports/${t}` });
  }
  for (const r of ROUTES.globalRoutes)
    out.push({ ...r, section: 'global', group: r.legacy ? 'legacy' : 'global', url: r.path });
  for (const s of ROUTES.settingsSections)
    out.push({ path: `/settings?section=${s.id}`, name: `الإعدادات: ${s.title}`, section: 'global', group: 'settings', url: `/settings?section=${s.id}` });
  return out;
}
function filteredRoutes() {
  let routes = expandRoutes();
  if (OPT.sections) routes = routes.filter((r) => OPT.sections.includes(r.section));
  if (OPT.group) routes = routes.filter((r) => r.group === OPT.group);
  if (OPT.routeFilters.length) routes = routes.filter((r) => OPT.routeFilters.some((f) => r.url.includes(f)));
  if (OPT.offset) routes = routes.slice(OPT.offset);
  if (OPT.chunk) {
    const size = Math.ceil(routes.length / OPT.chunk.total);
    routes = routes.slice((OPT.chunk.index - 1) * size, OPT.chunk.index * size);
  }
  if (OPT.limit) routes = routes.slice(0, OPT.limit);
  return routes;
}

if (OPT.list) {
  const routes = filteredRoutes();
  const cs = combos();
  for (const r of routes)
    console.log(`${r.section.padEnd(10)} ${r.group.padEnd(8)} ${r.url}${r.idKind ? `  [{id}:${r.idKind}]` : ''}  — ${r.name}`);
  console.log(`\nroutes=${routes.length} (section=${routes.filter((r) => r.group === 'section').length}` +
    ` reports=${routes.filter((r) => r.group === 'reports').length} settings=${routes.filter((r) => r.group === 'settings').length}` +
    ` global=${routes.filter((r) => r.group === 'global').length} legacy=${routes.filter((r) => r.group === 'legacy').length}` +
    ` dynamic-id=${routes.filter((r) => r.idKind).length})`);
  console.log(`matrix=${OPT.matrix} combos=${cs.map((c) => `${c.viewport}${VIEWPORTS[c.viewport].width}×${c.mode}`).join(', ')}`);
  console.log(`page loads (before tab/dropdown/modal states) = ${routes.length * cs.length}`);
  console.log(`interactions=${OPT.interactions ? `tabs≤${OPT.maxTabs} dropdowns≤${OPT.maxDropdowns} modals≤${OPT.maxModals} per page` : 'off'}`);
  console.log(`chunk=${OPT.chunk ? `${OPT.chunk.index}/${OPT.chunk.total}` : 'none'} offset=${OPT.offset} limit=${OPT.limit || 'none'}` +
    ` small=${OPT.small} concurrency=${OPT.concurrency} shots=${OPT.shots} ids-provided=${Object.keys(OPT.ids).length}`);
  console.log(`base=${OPT.base} out=${OPT.out}`);
  process.exit(0);
}

/* ───────────────────────── in-page audit (self-contained) ───────────────────────── */
function auditInPage({ minContrast = 4.5, strictKnown = false } = {}) {
  const defects = [], warnings = [];
  const suppressed = {};   // known false positives, counted not reported as defects
  const suppress = (k) => { suppressed[k] = (suppressed[k] || 0) + 1; };
  const vw = window.innerWidth, vh = window.innerHeight;
  const txt = (el) => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const desc = (el) => {
    const cls = (typeof el.className === 'string' ? el.className : '').split(/\s+/).filter(Boolean).slice(0, 3).join('.');
    return `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${cls ? '.' + cls : ''}${txt(el) ? ` "${txt(el)}"` : ''}`;
  };
  const visible = (el) => {
    if (el.closest('[hidden],[inert],[aria-hidden="true"]')) return false;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const rectOf = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; };
  const all = [...document.querySelectorAll('body *')].filter((el) =>
    !['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'PATH'].includes(el.tagName) && !el.closest('[data-audit-ignore]'));
  const vis = all.filter(visible);

  /* 1 ─ horizontal overflow */
  const docW = Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth || 0);
  if (docW > vw + 1) defects.push({ type: 'horizontal-overflow', detail: `document scrollWidth ${docW} > viewport ${vw}` });
  const inScrollerX = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const o = getComputedStyle(p).overflowX;
      if (o === 'auto' || o === 'scroll') return true;
    }
    return false;
  };
  let offenders = 0;
  for (const el of vis) {
    const r = el.getBoundingClientRect();
    if ((r.right > vw + 2 || r.left < -2) && r.width <= vw * 1.5 && !inScrollerX(el)) {
      if (getComputedStyle(el).position === 'fixed' && r.left >= vw) continue; // off-canvas drawer
      if (++offenders <= 12) defects.push({ type: 'element-outside-viewport', element: desc(el), rect: rectOf(el), detail: `left=${Math.round(r.left)} right=${Math.round(r.right)} vw=${vw}` });
    }
  }

  /* 2 ─ clipped text */
  for (const el of vis) {
    if (['INPUT', 'TEXTAREA', 'SELECT', 'OPTION', 'IMG', 'VIDEO', 'CANVAS'].includes(el.tagName)) continue;
    if (el.classList?.contains('sr-only') || el.classList?.contains('visually-hidden')) continue;
    const directText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!directText) continue;
    const s = getComputedStyle(el);
    // triage §4: <=6px is border/line-height noise; scroll==2x client is a
    // scaled desktop-phone measurement artifact — neither is visible clipping
    const axis = (scroll, client) => {
      if (scroll <= client + 2) return false;
      if (scroll <= client + 6) { suppress('clipped-text<=6px'); return false; }
      if (Math.abs(scroll - 2 * client) <= 2) { suppress('clipped-text-scroll=2x-client'); return false; }
      return true;
    };
    const clipX = (s.overflowX === 'hidden' || s.overflowX === 'clip') && axis(el.scrollWidth, el.clientWidth);
    const clipY = (s.overflowY === 'hidden' || s.overflowY === 'clip') && axis(el.scrollHeight, el.clientHeight);
    if (!clipX && !clipY) continue;
    const ellipsis = s.textOverflow === 'ellipsis';
    const item = { type: 'clipped-text', element: desc(el), rect: rectOf(el),
      detail: `${clipX ? `scrollW ${el.scrollWidth}>clientW ${el.clientWidth}` : ''}${clipY ? ` scrollH ${el.scrollHeight}>clientH ${el.clientHeight}` : ''}${ellipsis ? ' (ellipsis)' : ''}` };
    if (ellipsis && el.title) warnings.push(item); else defects.push(item);
  }

  /* 3 ─ contrast vs effective background */
  const parse = (c) => {
    const str = c || '';
    let m = /rgba?\(([^)]+)\)/.exec(str);
    if (m) { const q = m[1].split(/[,/]/).map((x) => parseFloat(x));
      return { r: q[0], g: q[1], b: q[2], a: q[3] === undefined ? 1 : q[3] }; }
    m = /color\(srgb\s+([^)]+)\)/.exec(str);
    if (m) { const q = m[1].split(/[\s/]+/).filter(Boolean).map((x) => parseFloat(x));
      return { r: q[0] * 255, g: q[1] * 255, b: q[2] * 255, a: q[3] === undefined ? 1 : q[3] }; }
    m = /oklch\(([^)]+)\)/.exec(str);
    if (m) {
      const q = m[1].split(/[\s/]+/).filter(Boolean);
      const L = parseFloat(q[0]) / (String(q[0]).includes('%') ? 100 : 1);
      const C = parseFloat(q[1]), H = parseFloat(q[2]) * Math.PI / 180;
      const aL = C * Math.cos(H), bL = C * Math.sin(H);
      const l = (L + 0.3963377774 * aL + 0.2158037573 * bL) ** 3;
      const mm = (L - 0.1055613458 * aL - 0.0638541728 * bL) ** 3;
      const s2 = (L - 0.0894841775 * aL - 1.2914855480 * bL) ** 3;
      const lin = [4.0767416621*l-3.3077115913*mm+0.2309699292*s2,
        -1.2684380046*l+2.6097574011*mm-0.3413193965*s2,
        -0.0041960863*l-0.7034186147*mm+1.7076147010*s2];
      const gam = (v) => Math.max(0, Math.min(255, 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055)));
      return { r: gam(lin[0]), g: gam(lin[1]), b: gam(lin[2]), a: q[3] === undefined ? 1 : parseFloat(q[3]) }; }
    return null; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  let indeterminate = 0;
  for (const el of vis) {
    const directText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    // skip wrappers whose visible text lives in a child element (checked there)
    const childText = [...el.children].some((c) => (c.innerText || '').trim());
    if (!directText || childText || el.closest('[aria-hidden="true"],[disabled],[aria-disabled="true"]')) continue; // WCAG exempts disabled controls
    const s = getComputedStyle(el);
    const fg = parse(s.color); if (!fg) continue;
    // composite background up the ancestor chain; a gradient layer paints
    // OVER background-color, so its stops (not the color beneath) are the bg
    let bg = null, stops = null, imageBg = false, opacity = 1;
    for (let p = el; p; p = p.parentElement) {
      const ps = getComputedStyle(p);
      opacity *= Number(ps.opacity) || 1;
      if (!stops && ps.backgroundImage && ps.backgroundImage !== 'none') {
        if (/url\(/.test(ps.backgroundImage)) imageBg = true;
        else {
          const found = [...ps.backgroundImage.matchAll(/rgba?\([^)]+\)|color\(srgb[^)]+\)|oklch\([^)]+\)/g)].map((m) => parse(m[0])).filter(Boolean);
          if (found.length) stops = found;
        }
      }
      const c = parse(ps.backgroundColor);
      if (c && c.a > 0) { bg = bg ? over(bg, c) : c; if (bg.a >= 0.999 && (stops || imageBg || p === el || true)) break; }
      if (stops && stops.every((x) => x.a >= 0.999)) break;
    }
    if (imageBg && !stops) { indeterminate++; continue; }
    const base = bg && bg.a >= 0.999 ? bg : over(bg || { r: 0, g: 0, b: 0, a: 0 }, { r: 255, g: 255, b: 255, a: 1 });
    const candidates = stops ? stops.map((x) => (x.a >= 0.999 ? x : over(x, base))) : [base];
    bg = candidates[0];
    const ratios = candidates.map((cand) => {
      const effFg = over({ ...fg, a: fg.a * opacity }, cand);
      return (Math.max(lum(effFg), lum(cand)) + 0.05) / (Math.min(lum(effFg), lum(cand)) + 0.05);
    }).sort((a, b) => a - b);
    const ratio = ratios[Math.floor(ratios.length / 2)]; // median stop: shine highlights don't count
    const size = parseFloat(s.fontSize), bold = Number(s.fontWeight) >= 700;
    const need = size >= 24 || (size >= 18.66 && bold) ? Math.min(3, minContrast) : minContrast;
    if (ratio < need) {
      const item = { type: ratio < 1.15 ? 'white-on-white' : 'low-contrast', element: desc(el), rect: rectOf(el),
        detail: `ratio ${ratio.toFixed(2)} < ${need} color=${s.color} bg=rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)}) font=${size}px` };
      // mid entry-animation: an ancestor is still fading in (opacity<1 with a
      // running animation) — the settled ratio is not what was measured.
      // Permanently translucent text (no running animation) stays a defect.
      let animating = false;
      if (opacity < 0.999) for (let p = el; p && !animating; p = p.parentElement)
        animating = (p.getAnimations?.() || []).some((a) => a.playState === 'running');
      // known original design (triage §4): white on amber rgb(251,191,36),
      // e.g. the «تعديل» button — classified separately, not a batch defect
      const amber = (c) => Math.abs(c.r - 251) <= 12 && Math.abs(c.g - 191) <= 28 && Math.abs(c.b - 36) <= 34;
      const whiteOnAmber = fg.r >= 250 && fg.g >= 250 && fg.b >= 250 && candidates.some(amber);
      if (animating) {
        suppress('contrast-mid-animation');
        warnings.push({ ...item, type: 'contrast-mid-animation',
          detail: `${item.detail} ancestorOpacity=${opacity.toFixed(2)} (entry animation still running)` });
      } else if (whiteOnAmber && !strictKnown) {
        suppress('known-white-on-amber');
        warnings.push({ ...item, type: 'known-white-on-amber', detail: `${item.detail} (known original design)` });
      } else defects.push(whiteOnAmber ? { ...item, type: 'known-white-on-amber' } : item);
    }
  }
  if (indeterminate) warnings.push({ type: 'contrast-indeterminate-gradient', detail: `${indeterminate} text element(s) over gradient/image background — verify visually in screenshot` });

  /* 4 ─ overlaps (interactive + leaf text) */
  const inOverlay = (el) => !!el.closest('[role="dialog"],[role="listbox"],[role="menu"],[aria-modal="true"],.select-popup');
  const posKind = (el) => { const p = getComputedStyle(el).position; return p === 'fixed' || p === 'sticky' ? 'pinned' : 'flow'; };
  const overlapPairs = (els, type, minFrac) => {
    const items = els.map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw)
      .sort((a, b) => a.r.top - b.r.top);
    let found = 0;
    for (let i = 0; i < items.length && found < 15; i++) {
      for (let j = i + 1; j < items.length && found < 15; j++) {
        const A = items[i], B = items[j];
        if (B.r.top >= A.r.bottom) break;
        if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
        if (inOverlay(A.el) !== inOverlay(B.el)) continue;      // popup over page is by design
        // triage §4: the fold caret sits inside its nav link by design
        const caretPair = (x, y) => x.el.classList?.contains('nav-caret') && y.el.classList?.contains('nav-item');
        if (caretPair(A, B) || caretPair(B, A)) { suppress('overlap-nav-caret-in-nav-link'); continue; }
        // triage §4: fixed bottom-nav floats over scrollable content; pairs
        // inside the nav itself are its own layout. A pinned element outside
        // the nav colliding with it is still reported.
        const inBottomNav = (x) => !!x.el.closest('.bottom-nav');
        if (inBottomNav(A) && inBottomNav(B)) { suppress('overlap-inside-bottom-nav'); continue; }
        if ((inBottomNav(A) || inBottomNav(B)) && posKind(inBottomNav(A) ? B.el : A.el) === 'flow') {
          suppress('overlap-bottom-nav-over-scroll-content'); continue;
        }
        if (posKind(A.el) !== posKind(B.el)) continue;          // sticky header / bottom nav over scroll
        const ix = Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left);
        const iy = Math.min(A.r.bottom, B.r.bottom) - Math.max(A.r.top, B.r.top);
        if (ix <= 2 || iy <= 2) continue;
        const area = ix * iy, smaller = Math.min(A.r.width * A.r.height, B.r.width * B.r.height);
        if (area > 16 && area / smaller > minFrac) {
          found++;
          defects.push({ type, element: desc(A.el), detail: `overlaps ${desc(B.el)} by ${Math.round(ix)}×${Math.round(iy)}px (${Math.round(100 * area / smaller)}% of smaller)` });
        }
      }
    }
  };
  overlapPairs(vis.filter((el) => el.matches('a[href],button,input,select,textarea,[role="button"],[role="tab"],[role="option"],[tabindex]') && !el.disabled),
    'interactive-overlap', 0.25);
  overlapPairs(vis.filter((el) => el.children.length === 0 && txt(el).length > 1 && !['INPUT', 'TEXTAREA'].includes(el.tagName)),
    'text-overlap', 0.3);

  /* 5 ─ dropdown arrow overlap */
  for (const trig of vis.filter((el) => el.classList?.contains('select-trigger') || el.getAttribute('aria-haspopup') === 'listbox')) {
    const chev = trig.querySelector('.select-chevron, svg');
    const val = trig.querySelector('.select-value,.select-placeholder') || trig;
    if (!chev) { warnings.push({ type: 'dropdown-no-arrow', element: desc(trig) }); continue; }
    const cr = chev.getBoundingClientRect(), vr = val.getBoundingClientRect(), tr = trig.getBoundingClientRect();
    const ix = Math.min(cr.right, vr.right) - Math.max(cr.left, vr.left);
    const iy = Math.min(cr.bottom, vr.bottom) - Math.max(cr.top, vr.top);
    if (val !== trig && ix > 2 && iy > 2)
      defects.push({ type: 'dropdown-arrow-overlap', element: desc(trig), detail: `chevron overlaps value text by ${Math.round(ix)}×${Math.round(iy)}px` });
    if (cr.left < tr.left - 1 || cr.right > tr.right + 1 || cr.top < tr.top - 1 || cr.bottom > tr.bottom + 1)
      defects.push({ type: 'dropdown-arrow-outside', element: desc(trig), detail: 'chevron extends outside trigger bounds' });
  }
  for (const sel of vis.filter((el) => el.tagName === 'SELECT')) {
    const s = getComputedStyle(sel);
    const padEnd = parseFloat(s.direction === 'rtl' ? s.paddingLeft : s.paddingRight) || 0;
    if (padEnd < 24) warnings.push({ type: 'native-select-arrow-space', element: desc(sel), detail: `padding-inline-end ${padEnd}px < 24px — text may run under native arrow` });
  }

  /* 6 ─ images */
  for (const img of document.querySelectorAll('img')) {
    const src = img.getAttribute('src') || '';
    if (!src && !img.getAttribute('srcset')) { defects.push({ type: 'image-empty-src', element: desc(img) }); continue; }
    if (img.complete && img.naturalWidth === 0) defects.push({ type: 'image-broken', element: desc(img), detail: src.slice(0, 120) });
    else if (!img.complete) warnings.push({ type: 'image-still-loading', element: desc(img), detail: src.slice(0, 120) });
    else if (visible(img) === false && img.naturalWidth > 0 && getComputedStyle(img).display !== 'none' && !img.closest('[hidden]'))
      warnings.push({ type: 'image-zero-size', element: desc(img), detail: src.slice(0, 120) });
    if (!img.hasAttribute('alt')) warnings.push({ type: 'image-no-alt', element: desc(img), detail: src.slice(0, 80) });
  }

  return {
    defects: defects.slice(0, 200), warnings: warnings.slice(0, 100),
    meta: {
      title: document.title, url: location.href,
      displayMode: document.documentElement.dataset.bravoDisplayMode || null,
      bodyTextLength: (document.body?.innerText || '').trim().length,
      scrollHeight: document.documentElement.scrollHeight, vw, vh, suppressed,
    },
  };
}

/* candidate discovery for tabs / dropdowns / modals (tags elements) */
function discoverInPage(kind) {
  const DENY = /حذف|تأكيد|حفظ|إرسال|دفع|خروج|اعتماد|ترحيل|إغلاق الوردية|مسح|delete|save|submit|confirm|pay|logout|remove/i;
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden' && !el.closest('[hidden],[inert]'); };
  let els = [];
  if (kind === 'tabs')
    els = [...document.querySelectorAll('[role="tab"]')].filter((el) => vis(el) && el.getAttribute('aria-selected') !== 'true');
  else if (kind === 'dropdowns')
    els = [...document.querySelectorAll('.select-trigger,[aria-haspopup="listbox"],[aria-haspopup="menu"],[aria-haspopup="true"]')]
      .filter((el) => vis(el) && !el.disabled);
  else if (kind === 'modals')
    els = [...document.querySelectorAll('button,[role="button"]')].filter((el) => {
      if (!vis(el) || el.disabled || el.closest('[role="dialog"],[role="listbox"],[role="menu"]')) return false;
      const t = `${el.innerText || ''} ${el.getAttribute('aria-label') || ''} ${el.title || ''}`;
      return /إضافة|جديد|إنشاء|تعديل|عرض|تفاصيل|فلتر|الأعمدة|إشعارات|فتح|add|new|edit|view|details|filter|columns/i.test(t) && !DENY.test(t);
    });
  const seen = new Set(); const out = [];
  for (const el of els) {
    const label = (el.getAttribute('aria-label') || el.innerText || el.title || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (kind !== 'tabs' && seen.has(label)) continue;   // one sample per repeated trigger label
    seen.add(label);
    const idx = `${kind}-${out.length}`;
    el.setAttribute('data-audit-idx', idx);
    out.push({ idx, label: label || kind });
  }
  return out;
}

/* ───────────────────────── runner ───────────────────────── */
const slug = (s) => s.replace(/^\//, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '') || 'home';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  let chromium;
  try { ({ chromium } = await import('playwright')); }
  catch { try { ({ chromium } = await import('@playwright/test')); } catch { console.error('playwright not installed — run: npm i -D playwright && npx playwright install chromium'); process.exit(2); } }

  const routes = filteredRoutes();
  const cs = combos();
  mkdirSync(OPT.out, { recursive: true });
  const started = new Date().toISOString();
  const results = [], skipped = [];
  const suppressedTotals = {};   // known false positives (triage §4), by kind
  const addSuppressed = (obj) => { for (const [k, n] of Object.entries(obj || {}))
    suppressedTotals[k] = (suppressedTotals[k] || 0) + n; };

  /* report writer — also flushed periodically (partial:true) so a killed
     chunk keeps its progress instead of losing the whole run */
  function writeReport(partial) {
    const defectCount = results.reduce((n, r) => n + r.defects.length, 0) + (OPT.strictIds ? skipped.length : 0);
    const byType = {}, warnByType = {};
    for (const r of results) {
      for (const d of r.defects) byType[d.type] = (byType[d.type] || 0) + 1;
      for (const w of r.warnings || []) warnByType[w.type] = (warnByType[w.type] || 0) + 1;
    }
    const report = { started, finished: new Date().toISOString(), partial, base: OPT.base, authed,
      matrix: combos(), chunk: OPT.chunk, small: OPT.small, concurrency: OPT.concurrency, shots: OPT.shots,
      routesAudited: new Set(results.map((r) => r.route)).size,
      statesAudited: results.length, defectCount, defectsByType: byType,
      warningsByType: warnByType, suppressed: suppressedTotals, skipped, results };
    writeFileSync(join(OPT.out, 'report.json'), JSON.stringify(report, null, 1));
    const md = [`# BRAVO UI acceptance audit${partial ? ' (partial — run in progress or killed)' : ''}`, ``,
      `- Base: ${OPT.base} · authed: ${authed} · ${started} → ${report.finished}`,
      `- Routes: ${report.routesAudited} · states (page×viewport×mode×tab/dropdown/modal): ${results.length} · **defects: ${defectCount}**`,
      `- Chunk: ${OPT.chunk ? `${OPT.chunk.index}/${OPT.chunk.total}` : 'none'} · concurrency: ${OPT.concurrency} · shots: ${OPT.shots}`,
      `- Skipped dynamic routes: ${skipped.length}${OPT.strictIds ? ' (counted as defects)' : ''}`,
      `- Suppressed known false positives: ${JSON.stringify(suppressedTotals)}`,
      `- Warnings by type (incl. known-white-on-amber): ${JSON.stringify(warnByType)}`, ``,
      `## Defects by type`, ``, ...Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([t, n]) => `- ${t}: ${n}`),
      ``, `## Defective states`, ``];
    for (const r of results.filter((r) => r.defects.length)) {
      md.push(`### ${r.route} — ${r.name} [${r.mode}/${r.viewport}/${r.state}]${r.screenshot ? ` · ![shot](${r.screenshot})` : ''}`);
      for (const d of r.defects.slice(0, 30)) md.push(`- **${d.type}**${d.element ? ` ${d.element}` : ''}${d.detail ? ` — ${d.detail}` : ''}`);
      if (r.defects.length > 30) md.push(`- …and ${r.defects.length - 30} more (see report.json)`);
      md.push('');
    }
    if (skipped.length) { md.push(`## Skipped (unresolved {id})`, ''); for (const s of skipped) md.push(`- ${s.route} (${s.section}): ${s.reason}`); }
    writeFileSync(join(OPT.out, 'report.md'), md.join('\n') + '\n');
    return { defectCount, byType };
  }
  const email = process.env.BRAVO_AUDIT_EMAIL, password = process.env.BRAVO_AUDIT_PASSWORD;
  let authed = false, storageState = null;

  const browser = await chromium.launch({ headless: true });
  try {
    /* login once (API first, UI fallback), reuse storageState everywhere */
    if (email && password) {
      const ctx = await browser.newContext();
      const res = await ctx.request.post(`${OPT.base}/api/auth/login`, { data: { email, password, remember: true }, headers: { Origin: OPT.base, Referer: `${OPT.base}/login` } }).catch(() => null);
      if (res?.ok()) {
        const sess = await ctx.request.get(`${OPT.base}/api/auth/session`).catch(() => null);
        authed = !!sess?.ok();
      }
      if (!authed) {
        const page = await ctx.newPage();
        await page.goto(`${OPT.base}/login`, { waitUntil: 'domcontentloaded', timeout: OPT.timeout }).catch(() => {});
        await page.locator('input[type="email"]').first().fill(email).catch(() => {});
        await page.locator('input[type="password"]').first().fill(password).catch(() => {});
        await page.locator('button[type="submit"]').first().click().catch(() => {});
        await page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }).catch(() => {});
        authed = !new URL(page.url()).pathname.startsWith('/login');
      }
      if (authed) storageState = await ctx.storageState();
      await ctx.close();
      console.log(authed ? 'login: ok' : 'login: FAILED (check BRAVO_AUDIT_EMAIL/PASSWORD)');
    } else console.log('login: no BRAVO_AUDIT_EMAIL/PASSWORD — auditing unauthenticated (app routes will redirect to /login)');
    if (OPT.requireAuth && !authed) { console.error('--require-auth: aborting'); process.exit(2); }

    /* resolve {id} per section+kind from list-page links */
    const idCache = new Map();
    async function resolveId(route) {
      const kind = route.idKind, section = route.section === 'global' ? 'detergents' : route.section;
      const key = `${section}:${kind}`;
      if (idCache.has(key)) return idCache.get(key);
      let id = OPT.ids[`${kind}@${section}`] || OPT.ids[kind] ||
        process.env[`BRAVO_AUDIT_ID_${kind.replace(/-/g, '_').toUpperCase()}`] || null;
      if (!id && authed) {
        const ctx = await browser.newContext({ storageState });
        const page = await ctx.newPage();
        const list = ROUTES.idDiscoveryList[kind] || `/${kind}`;
        await page.goto(`${OPT.base}/${section}${list}`, { waitUntil: 'domcontentloaded', timeout: OPT.timeout }).catch(() => {});
        await sleep(1500);
        id = await page.evaluate(({ section, kind }) => {
          const re = new RegExp(`^/${section}/${kind}/([^/?#]+)`);
          for (const a of document.querySelectorAll('a[href]')) {
            const m = re.exec(new URL(a.href).pathname);
            if (m && !['new', 'edit', 'prices', 'categories', 'qualities', 'receipts', 'accounts', 'report', 'collect', 'drafts', 'filter-designs', 'movements', 'add'].includes(m[1])) return m[1];
          }
          return null;
        }, { section, kind }).catch(() => null);
        await ctx.close();
      }
      idCache.set(key, id);
      return id;
    }
    const tasks = [];
    for (const route of routes) {
      let url = route.url;
      if (route.idKind) {
        const id = await resolveId(route);
        if (!id) { skipped.push({ route: route.url, section: route.section, reason: `no ${route.idKind} id discoverable (empty list / no auth) — set BRAVO_AUDIT_ID_${route.idKind.replace(/-/g, '_').toUpperCase()}` }); continue; }
        url = url.replace('{id}', encodeURIComponent(id));
      }
      for (const combo of cs) tasks.push({ route, url, ...combo });
    }
    console.log(`auditing ${tasks.length} page loads (${routes.length} routes × ${cs.length} combos), skipped ${skipped.length} dynamic routes`);

    async function settle(page) {
      await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
      await page.evaluate(() => document.fonts?.ready).catch(() => {});
      await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), { timeout: 5000 }).catch(() => {});
      // let finite entry animations finish before measuring contrast/clipping
      // (triage §4: mid-fade captures read as ratio=3.00 dark-on-white);
      // infinite shine/spinner loops don't block
      await page.waitForFunction(() => document.getAnimations().every((a) =>
        a.playState !== 'running' || a.effect?.getTiming?.().iterations === Infinity),
        { timeout: 2000 }).catch(() => {});
      await sleep(400);
    }
    async function capture(page, task, state, extraDefects = []) {
      const audit = await page.evaluate(auditInPage, { minContrast: OPT.minContrast, strictKnown: OPT.strictKnown })
        .catch((e) => ({ defects: [{ type: 'audit-eval-failed', detail: String(e).slice(0, 200) }], warnings: [], meta: {} }));
      addSuppressed(audit.meta.suppressed);
      const defects = [...extraDefects, ...audit.defects];
      if (audit.meta.displayMode && audit.meta.displayMode !== task.mode)
        defects.push({ type: 'display-mode-mismatch', detail: `requested ${task.mode}, page has ${audit.meta.displayMode}` });
      if (audit.meta.bodyTextLength !== undefined && audit.meta.bodyTextLength < 10)
        defects.push({ type: 'blank-page', detail: `body text length ${audit.meta.bodyTextLength}` });
      let shot = null;
      if (OPT.shots === 'all' || (OPT.shots === 'defects' && defects.length)) {
        const h = [...state].reduce((a, c) => (a * 31 + c.codePointAt(0)) >>> 0, 7).toString(36);
        shot = `${task.mode}__${task.viewport}__${slug(task.url)}__${slug(state)}-${h}.png`;
        await page.screenshot({ path: join(OPT.out, shot), fullPage: true, timeout: 20000 })
          .catch(() => page.screenshot({ path: join(OPT.out, shot) }).catch(() => { shot = null; }));
      }
      results.push({ route: task.url, name: task.route.name, section: task.route.section, group: task.route.group,
        viewport: task.viewport, mode: task.mode, state, finalUrl: audit.meta.url, title: audit.meta.title,
        screenshot: shot, defects, warnings: audit.warnings });
      if (defects.length) console.log(`✗ ${task.mode}/${task.viewport} ${task.url} [${state}] ${defects.length} defect(s): ${[...new Set(defects.map((d) => d.type))].join(', ')}`);
      if (results.length % 10 === 0) { try { writeReport(true); } catch {} }
      return audit;
    }
    async function interact(page, task) {
      const baseUrl = page.url();
      const run = async (kind, max) => {
        const cands = await page.evaluate(discoverInPage, kind).catch(() => []);
        for (const c of cands.slice(0, max)) {
          const loc = page.locator(`[data-audit-idx="${c.idx}"]`).first();
          if (!(await loc.count().catch(() => 0))) continue;
          await loc.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
          await loc.click({ timeout: 4000 }).catch(() => {});
          await sleep(kind === 'tabs' ? 700 : 450);
          await settle(page).catch(() => {});
          const now = page.url();
          if (kind === 'dropdowns') {
            const open = await page.locator('[role="listbox"],[role="menu"],.select-popup').first().isVisible().catch(() => false);
            await capture(page, task, `dropdown:${c.label}`, open ? [] : [{ type: 'dropdown-did-not-open', detail: c.label }]);
            await page.keyboard.press('Escape').catch(() => {}); await sleep(200);
          } else if (kind === 'modals') {
            const dlg = await page.locator('[role="dialog"],[aria-modal="true"]').first().isVisible().catch(() => false);
            if (dlg) {
              await capture(page, task, `modal:${c.label}`);
              await page.keyboard.press('Escape').catch(() => {}); await sleep(250);
              const still = await page.locator('[role="dialog"],[aria-modal="true"]').first().isVisible().catch(() => false);
              if (still) await page.locator('[role="dialog"] button[aria-label*="إغلاق"],[role="dialog"] button[aria-label*="close" i]').first().click({ timeout: 2000 }).catch(() => {});
            }
          } else {
            await capture(page, task, `tab:${c.label}`);
          }
          if (page.url() !== baseUrl) { await page.goBack({ timeout: 10000 }).catch(() => page.goto(baseUrl).catch(() => {})); await settle(page).catch(() => {}); }
        }
      };
      await run('tabs', OPT.maxTabs);
      if (page.url() !== baseUrl) { await page.goto(baseUrl).catch(() => {}); await settle(page); }
      await run('dropdowns', OPT.maxDropdowns);
      await run('modals', OPT.maxModals);
    }

    let cursor = 0;
    async function worker() {
      while (cursor < tasks.length) {
        const task = tasks[cursor++];
        const ctx = await browser.newContext({
          viewport: VIEWPORTS[task.viewport], storageState: storageState || undefined,
          isMobile: task.viewport === 'phone', hasTouch: task.viewport === 'phone',
          deviceScaleFactor: 1, locale: 'ar-EG',
        });
        // force display mode: localStorage (bravo.displayMode.v1) + DB setting
        // (design.display_mode.v1) which would otherwise override it on load
        await ctx.addInitScript((mode) => { try { localStorage.setItem('bravo.displayMode.v1', mode); } catch {} }, task.mode);
        await ctx.route('**/api/settings?*', async (routeReq) => {
          const u = new URL(routeReq.request().url());
          if (routeReq.request().method() === 'GET' && u.searchParams.get('key') === 'design.display_mode.v1')
            return routeReq.fulfill({ contentType: 'application/json',
              body: JSON.stringify({ success: true, data: [], values: { 'design.display_mode.v1': task.mode } }) });
          return routeReq.continue();
        });
        const page = await ctx.newPage();
        const netDefects = [];
        page.on('pageerror', (e) => netDefects.push({ type: 'page-error', detail: String(e).slice(0, 200) }));
        page.on('console', (m) => {
          if (m.type() !== 'error') return;
          // sandbox egress failure for external resources — not an app defect
          if (/ERR_TUNNEL/.test(m.text())) { addSuppressed({ 'console-err-tunnel': 1 }); return; }
          netDefects.push({ type: 'console-error', detail: m.text().slice(0, 200) });
        });
        page.on('response', (r) => {
          if (r.status() >= 500) netDefects.push({ type: 'http-5xx', detail: `${r.status()} ${r.url().slice(0, 140)}` });
          else if (r.status() >= 400 && r.request().resourceType() === 'image')
            netDefects.push({ type: 'image-http-error', detail: `${r.status()} ${r.url().slice(0, 140)}` });
        });
        try {
          const resp = await page.goto(`${OPT.base}${task.url}`, { waitUntil: 'domcontentloaded', timeout: OPT.timeout });
          await settle(page);
          const extra = [...netDefects];
          if (resp && resp.status() >= 400) extra.push({ type: 'http-status', detail: `${resp.status()} ${task.url}` });
          const landed = new URL(page.url()).pathname;
          if (task.route.auth !== false && landed.startsWith('/login'))
            extra.push({ type: 'redirected-to-login', detail: authed ? 'session rejected/expired' : 'no login env provided' });
          await capture(page, task, 'initial', extra);
          if (OPT.interactions && !landed.startsWith('/login')) await interact(page, task);
        } catch (e) {
          results.push({ route: task.url, name: task.route.name, section: task.route.section, group: task.route.group,
            viewport: task.viewport, mode: task.mode, state: 'initial', screenshot: null,
            defects: [{ type: 'navigation-failed', detail: String(e).slice(0, 250) }], warnings: [] });
          console.log(`✗ ${task.mode}/${task.viewport} ${task.url} navigation failed`);
        } finally { await ctx.close().catch(() => {}); }
      }
    }
    await Promise.all(Array.from({ length: Math.min(OPT.concurrency, tasks.length || 1) }, worker));
  } finally { await browser.close().catch(() => {}); }

  /* ── report ── */
  const { defectCount, byType } = writeReport(false);
  console.log(`\nstates=${results.length} defects=${defectCount} byType=${JSON.stringify(byType)}`);
  console.log(`suppressed false positives=${JSON.stringify(suppressedTotals)}`);
  console.log(`report: ${join(OPT.out, 'report.md')} + report.json + screenshots in ${OPT.out}`);
  process.exit(defectCount ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
