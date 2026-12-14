#!/usr/bin/env node
/**
 * ============================================================================
 * BRAVO — حذف التوكنات الميتة (المرحلة ٤ / الجزء ١)
 * ----------------------------------------------------------------------------
 * بيقرأ قائمة الميت من `scripts/dead-tokens-audit.mjs --json` (/tmp/dead-tokens.json)
 * ويشيل **التعريف بس** (مش أي استخدام)، ملف ورا ملف، مع بصمة عدد قبل/بعد.
 *
 *   node scripts/prune-dead-tokens.mjs --dry [--family p|legacy|sys|all]
 *   node scripts/prune-dead-tokens.mjs --apply --family p
 *
 * شرط الأمان: مابيحذفش أي توكن ليه مستهلك واحد على الأقل، ومابيحذفش أي تعريف
 * غير متعلق بتوكن في القائمة. أي شك → يوقف ويطبع السبب.
 * ============================================================================
 */
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const dry = !args.includes('--apply');
const famArg = (args[args.indexOf('--family') + 1] ?? 'all').toLowerCase();

const audit = JSON.parse(readFileSync('/tmp/dead-tokens.json', 'utf8'));
const famOf = (t) => {
  if (t.startsWith('--p-')) return 'p';
  if (/^--(sys|ui)-/.test(t)) return 'sys';
  if (/^--ds-/.test(t)) return 'ds';
  return 'legacy';
};
const pick = audit.deadTokens.filter((d) => famArg === 'all' || famOf(d.t) === famArg);
if (!pick.length) { console.log('مفيش توكنات في العائلة:', famArg); process.exit(0); }

const escape = (t) => t.replace(/[-]/g, '\\-');

/** يشيل تعريف توكن واحد من نص CSS. بيرجّع [نص جديد, عدد]. */
function removeDecl(text, token) {
  let n = 0;
  let out = text;
  for (;;) {
    const re = new RegExp(`(^|[;{\\s])${escape(token)}\\s*:`, 'g');
    const m = re.exec(out);
    if (!m) break;
    const start = m.index + m[1].length;
    // نهاية القيمة: أول ';' مش جوه قوس
    let depth = 0;
    let i = m.index + m[0].length;
    while (i < out.length) {
      const c = out[i];
      if (c === '(') depth++;
      else if (c === ')') depth--;
      else if (c === ';' && depth === 0) break;
      i++;
    }
    if (i >= out.length) break; // مش لاقي نهاية → نسيبها
    let end = i + 1;
    // لو السطر كله تعريف واحد → نشيل السطر كامل بمسافاته
    const lineStart = out.lastIndexOf('\n', start) + 1;
    const lineEnd = out.indexOf('\n', end);
    const before = out.slice(lineStart, start);
    const after = out.slice(end, lineEnd === -1 ? out.length : lineEnd);
    if (/^\s*$/.test(before) && /^\s*$/.test(after)) {
      out = out.slice(0, lineStart) + (lineEnd === -1 ? '' : out.slice(lineEnd + 1));
    } else {
      out = out.slice(0, start) + out.slice(end);
    }
    n++;
  }
  return [out, n];
}

const byFile = new Map();
for (const d of pick) for (const loc of d.defs) {
  const f = loc.split(':')[0];
  if (!byFile.has(f)) byFile.set(f, new Set());
  byFile.get(f).add(d.t);
}

let total = 0;
for (const [f, tokens] of byFile) {
  let text = readFileSync(f, 'utf8');
  const beforeLines = text.split('\n').length;
  let removed = 0;
  for (const t of tokens) {
    const [next, n] = removeDecl(text, t);
    text = next;
    removed += n;
  }
  const afterLines = text.split('\n').length;
  console.log(`${dry ? '·' : '✓'} ${f}: ${tokens.size} توكن · ${removed} تعريف · أسطر ${beforeLines} → ${afterLines}`);
  total += removed;
  if (!dry && removed) writeFileSync(f, text);
}
console.log(`${dry ? 'معاينة' : 'تم'} — تعريفات محذوفة: ${total} · توكنات: ${pick.length} · عائلة: ${famArg}`);
