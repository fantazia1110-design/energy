#!/usr/bin/env node
/**
 * حراسة الحركة المركزية (M1) — dry-run دائمًا: لا تكتب ولا تعدّل أي مصدر.
 *
 * الهدف: منع عودة المدد والمنحنيات الحرفية القابلة للتوحيد إلى تصريحات
 * `animation`/`transition`، بعد أن صارت كلها تستخدم مرجع M1 المركزي في
 * `src/design/styles/01-tokens.css` (`--ds-t-*` و `--ds-ease-*`).
 *
 * مبادئ:
 *  - لا regex وحده: التقسيم عبر postcss + محلّل قوائم/مسافات واعيًا للأقواس.
 *  - القيم الديناميكية (`var(...)`, `--*dyn-*`, `*-auto-N`) لا تُرفض أبدًا.
 *  - الاستثناءات موثّقة في `scripts/motion-tokens-exceptions.json` (ملف + سبب)،
 *    ولا تُقبل الزيادة عليها: أي بند استثناء غير مستخدم يُبلَّغ عنه كتقادم.
 *  - صفر false positives: لا يُبلَّغ عن قيمة إلا إذا كانت مدة/منحنى حرفيًا
 *    داخل تصريح حركة فعلي، وخارج `var()`.
 *
 * الاستخدام: node scripts/motion-tokens-check.mjs [--json]
 * الخروج: 0 = نظيف · 1 = مخالفات · 2 = خطأ في الاستثناءات
 */
import fs from 'node:fs';
import postcss from 'postcss';
import { scan, scanSources, splitTop, splitWs, TIME_RE, EASE_FN_RE, EASE_KW, STYLES } from './motion-index-lib.mjs';

const EXC_PATH = 'scripts/motion-tokens-exceptions.json';
const asJson = process.argv.includes('--json');

let exceptions = [];
if (fs.existsSync(EXC_PATH)) {
  try {
    const raw = JSON.parse(fs.readFileSync(EXC_PATH, 'utf8'));
    exceptions = Array.isArray(raw.exceptions) ? raw.exceptions : [];
  } catch (e) {
    console.error(`✖ ${EXC_PATH}: JSON غير صالح — ${e.message}`);
    process.exit(2);
  }
}
for (const [i, ex] of exceptions.entries()) {
  if (!ex || typeof ex.file !== 'string' || typeof ex.value !== 'string' || typeof ex.reason !== 'string' || !ex.reason.trim()) {
    console.error(`✖ ${EXC_PATH}: الاستثناء #${i} ناقص (file/value/reason إلزامية)`);
    process.exit(2);
  }
}
const excKey = (file, value) => `${file}::${value.toLowerCase()}`;
const used = new Map(exceptions.map((ex) => [excKey(ex.file, ex.value), 0]));

/** هل الرمز نفسه ديناميكي (var/متغيّر ديناميكي) ⇒ لا يُفحص؟ الفحص رمزًا برمز حتى لا تُفلت
 *  مدة حرفية مجاورة لـ var() داخل نفس البند. */
