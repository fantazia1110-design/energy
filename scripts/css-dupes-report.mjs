#!/usr/bin/env node
/**
 * ============================================================
 * BRAVO — تقرير السلوك المكرّرة (مراجعة B2b)
 * ------------------------------------------------------------
 * يُنتج `docs/CSS-DUPLICATES.md`: لكل سلوك ورد في أكثر من ملف، يعرض:
 *   · الملفات وعدد النسخ وترتيبها في الشلال
 *   · الخصائص التي تختلف قيمتها بين النسخ (وهي وحدها ما يمنع الدمج الآلي)
 *   · القيمة الفائزة اليوم (الأخيرة) — أي القيمة التي يجب أن تبقى
 *
 * لا يعدّل أي ملف. الغرض: قرار بشري/بصري لكل سلوك قبل الدمج الفعلي،
 * لأن دمج قاعدة كاملة يُغيّر موضعها بين قواعد أخرى لنفس العنصر.
 *
 *   node scripts/css-dupes-report.mjs [--limit=60] [--all]
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { cascadeOrder, parseCss, ruleDeclarations } from './lib/css-parse.mjs';

const root = process.cwd();
const srcDir = path.join(root, 'src');
const layoutPath = path.join(root, 'src', 'app', 'layout.tsx');
const argv = process.argv.slice(2);
const LIMIT = Number(argv.find((a) => a.startsWith('--limit='))?.split('=')[1] ?? 60);
const ALL = argv.includes('--all');

const rel = (p) => path.relative(root, p).replaceAll('\\', '/');

const order = cascadeOrder(layoutPath);

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (['node_modules', '.next', 'out', 'dist'].includes(name)) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name.endsWith('.css')) out.push(full);
  }
  return out;
}

const groups = new Map();
for (const abs of walk(srcDir).sort()) {
  const src = readFileSync(abs, 'utf8');
  const o = order.has(abs) ? order.get(abs) : Number.MAX_SAFE_INTEGER;
  for (const rule of parseCss(src)) {
    const key = `${rule.ctx}\u0000${rule.selector}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({
      file: rel(abs),
      order: o,
      ctx: rule.ctx,
      selector: rule.selector,
      decls: ruleDeclarations(src, rule),
      line: src.slice(0, rule.bodyStart).split('\n').length,
    });
  }
}

const groups_ = [];
for (const [, list] of groups) {
  const files = new Set(list.map((r) => r.file));
  if (files.size < 2) continue;
  const sorted = [...list].sort((a, b) => a.order - b.order);
  // خريطة الخاصية → كل القيم عبر النسخ
  const props = new Map();
  for (const r of sorted) {
    for (const d of r.decls) {
      if (!props.has(d.name)) props.set(d.name, []);
      props.get(d.name).push({ file: r.file, value: d.value, important: d.important, order: r.order });
    }
  }
  const conflicts = [];
  const shared = [];
  for (const [prop, entries] of props) {
    if (entries.length < 2) continue;
    // خاصية مكتوبة في أكثر من نسخة: إمّا بنفس القيمة (تكرار) أو بقيم مختلفة (تعارض)
    shared.push(prop);
    const uniq = new Set(entries.map((e) => `${e.value}|${e.important ? '!' : ''}`));
    if (uniq.size < 2) continue;
    const winner = entries.reduce((a, b) => (b.important && !a.important ? b : a), entries[0]);
    conflicts.push({ prop, entries, winner });
  }
  groups_.push({
    kind: conflicts.length ? 'conflict' : shared.length ? 'repeat' : 'distributed',
    sharedCount: shared.length,
    selector: sorted[0].selector,
    ctx: sorted[0].ctx,
    files: [...files],
    copies: list.length,
    declCount: [...props.values()].reduce((n, a) => n + a.length, 0),
    conflicts,
  });
}

const KIND_ORDER = { conflict: 0, repeat: 1, distributed: 2 };
groups_.sort(
  (a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || b.conflicts.length - a.conflicts.length || b.declCount - a.declCount,
);

const totalConflicts = groups_.reduce((n, g) => n + g.conflicts.length, 0);
const shown = ALL ? groups_ : groups_.slice(0, LIMIT);

const lines = [];
lines.push('# السلوك المكرّرة بين ملفات CSS — قائمة مراجعة (B2b)');
lines.push('');
lines.push(`> مُولَّد آليًا بـ \`node scripts/css-dupes-report.mjs\` · ${new Date().toISOString().slice(0, 10)}`);
lines.push('> **لا يُعدّل أي ملف.** كل سطر هنا يحتاج قرارًا: أي قيمة تبقى، وأين يقيم السلوك.');
lines.push('');
lines.push('## الملخّص');
lines.push('');
lines.push(`- سلوكيات ظاهرة في أكثر من ملف: **${groups_.length}**`);
lines.push(`- منها **${groups_.filter((g) => g.kind === 'conflict').length}** فيها خاصية بقيم مختلفة (تعارض حقيقي)`);
lines.push(`- ومنها **${groups_.filter((g) => g.kind === 'repeat').length}** تُعيد كتابة نفس الخاصية بنفس القيمة (تكرار صافٍ)`);
lines.push(`- ومنها **${groups_.filter((g) => g.kind === 'distributed').length}** كل نسخة تضيف خصائص مختلفة (توزيع تعريف)`);
lines.push(`- خصائص متعارضة إجمالًا (تمنع الدمج الآلي): **${totalConflicts}**`);
lines.push('- التصريحات التي كانت _ميتة_ بالكامل أُزيلت في B2a، فما بقي هنا **فعّال ومؤثّر**.');
lines.push('');
lines.push('## كيف تُقرأ القائمة');
lines.push('');
lines.push('| الرمز | المعنى |');
lines.push('|---|---|');
lines.push('| `النسخ` | عدد القواعد التي تحمل نفس السلوك (نفس سياق `@media`) |');
lines.push('| `تعارض` | عدد الخصائص التي تختلف قيمتها بين النسخ |');
lines.push('| `الفائز اليوم` | القيمة الفعّالة حاليًا (النسخة الأخيرة في الشلال، أو ‎!important‎) |');
lines.push('');
lines.push('## القاعدة المقترحة لكل سلوك');
lines.push('');
lines.push('1. **إن كان الاختلاف مقصودًا للتخصيص** (قيم مشتقّة من `--sc` أو `[data-section]`): أبقِ النسخ، لكن انقلها إلى ملف القسم المالك وأضف تعليقًا يذكر السبب.');
lines.push('2. **إن كان الاختلاف تراكمًا تاريخيًا**: اعتمد قيمة «الفائز اليوم» في ملف واحد (المالك)، واحذف النسخ الأخرى — بشرط إبقاء القاعدة في **موضع آخر نسخة** حتى لا يتغيّر ترتيبها.');
lines.push('3. لا يُدمج سلوك قبل تشغيل: `npm run css:dedupe` + `css:guard` + فحص بصري للصفحة التي يستخدمها.');
lines.push('');
lines.push('---');
lines.push('');

for (const g of shown) {
  const title = g.ctx ? `\`${g.selector}\` — داخل \`${g.ctx}\`` : `\`${g.selector}\``;
  lines.push(`### ${title}`);
  lines.push('');
  lines.push(`- النسخ: **${g.copies}** في ${g.files.map((f) => `\`${f}\``).join(' · ')}`);
  const kindLabel = { conflict: 'تعارض', repeat: 'تكرار', distributed: 'توزيع' }[g.kind];
  lines.push(`- النوع: **${kindLabel}** · خصائص متعارضة: **${g.conflicts.length}** · خصائص مكتوبة أكثر من مرة: **${g.sharedCount}** · إجمالي التصريحات: ${g.declCount}`);
  lines.push('');
  if (g.conflicts.length) {
    lines.push('| الخاصية | القيم عبر النسخ | الفائز اليوم |');
    lines.push('|---|---|---|');
    for (const c of g.conflicts.slice(0, 8)) {
      const vals = c.entries
        .map((e) => `\`${e.value}${e.important ? ' !important' : ''}\``)
        .join('<br>');
      lines.push(`| \`${c.prop}\` | ${vals} | \`${c.winner.value}${c.winner.important ? ' !important' : ''}\``);
    }
    if (g.conflicts.length > 8) lines.push(`| … | وباقي ${g.conflicts.length - 8} خصائص | |`);
    lines.push('');
  }
}

if (!ALL && groups_.length > shown.length) {
  lines.push(`> عُرض ${shown.length} من ${groups_.length}. للقائمة الكاملة: \`node scripts/css-dupes-report.mjs --all\`.`);
  lines.push('');
}

writeFileSync(path.join(root, 'docs', 'CSS-DUPLICATES.md'), `${lines.join('\n')}\n`);
console.log(
  `css-dupes-report: ${groups_.length} سلوكًا مكرّرًا · ${totalConflicts} خاصية متعارضة → docs/CSS-DUPLICATES.md (${shown.length} معروض)`,
);
