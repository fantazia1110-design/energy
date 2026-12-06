// ترحيل نهائي: يقرأ نسخة HEAD، يحدّد مواضع النصوص (strings) بدقة، ويستبدل:
//  · نص كامل = لون  -> P['key']
//  · لون داخل نص أطول -> var(--p-key)
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const SYSTEM = 'src/design/system';
const KEY = (v) => v.replace(/^#/, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
const REG = new Map();
for (const m of fs.readFileSync(path.join(SYSTEM, 'palette.ts'), 'utf8').matchAll(/^\s*'([^']+)':\s*'([^']*)',$/gm)) REG.set(m[1], m[2]);

const COLOR_RES = [
  /#[0-9a-fA-F]{8}\b/, /#[0-9a-fA-F]{6}\b/, /#[0-9a-fA-F]{3}\b/,
  /rgba?\(\s*[\d.]+%?\s*[, ]\s*[\d.]+%?\s*[, ]\s*[\d.]+%?\s*(?:[,/]\s*[\d.]+%?\s*)?\)/,
  /oklch\([^)]*\)/, /hsla?\([^)]*\)/,
];

function stringSpans(src) {
  const spans = [];
  let i = 0, q = null, start = 0;
  while (i < src.length) {
    const c = src[i];
    if (q) {
      if (c === '\\') { i += 2; continue; }
      if (c === q) { spans.push({ start, end: i, q }); q = null; }
      i++; continue;
    }
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; start = i; i++; continue; }
    i++;
  }
  return spans;
}

const files = execSync('git diff --name-only', { encoding: 'utf8' }).trim().split('\n').filter((f) => /\.(ts|tsx)$/.test(f));
let touched = 0;
for (const f of files) {
  const orig = execSync(`git show HEAD:${f}`, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const spans = stringSpans(orig);
  const spanAt = (p) => spans.find((s) => p > s.start && p < s.end);
  const hits = [];
  for (const re of COLOR_RES) {
    const g = new RegExp(re.source, 'g');
    let m;
    while ((m = g.exec(orig))) hits.push({ start: m.index, end: m.index + m[0].length, value: m[0] });
  }
  hits.sort((a, b) => b.start - a.start);
  let s = orig;
  for (const h of hits) {
    const key = KEY(h.value);
    if (!REG.has(key)) { console.error('مفتاح مش موجود:', key, f); continue; }
    const sp = spanAt(h.start);
    if (!sp) { s = s.slice(0, h.start) + `P['${key}']` + s.slice(h.end); continue; }
    const body = orig.slice(sp.start + 1, sp.end).trim();
    if (body === h.value) {
      const isAttr = orig[sp.start - 1] === '=';
      s = s.slice(0, sp.start) + (isAttr ? `{P['${key}']}` : `P['${key}']`) + s.slice(sp.end + 1);
    } else {
      s = s.slice(0, h.start) + `var(--p-${key})` + s.slice(h.end);
    }
  }
  if (s !== orig) {
    if (s.includes("P['") && !s.includes("/palette'")) {
      const rel = path.relative(path.dirname(f), SYSTEM).replace(/\\/g, '/');
      const imp = `import { P } from '${rel.startsWith('.') ? rel : './' + rel}/palette';\n`;
      const uc = /^('use client';|"use client";)\r?\n/.exec(s);
      s = uc ? s.replace(uc[0], uc[0] + imp) : imp + s;
    }
    fs.writeFileSync(f, s);
    touched++;
  }
}
console.log('ملفات اتعدّلت:', touched);
