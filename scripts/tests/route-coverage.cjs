#!/usr/bin/env node
/**
 * حارس تغطية المسارات — يكمل pages-guard الذي يفحص القوالب لا التوجيه.
 *
 * يكتشف:
 *   1) مسار صفحة (page.tsx) لا تشير إليه أي رابط داخلي → صفحة ميتة.
 *   2) رابط داخلي ثابت لا يقابله أي page.tsx → رابط مكسور (404).
 *   3) صفحتان تنتجان نفس المسار (تعارض توجيه).
 *
 * يُحترم اصطلاح Next.js: المجموعات `(group)` لا تدخل المسار، والمعرّفات
 * `[id]`/`[...slug]` تُعامل ك wildcard. الروابط الديناميكية (`${…}`) والخارجية
 * وروابط API/الأصول تُستبعد من فحص "مكسور".
 *
 * الأوضاع: --json | --update | الافتراضي (guard مع خط أساس ratchet).
 * قراءة فقط حيال كود التطبيق. يُشغّل عبر: node scripts/tests/route-coverage.cjs
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const APP = path.join(SRC, 'app');
const BASELINE = path.join(ROOT, 'scripts', 'tests', 'route-coverage-baseline.json');
const UPDATE = process.argv.includes('--update');
const AS_JSON = process.argv.includes('--json');

const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');
const read = (p) => fs.readFileSync(p, 'utf8');

function walk(dir, names, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, names, out);
    else if (names.includes(entry.name) || names.some((n) => n.startsWith('.') && entry.name.endsWith(n))) out.push(full);
  }
  return out;
}

/** تحويل ملف page.tsx إلى مسار Next.js فعلي. */
function routeOf(file) {
  const parts = rel(file).replace(/^src\/app\//, '').split('/');
  parts.pop(); // page.tsx
  const clean = parts.filter((p) => !(p.startsWith('(') && p.endsWith(')')) && !p.startsWith('@'));
  return `/${clean.join('/')}`.replace(/\/$/, '') || '/';
}

function routeRegExp(route) {
  const pattern = route
    .split('/')
    .map((seg) => {
      if (/^\[\.\.\./.test(seg)) return '.*';
      if (/^\[/.test(seg)) return '[^/]+';
      return seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return new RegExp(`^${pattern}/?$`);
}

const pageFiles = walk(APP, ['page.tsx']);
const routes = new Map(); // route → [file…]
for (const file of pageFiles) {
  const r = routeOf(file);
  if (!routes.has(r)) routes.set(r, []);
  routes.get(r).push(rel(file));
}

const sourceFiles = walk(SRC, ['.ts', '.tsx']);
const links = new Set();
const linkPatterns = [
  /\bhref\s*=\s*["']([^"']+)["']/g,
  /\bhref\s*=\s*\{\s*["'`]([^"'`]+)["'`]\s*\}/g,
  /\b(?:router|window\.location)\.(?:push|replace|assign)\(\s*["']([^"']+)["']/g,
  /\bredirect\(\s*["']([^"']+)["']/g,
  // إعدادات التوجيه: nav definition و section basePath
  /\b(?:path|href|basePath)\s*:\s*["']([^"']+)["']/g,
];
for (const file of sourceFiles) {
  const src = read(file);
  for (const re of linkPatterns) {
    for (const m of src.matchAll(re)) {
      const href = m[1].split('?')[0].split('#')[0];
      if (!href.startsWith('/')) continue;
      if (/^(?:\/api\/|\/_next\/|\/images\/|\/icons\/|\/favicon|\/desktop-resources)/.test(href)) continue;
      if (/\$\{/.test(href)) continue; // رابط ديناميكي — لا يُحسم ساكنًا
      links.add(href.replace(/\/$/, '') || '/');
    }
  }
}

/* المسارات المبنية من basePath + sub (sectionHref / buildSectionNav). */
const sectionsSrc = fs.existsSync(path.join(SRC, 'config', 'sections.ts'))
  ? read(path.join(SRC, 'config', 'sections.ts')) : '';
const basePaths = [...sectionsSrc.matchAll(/\bbasePath\s*:\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
const subs = new Set();
for (const file of sourceFiles) {
  const src = read(file);
  for (const m of src.matchAll(/\bsectionHref\s*\([^,()]+,\s*['"]([^'"]+)['"]/g)) subs.add(m[1]);
  for (const m of src.matchAll(/\b(?:path|href)\s*:\s*['"](\/[^'"]+)['"]/g)) subs.add(m[1]);
}
// `add(path)` في navigation.ts يبني `${path}/new` — نُسجّل هذا الاصطلاح.
for (const sub of [...subs]) {
  const candidate = `${sub.replace(/\/$/, '')}/new`;
  if (sub !== '/' && !basePaths.includes(sub) && routes.has(candidate)) subs.add(candidate);
}
// مسارات التنقل نفسها روابط مباشرة (النسخة غير المقيدة بقسم).
for (const sub of subs) if (sub.startsWith('/')) links.add(sub);
for (const base of basePaths) {
  for (const sub of subs) {
    if (basePaths.includes(sub)) continue; // رابط تبديل قسم عام — ليس مسارًا داخليًا
    const href = sub === '/' ? base : `${base}${sub}`.replace(/\/$/, '');
    links.add(href);
  }
}

const findings = [];
const add = (type, detail) => findings.push({
  type,
  key: `${type}|${detail}`,
  detail,
});

for (const [route, files] of routes) {
  if (files.length > 1) add('duplicate-route', `${route} ← ${files.join(' , ')}`);
}

const regs = [...routes.keys()].map((r) => [r, routeRegExp(r)]);
const matchedRoutes = new Set();
for (const href of links) {
  const hit = regs.find(([, re]) => re.test(href));
  if (hit) matchedRoutes.add(hit[0]);
  else add('broken-link', `${href} لا يقابله أي page.tsx`);
}

// المسارات الميتة: لا رابط يشير إليها، وليست ديناميكية/جذرية/مسارات خاصة.
const ALWAYS_ALIVE = new Set(['/', '/not-found']);
for (const route of routes.keys()) {
  if (ALWAYS_ALIVE.has(route)) continue;
  if (route.includes('[')) continue; // مسار معرّف ديناميكي — يُستدعى برابط مركّب
  if (matchedRoutes.has(route)) continue;
  add('dead-route', `${route} (${routes.get(route)[0]}) لا تشير إليه أي رابط ثابت`);
}

findings.sort((a, b) => a.key.localeCompare(b.key));

if (AS_JSON) {
  console.log(JSON.stringify({ pages: pageFiles.length, routes: routes.size, links: links.size, linksList: [...links].sort(), findings }, null, 2));
  process.exit(0);
}

const baseline = fs.existsSync(BASELINE) ? JSON.parse(read(BASELINE)) : { accepted: [] };
const accepted = new Set(baseline.accepted || []);
const currentKeys = new Set(findings.map((f) => f.key));
const fresh = findings.filter((f) => !accepted.has(f.key));
const stale = [...accepted].filter((k) => !currentKeys.has(k));

if (UPDATE) {
  if (fresh.length) {
    console.error('[route-coverage] --update مرفوض: توجد نتائج جديدة غير مقبولة.');
    for (const f of fresh) console.error(`  ✖ ${f.detail}`);
    process.exit(1);
  }
  fs.writeFileSync(BASELINE, `${JSON.stringify({
    note: 'صفحات/روابط مؤجلة أو روابط ديناميكية لا تُحسم ساكنًا (تقلّص فقط).',
    accepted: [...accepted].filter((k) => currentKeys.has(k)).sort(),
  }, null, 2)}\n`, 'utf8');
  console.log(`[route-coverage] حدَّثت الخط الأساس: ${currentKeys.size} استثناء.`);
  process.exit(0);
}

const byType = {};
for (const f of findings) byType[f.type] = (byType[f.type] || 0) + 1;
console.log(`[route-coverage] pages=${pageFiles.length} routes=${routes.size} links=${links.size} findings=${findings.length} ${JSON.stringify(byType)} accepted=${accepted.size} fresh=${fresh.length} stale=${stale.length}`);
for (const f of fresh) console.error(`  ✖ [${f.type}] ${f.detail}`);
for (const k of stale) console.error(`  ✖ استثناء منتهٍ — احذفه من route-coverage-baseline.json: ${k}`);
if (fresh.length || stale.length) {
  console.error(`[route-coverage] فشل: ${fresh.length} جديد + ${stale.length} منتهٍ.`);
  process.exit(1);
}
console.log('[route-coverage] نجاح: لا روابط مكسورة ولا صفحات ميتة جديدة خارج خط الأساس.');
