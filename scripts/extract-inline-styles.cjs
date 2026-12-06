/**
 * أداة ترحيل: تحويل `style={{...}}` الثابتة (قيم حرفية فقط) إلى classes في ملف CSS مركزي.
 * القيم تُنقل حرفيًا — لا تُعاد صياغتها. الهدف: إزالة الأنماط السطرية دون أي تغيير بصري.
 *
 * ما تتخطّاه الأداة عن قصد:
 *   - أي خاصية قيمتها تعبير JS أو `${…}` أو `...spread` أو خاصية مخصّصة `['--x' …]`.
 *   - أي وسم مكوّن (حرف أول كبير) لأنه قد لا يمرّر className أو يتعامل مع style خصوصًا.
 *   - الوسوم التي لا يمكن تحديد نهايتها بأمان.
 *
 * الوضع الافتراضي تجريبي (dry-run). لكتابة الملفات أضف `--apply`.
 * عند التطبيق: أضف ملف CSS الناتج إلى `src/app/layout.tsx` بعد بقية ملفات التصميم (آخرًا)
 * ليبقى ترتيب الشلال أقرب ما يمكن إلى أولوية الأنماط السطرية السابقة.
 *
 * الاستخدام:
 *   node scripts/extract-inline-styles.cjs --file src/x.tsx --css src/design/extracted.css --prefix x [--apply]
 */
const fs = require('fs');
const path = require('path');
const os = require('os');

const UNITLESS = new Set([
  'animationIterationCount', 'aspectRatio', 'borderImageOutset', 'borderImageSlice', 'borderImageWidth',
  'boxFlex', 'boxFlexGroup', 'boxOrdinalGroup', 'columnCount', 'columns', 'flex', 'flexGrow', 'flexPositive',
  'flexShrink', 'flexNegative', 'flexOrder', 'gridArea', 'gridRow', 'gridRowEnd', 'gridRowSpan', 'gridRowStart',
  'gridColumn', 'gridColumnEnd', 'gridColumnSpan', 'gridColumnStart', 'fontWeight', 'lineClamp', 'lineHeight',
  'opacity', 'order', 'orphans', 'tabSize', 'widows', 'zIndex', 'zoom', 'fillOpacity', 'floodOpacity',
  'stopOpacity', 'strokeDasharray', 'strokeDashoffset', 'strokeMiterlimit', 'strokeOpacity', 'strokeWidth',
]);

function argOf(flag, fallback) {
  const i = process.argv.indexOf(flag);
  return i === -1 ? fallback : process.argv[i + 1];
}
const APPLY = process.argv.includes('--apply');

function kebab(prop) {
  if (prop.startsWith('--')) return prop;
  let out = prop.replace(/([A-Z])/g, (m) => '-' + m.toLowerCase());
  if (/^webkit-/.test(out)) out = '-webkit-' + out.slice(7);
  if (/^moz-/.test(out)) out = '-moz-' + out.slice(4);
  if (/^ms-/.test(out)) out = '-ms-' + out.slice(3);
  if (/^o-/.test(out)) out = '-o-' + out.slice(2);
  return out;
}

