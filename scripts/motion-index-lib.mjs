import postcss from 'postcss';
import fs from 'node:fs';
import path from 'node:path';

export const STYLES = 'src/design/styles';
export const TIME_RE = /^-?(\d*\.?\d+)(ms|s)$/i;
export const EASE_FN_RE = /^(cubic-bezier|steps|linear)\(/i;
export const EASE_KW = new Set(['ease','ease-in','ease-out','ease-in-out','linear','step-start','step-end']);

export function splitTop(s, sep=','){
  const out=[]; let depth=0, cur='';
  for(const ch of s){
    if(ch==='(') depth++;
    else if(ch===')') depth--;
    if(ch===sep && depth===0){ out.push(cur); cur=''; }
    else cur+=ch;
  }
  out.push(cur);
  return out.map(x=>x.trim()).filter(Boolean);
}
export function splitWs(s){
  const out=[]; let depth=0, cur='';
  for(const ch of s){
    if(ch==='(') depth++;
    else if(ch===')') depth--;
    if(/\s/.test(ch) && depth===0){ if(cur.trim()) out.push(cur.trim()); cur=''; }
    else cur+=ch;
  }
  if(cur.trim()) out.push(cur.trim());
  return out;
}
const normEase = (v)=>v.toLowerCase().replace(/\s+/g,' ').replace(/\(\s*/g,'(').replace(/\s*\)/g,')').replace(/\s*,\s*/g,', ');

export function scan(){
  const layers = fs.readdirSync(STYLES).filter(f=>f.endsWith('.css')).sort();
  const durationUse=[], easingUse=[], tokenDefs=[];
  for(const file of layers){
    const p = path.join(STYLES, file);
    const css = fs.readFileSync(p,'utf8');
    const root = postcss.parse(css, {from:p});
    root.walkDecls(decl=>{
      const prop = decl.prop.toLowerCase();
      const val = decl.value;
      const line = decl.source?.start?.line;
      if(prop.startsWith('--')){
        const times = splitWs(val).filter(t=>TIME_RE.test(t));
        const eases = (val.match(/cubic-bezier\([^)]*\)/gi)||[]).map(normEase);
        if(times.length||eases.length) tokenDefs.push({file,line,prop,value:val.trim(),times,eases});
        return;
      }
      const isAnim=/^animation(-duration|-delay|-timing-function)?$/.test(prop);
      const isTrans=/^transition(-duration|-delay|-timing-function)?$/.test(prop);
      if(!isAnim&&!isTrans) return;
      if(prop.endsWith('-timing-function')){
        splitTop(val).forEach(v=>{ if(EASE_FN_RE.test(v)||EASE_KW.has(v)) easingUse.push({file,line,prop,value:normEase(v)}); });
        return;
      }
      if(prop.endsWith('-delay')){
        splitTop(val).forEach(v=>{ if(TIME_RE.test(v)) durationUse.push({file,line,prop,value:v,role:'delay'}); });
        return;
      }
      if(prop.endsWith('-duration')){
        splitTop(val).forEach(v=>{ if(TIME_RE.test(v)) durationUse.push({file,line,prop,value:v,role:'duration'}); });
        return;
      }
      splitTop(val).forEach(part=>{
        let timeIdx=0;
        for(const t of splitWs(part)){
          if(TIME_RE.test(t)){
            durationUse.push({file,line,prop,value:t,role: timeIdx===0?'duration':'delay', item:part.trim().slice(0,80)});
            timeIdx++;
          } else if(EASE_FN_RE.test(t)||EASE_KW.has(t)){
            easingUse.push({file,line,prop,value:normEase(t), item:part.trim().slice(0,80)});
          }
        }
      });
    });
  }
  return {layers, durationUse, easingUse, tokenDefs};
}
export function tally(arr, key='value'){
  const m=new Map(); for(const e of arr) m.set(e[key],(m.get(e[key])||0)+1);
  return [...m.entries()].sort((a,b)=>b[1]-a[1]);
}

/* ── ماسح مصادر TS/TSX — يمنع عودة المدد/المنحنيات الحرفية خارج CSS ──────────
 * الأدوات (duration-300) والمُدد المكتوبة داخل style={{transition}} كانت
 * أكبر مصدر لحركة موازية للنظام: المدة تُحسم داخل صنف Tailwind أو نص inline
 * ولا تمرّ على التوكنز. هذا الماسح يقرأ فقط:
 *   1) أدوات Tailwind الصريحة: duration-<رقم> و ease-<كلمة>.
 *   2) قيمة transition/animation داخل كائن style: أي مدة/منحنى غير مغلّف بـvar().
 * كل ما هو ديناميكي (`duration-${x}` أو `var(...)`) لا يُرفض.
 */
export function scanSources(){
  const out = [];
  const files = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (['node_modules', '.next', '.git'].includes(e.name) || e.name.startsWith('.next')) continue;
        walk(p);
      } else if (/\.(ts|tsx)$/.test(e.name)) files.push(p);
    }
  };
  walk('src');
  const DUR_CLASS = /(?<![\w-])duration-(\d+)(?![\w-])/g;
  const EASE_CLASS = /(?<![\w-])ease-(out|in|in-out|linear)(?![\w-])/g;
  const TIME = /(?<![\w-])(\d*\.?\d+)(ms|s)(?![\w%])/g;
  const EASE_KW_TS = /(?<![\w-])(ease-out|ease-in-out|ease-in|linear)(?![\w-])/g;
  for (const file of files) {
    const rel = file.replaceAll('\\', '/');
    const text = fs.readFileSync(file, 'utf8');
    const lines = text.split('\n');
    lines.forEach((line, i) => {
      const code = line.replace(/^\s*(\/\/|\*|\/\*).*$/, '');
      if (!code.trim()) return;
      if (/\bduration-\$\{|\bease-\$\{/.test(code)) return; // ديناميكي
      for (const m of code.matchAll(new RegExp(DUR_CLASS.source, 'g'))) {
        out.push({ file: rel, line: i + 1, prop: 'utility', kind: 'duration', value: `duration-${m[1]}`, item: code.trim().slice(0, 90) });
      }
      for (const m of code.matchAll(new RegExp(EASE_CLASS.source, 'g'))) {
        out.push({ file: rel, line: i + 1, prop: 'utility', kind: 'easing', value: `ease-${m[1]}`, item: code.trim().slice(0, 90) });
      }
      /* قيمة transition/animation داخل كائن style — مدة أو منحنى غير مغلّف */
      const decl = code.match(/\b(?:transition|animation)\s*:\s*(['"`])([\s\S]*?)\1/);
      if (decl) {
        const value = decl[2];
        /* !important في حركة inline يهزم مُبطِّل تقليل الحركة (html[data-design-motion="off"])
           لأن مقارنة !important تُحسم بالخصوصية — يُرفض دائمًا. */
        if (/!\s*important/i.test(value)) {
          out.push({ file: rel, line: i + 1, prop: 'transition', kind: 'important', value: '!important', item: value.trim().slice(0, 90) });
        }
        const stripped = value.replace(/var\([^()]*\)/g, '');
        for (const m of stripped.matchAll(new RegExp(TIME.source, 'g'))) {
          out.push({ file: rel, line: i + 1, prop: 'transition', kind: 'duration', value: m[0], item: value.trim().slice(0, 90) });
        }
        for (const m of stripped.matchAll(new RegExp(EASE_KW_TS.source, 'g'))) {
          out.push({ file: rel, line: i + 1, prop: 'transition', kind: 'easing', value: m[0], item: value.trim().slice(0, 90) });
        }
      }
    });
  }
  return out;
}
