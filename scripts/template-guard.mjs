/**
 * BRAVO ERP — حارس القوالب (Template Guard).
 * كل عنصر واجهة له قالب واحد جاهز؛ الصفحات تستخدمه ولا تكتب نسخة يدوية.
 * بيعدّ النسخ اليدوية في كل ملف صفحة/مكوّن (خارج src/design و src/components/ui و src/components/shell)
 * ويقارنها بـ scripts/template-guard-baseline.json (سقف مجمّد لكل ملف).
 * أي زيادة أو ملف جديد فيه نسخة يدوية = فشل. بعد استبدال نسخ بالقالب شغّل --update لتنزيل السقف.
 *
 * التشغيل: node scripts/template-guard.mjs [--update]
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const update = process.argv.includes('--update');
const baselinePath = path.join(root, 'scripts', 'template-guard-baseline.json');

/* أماكن القوالب نفسها: مسموح فيها الكتابة الخام */
const TEMPLATE_HOMES = [
  'src/design/', 'src/components/ui/', 'src/components/shell/', 'src/components/design-system/',
];

const KINDS = {
  button:   { template: 'Button / HeaderActionButton / ActionButton', re: /<button(?=[\s>])/g },
  field:    { template: 'Field / TextField / NumberField / Select', re: /<(?:input|select|textarea)(?=[\s>\/])/g },
  badge:    { template: 'StatusBadge / UnitBadge / CurrencyBadge', re: /className\s*=\s*(?:\{?["'`])[^"'`]*\b(?:badge|chip|pill)\b/g },
  tabbar:   { template: 'PageTabs / FormTabs / ViewModeToggle', re: /role\s*=\s*["']tablist["']|className\s*=\s*["'][^"']*\b(?:form-tabs?|page-tabs|tabs-bar)\b/g },
  statcard: { template: 'StatCard / StatRow', re: /className\s*=\s*["'`][^"'`]*\b(?:stat-card|bravo-stat-card|kpi-card)\b/g },
};

const walk = (d) => (!existsSync(d) ? [] : readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const f = path.join(d, e.name);
  return e.isDirectory() ? walk(f) : [f];
}));
const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');

const counts = {};
for (const file of walk(path.join(root, 'src')).filter((f) => f.endsWith('.tsx'))) {
  const rel = path.relative(root, file).replaceAll('\\', '/');
  if (TEMPLATE_HOMES.some((h) => rel.startsWith(h))) continue;
  const text = strip(readFileSync(file, 'utf8'));
  for (const [kind, { re }] of Object.entries(KINDS)) {
    const n = (text.match(re) || []).length;
    if (n) (counts[rel] ||= {})[kind] = n;
  }
}

const total = Object.fromEntries(Object.keys(KINDS).map((k) => [k, Object.values(counts).reduce((s, c) => s + (c[k] || 0), 0)]));

if (update || !existsSync(baselinePath)) {
  writeFileSync(baselinePath, JSON.stringify({
    note: 'سقف النسخ اليدوية لكل ملف. يُنزَّل فقط (npm run templates:baseline) بعد الاستبدال بالقالب؛ ممنوع رفعه.',
    templates: Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.template])),
    total, files: counts,
  }, null, 2) + '\n');
  console.log('template-guard: baseline written', JSON.stringify(total));
  process.exit(0);
}

const base = JSON.parse(readFileSync(baselinePath, 'utf8')).files;
const bad = [];
for (const [file, c] of Object.entries(counts)) {
  for (const [kind, n] of Object.entries(c)) {
    const allowed = base[file]?.[kind] ?? 0;
    if (n > allowed) bad.push(`${file}: ${kind} يدوي ${n} (المسموح ${allowed}) → استخدم ${KINDS[kind].template}`);
  }
}
if (bad.length) {
  console.error('✗ template-guard: نسخ يدوية جديدة بدل القوالب:\n' + bad.join('\n'));
  process.exit(1);
}
console.log('✓ template-guard: لا نسخ يدوية جديدة. المتبقي:', JSON.stringify(total));