function braceMatch(src, start) {
  let depth = 0;
  for (let i = start; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function splitTopLevel(inner) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let cur = '';
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (quote) {
      cur += ch;
      if (ch === quote && inner[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; cur += ch; continue; }
    if ('{(['.includes(ch)) depth += 1;
    if ('})]'.includes(ch)) depth -= 1;
    if (ch === ',' && depth === 0) { parts.push(cur); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur);
  return parts;
}

function parseStatic(body) {
  const inner = body.replace(/^\{/, '').replace(/\}$/, '');
  const props = [];
  for (const part of splitTopLevel(inner)) {
    const s = part.trim();
    if (!s) continue;
    if (/^\.\.\./.test(s)) return null;
    const colon = s.indexOf(':');
    if (colon === -1) return null;
    const rawName = s.slice(0, colon).trim();
    if (!/^[A-Za-z_$][\w$]*$/.test(rawName)) return null;
    const bare = rawName.replace(/^(Webkit|Moz|ms|O)(?=[A-Z])/, '');
    const unitlessName = bare.charAt(0).toLowerCase() + bare.slice(1);
    const rawValue = s.slice(colon + 1).trim().replace(/,\s*$/, '');
    let value;
    if (/^'([^'\\]|\\.)*'$/.test(rawValue) || /^"([^"\\]|\\.)*"$/.test(rawValue)) {
      value = rawValue.slice(1, -1).replace(/\\(["'\\])/g, '$1');
    } else if (/^-?\d+(\.\d+)?$/.test(rawValue)) {
      const n = Number(rawValue);
      value = UNITLESS.has(rawName) || UNITLESS.has(unitlessName) || n === 0 ? String(n) : `${n}px`;
    } else {
      return null;
    }
    props.push([kebab(rawName), value]);
  }
  return props.length ? props : null;
}

const file = argOf('--file');
const cssFile = argOf('--css');
const prefix = argOf('--prefix');
if (!file || !cssFile || !prefix) throw new Error('usage: --file --css --prefix [--apply]');

const src = fs.readFileSync(file, 'utf8');
const edits = [];
const rules = [];
const seen = new Map();

const re = /style=\{\{/g;
let m;
let n = 0;
let skippedComponents = 0;
let skippedDynamic = 0;
while ((m = re.exec(src))) {
  const start = m.index;
  const close = braceMatch(src, start + 'style='.length + 1);
  if (close === -1) continue;
  let end = src[close + 1] === '}' ? close + 2 : close + 1;
  // consume optional `as React.CSSProperties`
  const tail = /^\s+as\s+React\.CSSProperties/.exec(src.slice(end));
  if (tail) end += tail[0].length;
  const body = src.slice(start + 'style='.length + 1, close + 1);
  const props = parseStatic(body);
  if (!props) { skippedDynamic += 1; continue; }

  // اعثر على بداية الوسم
  const tagStart = src.lastIndexOf('<', start);
  if (tagStart === -1) { skippedDynamic += 1; continue; }
  const tagName = /^<([A-Za-z][\w.-]*)/.exec(src.slice(tagStart, tagStart + 60));
  if (!tagName) { skippedDynamic += 1; continue; }
  if (!/^[a-z]/.test(tagName[1])) { skippedComponents += 1; continue; }
  // نهاية الوسم
  let tagEnd = -1;
  let depth = 0;
  for (let i = start; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') depth -= 1;
    else if (src[i] === '>' && depth === 0) { tagEnd = i; break; }
  }
  if (tagEnd === -1) { skippedDynamic += 1; continue; }

  const key = props.map(([k, v]) => `${k}:${v}`).join(';');
  let cls = seen.get(key);
  if (!cls) {
    n += 1;
    cls = `si-${prefix}-${n}`;
    seen.set(key, cls);
    // نكرّر الصنف 3 مرات لرفع الأولوية إلى (0,3,0): النمط السطري كان يتغلّب على أي قاعدة
    // عادية، وبعض المكوّنات تحقن <style> داخل الصفحة بعد ملفات التصميم فتتغلّب على class واحد.
    // التكرار لا يغيّر القيمة ولا الشكل، ويعيد سلوك "النمط السطري" بدقة كافية.
    rules.push(`.${cls}.${cls}.${cls} {\n${props.map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}`);
  }

  const tagText = src.slice(tagStart, tagEnd + 1);
  const styleText = src.slice(start, end);
  const classNameRel = tagText.search(/\bclassName=/);
  let newTag;
  if (classNameRel === -1) {
    newTag = tagText.replace(styleText, `className="${cls}"`);
  } else {
    const cnEnd = (() => {
      const eq = tagText.indexOf('className=') + 'className='.length;
      const q = tagText[eq];
      if (q === '"' || q === "'") {
        const closeQ = tagText.indexOf(q, eq + 1);
        return { start: eq, end: closeQ + 1, kind: 'string', quote: q };
      }
      // تعبير بين {}
      const open = eq;
      const closeB = braceMatch(tagText, open);
      return { start: open, end: closeB + 1, kind: 'expr' };
    })();
    if (cnEnd.kind === 'string') {
      const val = tagText.slice(cnEnd.start + 1, cnEnd.end - 1);
      newTag = tagText.slice(0, cnEnd.start + 1) + `${cls} ${val}` + tagText.slice(cnEnd.end - 1);
    } else {
      const expr = tagText.slice(cnEnd.start + 1, cnEnd.end - 1);
      const trimmed = expr.trim();
      if (trimmed.startsWith('`')) {
        newTag = tagText.slice(0, cnEnd.start + 2) + `${cls} ` + tagText.slice(cnEnd.start + 2);
      } else if (/^(["']).*\1$/.test(trimmed)) {
        const q = trimmed[0];
        const val = trimmed.slice(1, -1);
        newTag = tagText.slice(0, cnEnd.start + 1) + `${q}${cls} ${val}${q}` + tagText.slice(cnEnd.end - 1);
      } else {
        newTag = tagText.slice(0, cnEnd.start + 1) + `[${JSON.stringify(cls)}, ${trimmed}].filter(Boolean).join(' ')` + tagText.slice(cnEnd.end - 1);
      }
    }
    // احذف style من الوسم الجديد
    newTag = newTag.replace(styleText, '').replace(/\n[ \t]*\n([ \t]*>)/g, '\n$1');
  }
  edits.push({ start: tagStart, end: tagEnd + 1, text: newTag });
  re.lastIndex = end;
}

if (!edits.length) {
  console.log(`${file}: no convertible static styles (dynamic=${skippedDynamic}, components=${skippedComponents})`);
  process.exit(0);
}

let out = src;
for (const e of edits.sort((x, y) => y.start - x.start)) out = out.slice(0, e.start) + e.text + out.slice(e.end);

console.log(`${file}: converted=${edits.length} rules=${rules.length} skippedDynamic=${skippedDynamic} skippedComponents=${skippedComponents}`);
if (APPLY) {
  fs.writeFileSync(file, out, 'utf8');
  const header = `/* classes مستخرجة آليًا من style={{...}} الثابتة — القيم منقولة حرفيًا. */\n`;
  if (fs.existsSync(cssFile)) {
    const existing = fs.readFileSync(cssFile, 'utf8');
    fs.writeFileSync(cssFile, existing.trimEnd() + '\n\n' + rules.join('\n\n') + '\n', 'utf8');
  } else {
    fs.mkdirSync(path.dirname(cssFile), { recursive: true });
    fs.writeFileSync(cssFile, header + rules.join('\n\n') + '\n', 'utf8');
  }
  console.log(`applied. css -> ${cssFile}`);
} else {
  const dryDir = path.join(os.tmpdir(), 'bravo-design');
  fs.mkdirSync(dryDir, { recursive: true });
  fs.writeFileSync(path.join(dryDir, `dry-run-${path.basename(file)}`), out, 'utf8');
  fs.writeFileSync(path.join(dryDir, `dry-run-${prefix}.css`), rules.join('\n\n') + '\n', 'utf8');
  console.log(`dry run only (pass --apply) — files -> ${dryDir}`);
}
