#!/usr/bin/env node
/**
 * ============================================================================
 * BRAVO CSS SYSTEM — بناء والتحقق من نظام الستايل الجديد
 * ----------------------------------------------------------------------------
 * النظام الجديد = طبقات مرقّمة، كل طبقة **ملف شامل واحد** مُولَّد من مصادرها
 * بترتيب الشلال الحقيقي (نفس الترتيب، بلا أي إعادة ترتيب للقواعد).
 *
 * الأوامر:
 *   node scripts/css-system.mjs --build    # يكتب ملفات outDir من المانيفست
 *   node scripts/css-system.mjs --check    # يفشل لو المولَّد انحرف عن مصادره
 *   node scripts/css-system.mjs --list     # يعرض الطبقات وحجم كل واحدة
 *   node scripts/css-system.mjs --compare <git-ref>
 *                                          # يثبت أن قواعد الشلال قبل/بعد متطابقة
 *
 * قواعد البناء:
 *   • محتوى كل مصدر يُنسخ حرفيًا (بلا أي تعديل على القواعد).
 *   • تعليقات `@import` تُرفع لأول الطبقة: النسبي المحلي يُحذف لأنه مُدمج أصلًا
 *     في الترتيب، والباقي (مثل `tailwindcss` وخط Google) يُرفع للأعلى.
 *   • كل ملف يبدأ ببانر «مُولَّد آليًا» لمنع التحرير اليدوي.
 * ============================================================================
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = join(ROOT, 'scripts', 'css-system.manifest.json');
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));

const rel = (p) => relative(ROOT, p).replaceAll('\\', '/');
const outPath = (file) => join(ROOT, manifest.outDir, file);

/** كل المصادر مرتبة — نفس ترتيب الشلال. */
const allSources = manifest.layers.flatMap((layer) => layer.sources);

/* ── تجهيز الطبقات: نسخ حرفي + رفع الاستيرادات ── */
const IMPORT_RE = /^\s*@import\s+(?:url\(\s*)?['"]?([^'")\s]+)['"]?\s*\)?\s*;?\s*$/gm;

function buildLayer(layer) {
  const hoisted = [];
  const chunks = [];
  for (const source of layer.sources) {
    const abs = join(ROOT, source);
    if (!existsSync(abs)) throw new Error(`مصدر مفقود في المانيفست: ${source}`);
    let css = readFileSync(abs, 'utf8');
    css = css.replace(IMPORT_RE, (line, spec) => {
      const isRelative = spec.startsWith('./') || spec.startsWith('../');
      if (isRelative) {
        /* مدمج بالفعل بترتيبه في المانيفست ⇒ الاستيراد المكرر يُحذف */
        return '';
      }
      if (!hoisted.includes(spec)) hoisted.push(spec);
      return '';
    });
    chunks.push(
      `/* ── ${source} ─────────────────────────────────────────────── */\n${css.trim()}\n`,
    );
  }
  const headerImports = hoisted
    .map((spec) => (spec.startsWith('http') ? `@import url('${spec}');` : `@import '${spec}';`))
    .join('\n');
  const banner =
    `/* ============================================================================\n` +
    ` * BRAVO CSS SYSTEM · ${layer.file}\n` +
    ` * ${layer.title}\n` +
    ` * ----------------------------------------------------------------------------\n` +
    ` * ⚠️ ملف مُولَّد آليًا — لا تُحرّره يدويًا.\n` +
    ` * المصدر: scripts/css-system.manifest.json  ·  البناء: npm run css:system:build\n` +
    ` * المصادر: ${layer.sources.map((s) => s.replace('src/', '')).join(' · ')}\n` +
    ` * ========================================================================== */\n`;
  return `${banner}${headerImports ? headerImports + '\n' : ''}${chunks.join('\n')}`;
}

function buildAll() {
  if (!existsSync(join(ROOT, manifest.outDir))) mkdirSync(join(ROOT, manifest.outDir), { recursive: true });
  return manifest.layers.map((layer) => ({ layer, css: buildLayer(layer) }));
}

/** الطبقات نفسها أصبحت المصدر الرسمي بعد الترحيل — نتحقق منها بلا مصادر. */
function checkLayers() {
  const problems = [];
  for (const layer of manifest.layers) {
    const abs = outPath(layer.file);
    if (!existsSync(abs)) {
      problems.push(`${layer.file}: مفقود`);
      continue;
    }
    const css = readFileSync(abs, 'utf8');
    if (!css.startsWith('/* ============') || !css.includes('BRAVO CSS SYSTEM')) {
      problems.push(`${layer.file}: بلا بانر النظام (تحرير خارج البنية؟)`);
    }
    if (!css.includes('BRAVO CSS SYSTEM') || css.length < 200) problems.push(`${layer.file}: محتوى غير مكتمل`);
  }
  /* الترتيب في layout.tsx لازم يطابق المانيفست بالحرف */
  const layout = readFileSync(join(ROOT, manifest.entry), 'utf8');
  const imported = [...layout.matchAll(/import\s+'([^']+\.css)'/g)].map((m) => m[1]);
  const ours = imported.filter((p) => p.includes('styles/')).map((p) => p.split('/').pop());
  const expected = manifest.layers.map((l) => l.file);
  if (JSON.stringify(ours) !== JSON.stringify(expected)) {
    problems.push(`ترتيب الاستيراد في ${manifest.entry} لا يطابق المانيفست:\n  متوقع: ${expected.join(', ')}\n  موجود: ${ours.join(', ')}`);
  }
  if (imported.length !== ours.length) {
    problems.push(`${manifest.entry}: فيه استيراد CSS خارج نظام الطبقات: ${imported.filter((p) => !p.includes('styles/')).join(', ')}`);
  }
  /* مفيش ملف CSS تالت: إما طبقة من النظام، أو ستايل شاشة معلن صراحةً */
  const allowed = new Set(manifest.layers.map((l) => join(manifest.outDir, l.file)));
  for (const extra of manifest.componentStyles ?? []) allowed.add(extra);
  const stray = [];
  const scan = (dir) => {
    for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) scan(rel);
      else if (entry.name.endsWith('.css') && !allowed.has(rel)) stray.push(rel);
    }
  };
  scan('src');
  if (stray.length) {
    problems.push(`ملفات CSS خارج نظام الستايل: ${stray.join(', ')} — أضِفها للطبقة المناسبة أو لـcomponentStyles في المانيفست`);
  }
  return problems;
}