const isDynamic = (tok) => tok.includes('var(') || /^--[\w-]*(dyn|auto)/i.test(tok) || /var\(--[\w-]*(dyn|auto)/i.test(tok);

const violations = [];
const dynamicSeen = [];

function inspect(file, line, prop, item, value, kind) {
  if (isDynamic(value)) { dynamicSeen.push({ file, line, prop, item, kind }); return; }
  const key = excKey(file, value);
  if (used.has(key)) { used.set(key, used.get(key) + 1); return; }
  violations.push({ file, line, prop, item, value, kind });
}

/** يستخرج المدة الحرفية من بند حركة (بعد استبعاد الـ delays غير المدعومة) */
function literalTimes(item) {
  return splitWs(item).filter((tok) => TIME_RE.test(tok));
}

const scanResult = scan();

// 1) المدد الحرفية داخل animation/transition
for (const use of scanResult.durationUse) {
  if (use.role !== 'duration') continue; // الـ delays خارج نطاق الحراسة (لا تُوازى أصلًا)
  if (use.prop === 'transition-duration' || use.prop === 'animation-duration') {
    for (const tok of literalTimes(use.value)) inspect(use.file, use.line, use.prop, use.item ?? use.value, tok, 'duration');
    continue;
  }
  // shorthand: كل بند على حِدة
  const items = use.item ? [use.item] : splitTop(use.value);
  for (const item of items) for (const tok of literalTimes(item)) inspect(use.file, use.line, use.prop, item, tok, 'duration');
}

// 2) المنحنيات الحرفية داخل animation/transition
for (const use of scanResult.easingUse) {
  const items = use.item ? [use.item] : splitTop(use.value);
  for (const item of items) {
    for (const tok of splitWs(item)) {
      const isEase = EASE_KW.has(tok.toLowerCase()) || EASE_FN_RE.test(tok);
      if (!isEase) continue;
      inspect(use.file, use.line, use.prop, item, tok, 'easing');
    }
  }
}

// 2ب) مصادر TS/TSX — أدوات Tailwind والمدد الحرفية داخل style
const sourceFindings = scanSources();
for (const f of sourceFindings) inspect(f.file, f.line, f.prop, f.item, f.value, f.kind);

// 3) توكنات الحركة المرجعية موجودة ومستهلكة
const tokenNames = new Set();
{
  const tokensFile = `${STYLES}/01-tokens.css`;
  if (fs.existsSync(tokensFile)) {
    postcss.parse(fs.readFileSync(tokensFile, 'utf8'), { from: tokensFile }).walkDecls((d) => {
      if (d.prop.startsWith('--ds-')) tokenNames.add(d.prop);
    });
  }
}
const requiredEase = ['--ds-ease-default','--ds-ease-out','--ds-ease-in-out','--ds-ease-linear','--ds-ease-standard','--ds-ease-emphasized','--ds-ease-smooth','--ds-ease-spring','--ds-ease-spring-soft','--ds-ease-spring-weak','--ds-ease-soft-out','--ds-ease-soft-in-out','--ds-ease-back'];
const requiredTime = ['--ds-t-0p18','--ds-t-0p28','--ds-t-0p4','--ds-t-0p5'];
const missingTokens = [...requiredEase, ...requiredTime].filter((t) => !tokenNames.has(t));

// 4) استثناءات متقادمة (لم تُستخدم) — لا تمنع المرور لكنها تُبلَّغ
const stale = [...used.entries()].filter(([, n]) => n === 0).map(([k]) => k);
const dupExc = [...used.entries()].filter(([, n]) => n > 1).map(([k, n]) => `${k} (${n})`);

const report = {
  checked: {
    durationUses: scanResult.durationUse.filter((u) => u.role === 'duration').length,
    easingUses: scanResult.easingUse.length,
    tokens: tokenNames.size,
    sourceDeclarations: sourceFindings.length,
  },
  violations,
  dynamicSkipped: dynamicSeen.length,
  missingTokens,
  staleExceptions: stale,
  duplicateExceptions: dupExc,
};

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`motion-tokens: فُحص ${report.checked.durationUses} استخدام مدة و${report.checked.easingUses} استخدام منحنى · ${report.checked.tokens} توكن --ds-* في 01-tokens`);
  console.log(`  ديناميكي مستثنى تلقائيًا: ${report.dynamicSkipped} · استثناءات موثّقة مستخدمة: ${exceptions.length - stale.length}/${exceptions.length}`);
  if (missingTokens.length) console.log(`  ✖ توكنات مرجعية مفقودة: ${missingTokens.join(' · ')}`);
  if (stale.length) console.log(`  ⚠ استثناءات متقادمة (لم تُستخدم): ${stale.join(' · ')}`);
  if (dupExc.length) console.log(`  · استثناءات مستخدمة في أكثر من موضع (طبيعي): ${dupExc.join(' · ')}`);
  for (const v of violations) console.log(`  ✖ ${v.file}:${v.line} · ${v.prop} · ${v.kind} حرفي «${v.value}» في «${v.item}»`);
  if (!violations.length && !missingTokens.length) console.log('✓ motion-tokens: صفر مدد/منحنيات حرفية غير مبرَّرة');
}

const failed = violations.length > 0 || missingTokens.length > 0;
process.exit(failed ? 1 : 0);
