#!/usr/bin/env node
/**
 * فحص صحة كل المسارات على سيرفر شغّال (إنتاج أو تطوير).
 *
 * يتحقق من:
 *   1. رمز الاستجابة لكل مسار ثابت (بدون [params]).
 *   2. وجود dir="rtl" و lang="ar" في كل صفحة.
 *   3. أن كل ملف CSS يشير إليه الـHTML يرجّع 200 (عطب «واجهة بلا تنسيق»).
 *   4. أحجام الصفحات وأبطأ TTFB.
 *
 * الاستخدام:
 *   node scripts/qa/route-audit.cjs                 # http://127.0.0.1:3000
 *   BASE_URL=http://127.0.0.1:3100 node scripts/qa/route-audit.cjs
 *   node scripts/qa/route-audit.cjs --quiet         # الملخص فقط
 */
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const QUIET = process.argv.includes('--quiet');
const CONCURRENCY = Number(process.env.CONCURRENCY || 6);
const ROOT = path.join(__dirname, '..', '..');

function discoverRoutes() {
  const routes = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name.startsWith('_') || entry.name.startsWith('(')) {
          if (entry.name.startsWith('(')) walk(full); // route groups لا تُضاف للمسار
          continue;
        }
        walk(full);
      } else if (entry.name === 'page.tsx') {
        const rel = dir.slice(path.join(ROOT, 'src', 'app').length);
        routes.push(rel === '' ? '/' : rel);
      }
    }
  };
  walk(path.join(ROOT, 'src', 'app'));
  return routes.filter((r) => !r.includes('[')).sort();
}

async function fetchPage(route) {
  const started = process.hrtime.bigint();
  const res = await fetch(BASE + route, { redirect: 'follow' });
  const ttfbMs = Number(process.hrtime.bigint() - started) / 1e6; // أول بايت (الترويسات)
  const html = await res.text();
  const totalMs = Number(process.hrtime.bigint() - started) / 1e6;
  const assets = new Set();
  for (const m of html.matchAll(/\/_next\/static\/(?:css|chunks|media)\/[^"'\\\s]+/g)) assets.add(m[0]);
  for (const m of html.matchAll(/(?:\/icons\/|\/images\/)[^"'\\?\s]+\.(?:jpg|jpeg|png|webp|svg|avif)/g)) assets.add(m[0]);
  return {
    route,
    status: res.status,
    bytes: Buffer.byteLength(html),
    ttfbMs,
    totalMs,
    rtl: /dir="rtl"/.test(html),
    arabic: /lang="ar"/.test(html),
    cssCount: new Set([...html.matchAll(/\/_next\/static\/css\/[^"'\\\s]+/g)].map((m) => m[0])).size,
    assets: [...assets],
  };
}

async function checkAsset(asset) {
  try {
    const res = await fetch(BASE + asset, { method: 'GET' });
    await res.arrayBuffer();
    return { asset, status: res.status };
  } catch (error) {
    return { asset, status: 'ERR' };
  }
}

async function pool(items, size, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (cursor < items.length) {
        const index = cursor++;
        results[index] = await worker(items[index], index);
      }
    })
  );
  return results;
}

async function main() {
  const routes = discoverRoutes();
  const pages = await pool(routes, CONCURRENCY, fetchPage);

  const badPages = pages.filter((p) => p.status !== 200);
  const noRtl = pages.filter((p) => !p.rtl);
  const noArabic = pages.filter((p) => !p.arabic);
  const noCss = pages.filter((p) => p.cssCount === 0);

  const uniqueAssets = [...new Set(pages.flatMap((p) => p.assets))];
  const assets = await pool(uniqueAssets, CONCURRENCY, checkAsset);
  const badAssets = assets.filter((a) => a.status !== 200);

  const slowest = [...pages].sort((a, b) => b.ttfbMs - a.ttfbMs).slice(0, 5);
  const heaviest = [...pages].sort((a, b) => b.bytes - a.bytes).slice(0, 5);
  const avgTtfb = pages.reduce((sum, p) => sum + p.ttfbMs, 0) / pages.length;
  const avgTotal = pages.reduce((sum, p) => sum + p.totalMs, 0) / pages.length;

  console.log(`\nالمصدر: ${BASE}`);
  console.log(`مسارات: ${pages.length} · 200: ${pages.length - badPages.length} · أصول فريدة: ${uniqueAssets.length}`);
  console.log(`متوسط الاستجابة (كامل الصفحة): ${avgTotal.toFixed(0)}ms · متوسط أول بايت: ${avgTtfb.toFixed(0)}ms`);
  console.log(`أبطأ: ${slowest.map((p) => `${p.route} ${p.totalMs.toFixed(0)}ms`).join(' · ')}`);
  console.log(`أكبر صفحة: ${heaviest.map((p) => `${p.route} ${(p.bytes / 1024).toFixed(0)}KB`).join(' · ')}`);

  const problems = [];
  if (badPages.length) problems.push(`مسارات غير 200: ${badPages.map((p) => `${p.route}=${p.status}`).join(', ')}`);
  if (badAssets.length) problems.push(`أصول غير 200: ${badAssets.map((a) => `${a.asset}=${a.status}`).join(', ')}`);
  if (noRtl.length) problems.push(`بلا dir=rtl: ${noRtl.map((p) => p.route).join(', ')}`);
  if (noArabic.length) problems.push(`بلا lang=ar: ${noArabic.map((p) => p.route).join(', ')}`);
  if (noCss.length) problems.push(`بلا CSS: ${noCss.map((p) => p.route).join(', ')}`);

  if (!QUIET) {
    for (const page of pages.sort((a, b) => a.route.localeCompare(b.route))) {
      console.log(`  ${String(page.status).padEnd(4)}${page.route.padEnd(44)}${(page.bytes / 1024).toFixed(0).padStart(4)}KB  ${page.totalMs.toFixed(0).padStart(4)}ms  css=${page.cssCount}`);
    }
  }

  if (problems.length) {
    console.error('\n✖ فشل الفحص:');
    for (const line of problems) console.error('  - ' + line);
    process.exit(1);
  }

  console.log(`\n✓ كل المسارات والأصول سليمة (${pages.length} صفحة · ${uniqueAssets.length} أصل)`);
}

main().catch((error) => {
  console.error('✖ تعذّر إكمال الفحص:', error.message);
  process.exit(1);
});
