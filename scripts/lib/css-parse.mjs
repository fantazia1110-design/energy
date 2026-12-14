/**
 * ============================================================
 * BRAVO — محلّل CSS مشترك (مصدر واحد للحقيقة)
 * ------------------------------------------------------------
 * كان كل حارس يقرأ CSS بطريقته (تقسيم نصي على `}` وتعبيرات regex)،
 * فكانت الأرقام تتضارب: الحارس يعدّ `html body .btn` تعريفًا عالميًا،
 * وأداة الدمج لا ترى نصف كتل `:root` لأن تعليقًا يسبق السلوك.
 *
 * هذا الملف يوفّر محلّلًا واحدًا دقيقًا (يتخطّى التعليقات والنصوص،
 * ويطابق الأقواس المتشعّبة correctly) يستخدمه:
 *   · scripts/css-integrity.mjs
 *   · scripts/css-root-merge.mjs
 *
 * لا يعدّل أي ملف.
 */

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** تخطّي تعليق أو نص مُقتبس بدءًا من i، وإرجاع الفهرس التالي. */
function skipAtomic(src, i) {
  const c = src[i];
  if (c === '/' && src[i + 1] === '*') {
    const end = src.indexOf('*/', i + 2);
    return end < 0 ? src.length : end + 2;
  }
  if (c === '"' || c === "'") {
    let j = i + 1;
    while (j < src.length && src[j] !== c) {
      if (src[j] === '\\') j++;
      j++;
    }
    return j + 1;
  }
  return i;
}