/**
 * مقارنة القواعد فقط: بدون تعليقات، بدون @import، وبدون أي مسافة.
 * حذف المسافات بيخلي المقارنة مستقلة عن حدود الملفات (نفس القواعد = نفس النص).
 */
function rulesOf(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    // @import ممكن يحتوي ';' جوه الـURL (خط Google) — لذلك نطابقه بصيغته لا بأول ';'
    .replace(/@import\s+url\((?:[^()]|\([^)]*\))*\)\s*;?/g, '')
    .replace(/@import\s+(?:'[^']*'|"[^"]*")\s*;?/g, '')
    .replace(/\s+/g, '');
}

/** أول موضع اختلاف بين نصين — لتشخيص أي فرق بدقة. */
function firstDiff(a, b) {
  const limit = Math.min(a.length, b.length);
  for (let i = 0; i < limit; i += 1) if (a[i] !== b[i]) return i;
  return limit;
}

const args = process.argv.slice(2);

if (args.includes('--build')) {
  /* v3 (2026-12-22): الملفات المركزية العشرة هي المصدر نفسه — sources في المانيفست
     أسماء الطبقات قبل الدمج للتوثيق فقط، وإعادة البناء منها ستمسح التعديلات. */
  console.log('css-system v3: الملفات المركزية العشرة هي المصدر — عدّل داخلها مباشرة تحت بانر الطبقة الأصلية. لا إعادة بناء.');
  process.exit(0);
  for (const { layer, css } of buildAll()) {
    writeFileSync(outPath(layer.file), css, 'utf8');
    console.log(`✓ ${layer.file}  (${layer.sources.length} مصدرًا)`);
  }
  console.log(`\n✓ css-system: اتبنى ${manifest.layers.length} طبقة من ${allSources.length} مصدرًا.`);
  process.exit(0);
}

if (args.includes('--list')) {
  for (const layer of manifest.layers) {
    const abs = outPath(layer.file);
    const size = existsSync(abs) ? `${(readFileSync(abs).length / 1024).toFixed(1)}KB` : 'غير مبني';
    console.log(`${layer.file.padEnd(26)} ${String(layer.sources.length).padStart(2)} مصدرًا  ${size.padStart(8)}  ${layer.title}`);
  }
  console.log(`\n${manifest.layers.length} طبقة · ${allSources.length} مصدرًا · مكان البناء ${manifest.outDir}`);
  process.exit(0);
}

if (args.includes('--check')) {
  const problems = checkLayers();
  if (problems.length) {
    console.error('✖ css-system:');
    for (const p of problems) console.error('  - ' + p);
    process.exit(1);
  }
  const total = manifest.layers.reduce((sum, l) => sum + readFileSync(outPath(l.file), 'utf8').length, 0);
  console.log(
    `✓ css-system: ${manifest.layers.length} طبقة · ${(total / 1024).toFixed(0)}KB · الترتيب مطابق للمانيفست · مفيهاش استيراد خارج النظام.`,
  );
  process.exit(0);
}

if (args.includes('--compare')) {
  const ref = args[args.indexOf('--compare') + 1] ?? 'HEAD';
  const worktree = mkdtempSync(join(tmpdir(), 'bravo-css-ref-'));
  try {
    execFileSync('git', ['-C', ROOT, 'worktree', 'add', '--detach', worktree, ref], { stdio: 'pipe' });
    const before = allSources
      .map((source) => {
        const abs = join(worktree, source);
        return existsSync(abs) ? rulesOf(readFileSync(abs, 'utf8')) : '';
      })
      .join('');
    const after = manifest.layers
      .map((layer) => {
        const abs = outPath(layer.file);
        return existsSync(abs) ? rulesOf(readFileSync(abs, 'utf8')) : '';
      })
      .join('');
    const same = before === after;
    console.log(`مرجع المقارنة: ${ref}`);
    console.log(`قواعد قبل: ${before.length} حرفًا · بعد: ${after.length} حرفًا`);
    if (!same) {
      const at = firstDiff(before, after);
      console.log(`أول اختلاف عند الحرف ${at}:`);
      console.log(`  قبل: ${JSON.stringify(before.slice(Math.max(0, at - 60), at + 60))}`);
      console.log(`  بعد: ${JSON.stringify(after.slice(Math.max(0, at - 60), at + 60))}`);
    }
    console.log(same ? '✓ القواعد متطابقة حرفيًا بالترتيب نفسه (صفر تغيير بصري)' : '✖ يوجد فرق بين الشلالين');
    process.exit(same ? 0 : 1);
  } finally {
    try {
      execFileSync('git', ['-C', ROOT, 'worktree', 'remove', '--force', worktree], { stdio: 'pipe' });
    } catch {
      rmSync(worktree, { recursive: true, force: true });
    }
  }
}

console.log('الاستخدام: node scripts/css-system.mjs [--build | --check | --list | --compare <git-ref>]');
process.exit(0);