/** موضع القوس المُغلق المقابل للقوس المفتوح في open. */
export function matchBrace(src, open, limit = src.length) {
  let depth = 0;
  let i = open;
  while (i < limit) {
    const skipped = skipAtomic(src, i);
    if (skipped !== i) {
      i = skipped;
      continue;
    }
    const c = src[i];
    if (c === '{') depth++;
    else if (c === '}') {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }
  return limit;
}

function cleanSelector(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/** سياقات تُحتوى كتل مسماة ليست قواعد CSS (تُتجاهل في إحصاء السلوك). */
const OPAQUE_AT = /^@(keyframes|-webkit-keyframes|font-face|property|counter-style|page|font-feature-values)/i;

/**
 * يمشي على كتلة ويعيد كل قاعدة حقيقية بداخلها.
 * @returns {{selector:string, ctx:string, bodyStart:number, bodyEnd:number}[]}
 */
function walkBlock(src, start, end, ctx, out) {
  let i = start;
  let selStart = start;
  while (i < end) {
    const skipped = skipAtomic(src, i);
    if (skipped !== i) {
      i = skipped;
      continue;
    }
    if (src[i] === '{') {
      const selector = cleanSelector(src.slice(selStart, i));
      const close = matchBrace(src, i, end);
      if (selector.startsWith('@')) {
        if (!OPAQUE_AT.test(selector)) walkBlock(src, i + 1, close, [...ctx, selector], out);
      } else if (selector) {
        out.push({ selector, ctx: ctx.join(' | '), start: selStart, bodyStart: i + 1, bodyEnd: close });
      }
      i = close + 1;
      selStart = i;
      continue;
    }
    i++;
  }
  return out;
}

/** كل القواعد العادية في ملف CSS. */
export function parseCss(src) {
  return walkBlock(src, 0, src.length, [], []);
}

/**
 * تعريفات المتغيّرات العالمية (‎:root‎ أو ‎html‎ بالضبط، خارج أي @‑rule شرطي).
 *
 * التنبيه المهم: التعريفات تُقرأ بماسح يتخطّى **التعليقات والنصوص**.
 * الاعتماد على regex مباشرةً كان يقرأ نصًّا داخل تعليق مثل
 *   `/* المصدر الوحيد لـ --lh-tight: 1.3 *\/`
 * كأنه تعريف حقيقي، ثم يحذفه ويقطع التعليق. هذا ما حدث فعلًا وأُصلح هنا.
 * @returns {{name,value,normalized,important,start,end,selector,line}[]}
 */
export function rootDefs(src) {
  const out = [];
  for (const rule of parseCss(src)) {
    if (rule.ctx !== '') continue; // شرطية (@media/@supports/@layer) لا تُحسب
    if (!/^(:root|html)$/i.test(rule.selector)) continue;
    for (const decl of scanDeclarations(src, rule.bodyStart, rule.bodyEnd)) {
      const text = decl.text.replace(/\/\*[\s\S]*?\*\//g, ' ').trim();
      const colon = text.indexOf(':');
      if (colon < 0) continue;
      const name = text.slice(0, colon).trim();
      if (!/^--[a-zA-Z0-9_-]+$/.test(name)) continue;
      let value = text.slice(colon + 1).trim();
      if (value.endsWith(';')) value = value.slice(0, -1).trim();
      const important = /!\s*important$/i.test(value);
      if (important) value = value.replace(/!\s*important$/i, '').trim();
      out.push({
        name,
        value,
        normalized: value.replace(/\s+/g, ''),
        important,
        start: decl.start,
        end: decl.end,
        selector: rule.selector,
        line: src.slice(0, decl.start).split('\n').length,
      });
    }
  }
  return out;
}

/** تصريحات على المستوى الأعلى من كتلة (تتخطّى التعليقات والنصوص). */
export function scanDeclarations(src, start, end) {
  const out = [];
  let i = start;
  let declStart = start;
  while (i < end) {
    const skipped = skipAtomic(src, i);
    if (skipped !== i) {
      // تعليق/نص في بداية التصريح لا ينتمي إليه — نُقدّم البداية بعده
      if (src.slice(declStart, i).trim() === '') declStart = skipped;
      i = skipped;
      continue;
    }
    if (src[i] === ';') {
      const text = src.slice(declStart, i);
      if (text.includes(':')) out.push({ text, start: declStart, end: i + 1 });
      declStart = i + 1;
    }
    i++;
  }
  const tail = src.slice(declStart, end);
  if (tail.trim() && tail.includes(':')) out.push({ text: tail, start: declStart, end });
  return out;
}

/** إزالة التعليقات (لإحصاءات بسيطة). */
export function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '');
}

/**
 * تصريحات قاعدة معيّنة (اسم الخاصية + القيمة + الأهمية + المواضع البايتية).
 * تُستخدم في أدوات إزالة التكرار والتحليل الدقيق.
 */
export function ruleDeclarations(src, rule) {
  const out = [];
  for (const decl of scanDeclarations(src, rule.bodyStart, rule.bodyEnd)) {
    const text = decl.text.replace(/\/\*[\s\S]*?\*\//g, ' ').trim();
    const colon = text.indexOf(':');
    if (colon < 0) continue;
    const name = text.slice(0, colon).trim();
    if (!/^(--)?[-a-zA-Z0-9_]+$/.test(name)) continue;
    let value = text.slice(colon + 1).trim();
    if (value.endsWith(';')) value = value.slice(0, -1).trim();
    const important = /!\s*important$/i.test(value);
    if (important) value = value.replace(/!\s*important$/i, '').trim();
    out.push({ name, value, important, start: decl.start, end: decl.end });
  }
  return out;
}

/**
 * ترتيب الشلال الفعلي: استيرادات `layout.tsx` بالترتيب، مع حلّ سلاسل `@import`
 * داخل كل ملف (الملف المستورد يُدرَج في موضع الاستيراد، أي قبل قواعد الملف المستورِد).
 * بدون ذلك تُعدّ ملفات مثل `dropdown-unified.css` «مجهولة الترتيب» فتضيع قرارات مهمة.
 * @returns {Map<string, number>} مسار مطلق → رقم الترتيب
 */
export function cascadeOrder(layoutPath, readFile = (p) => readFileSync(p, 'utf8')) {
  const order = new Map();
  let counter = 0;
  const visit = (file, depth = 0) => {
    if (order.has(file) || depth > 8 || !existsSync(file)) return;
    order.set(file, -1); // حماية من الحلقات
    for (const m of readFile(file).matchAll(/@import\s+(?:url\(\s*)?['"]?([^'")\s]+)['"]?\s*\)?\s*;?/g)) {
      if (/^(https?:|data:|\/\/)/.test(m[1])) continue;
      visit(path.resolve(path.dirname(file), m[1]), depth + 1);
    }
    order.set(file, counter++);
  };
  for (const m of readFile(layoutPath).matchAll(/import\s+'([^']+\.css)'/g)) {
    visit(path.resolve(path.dirname(layoutPath), m[1]));
  }
  return order;
}
