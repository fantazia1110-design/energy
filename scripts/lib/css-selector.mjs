/**
 * BRAVO — أدوات تحليل السلوك (Tokens / Specificity / Disjointness)
 * تستخدمها أدوات تقليص !important وإزالة اختراقات الخصوصية.
 * لا تُعدّل أي ملف.
 */

const COMBINATOR = /[\s>+~]/;

/** يقسم قائمة سلوكيات على الفواصل العليا (مع تجاهل الفواصل داخل () و []). */
export function splitSelectorList(selector) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of selector) {
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** الجزء الأخير (المركّب) من السلوك — هو الذي يحدّد العنصر المستهدف. */
export function rightmostCompound(selector) {
  let depth = 0;
  let cut = 0;
  for (let i = 0; i < selector.length; i++) {
    const ch = selector[i];
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    else if (depth === 0 && /[\s>+~]/.test(ch)) cut = i + 1;
  }
  return selector.slice(cut).trim();
}

/** استخراج رموز المركّب: معرّفات، أصناف، سمات، عناصر، عناصر زائفة. */
export function compoundTokens(compound) {
  const ids = new Set();
  const classes = new Set();
  const attrs = []; // {name, value}
  const elements = new Set();
  let pseudoElement = null;

  let i = 0;
  // عنصر/اسم عنصر في البداية
  const head = /^([a-zA-Z][\w-]*|\*)/.exec(compound);
  if (head) {
    if (head[1] !== '*') elements.add(head[1].toLowerCase());
    i = head[0].length;
  }
  while (i < compound.length) {
    const ch = compound[i];
    if (ch === '#') {
      const m = /^#([\w-]+)/.exec(compound.slice(i));
      if (m) {
        ids.add(m[1]);
        i += m[0].length;
        continue;
      }
    }
    if (ch === '.') {
      const m = /^\.([\w-]+)/.exec(compound.slice(i));
      if (m) {
        classes.add(m[1]);
        i += m[0].length;
        continue;
      }
    }
    if (ch === '[') {
      const end = compound.indexOf(']', i);
      const body = compound.slice(i + 1, end < 0 ? compound.length : end);
      const eq = body.indexOf('=');
      if (eq < 0) attrs.push({ name: body.trim().toLowerCase(), value: null });
      else attrs.push({ name: body.slice(0, eq).trim().replace(/[*^$|~]$/, '').toLowerCase(), value: body.slice(eq + 1).trim().replace(/^["']|["']$/g, '') });
      i = end < 0 ? compound.length : end + 1;
      continue;
    }
    if (ch === ':') {
      const doubleColon = compound[i + 1] === ':';
      const m = /^(::?)([\w-]+)(\([^)]*\))?/.exec(compound.slice(i));
      if (m) {
        if (doubleColon) pseudoElement = m[2].toLowerCase();
        // pseudo-class contributes specificity only; token-less for disjointness
        i += m[0].length;
        continue;
      }
    }
    i++;
  }
  return { ids, classes, attrs, elements, pseudoElement };
}

/** هل يستحيل أن يطابق السلوكان نفس العنصر؟ (تحفّظ: نُجيب "ليس مستحيلًا" افتراضيًا) */
export function provablyDisjoint(aSel, bSel) {
  const A = compoundTokens(rightmostCompound(aSel));
  const B = compoundTokens(rightmostCompound(bSel));

  // عناصر زائفة مختلفة (‎::before‎ مقابل ‎::after‎) = كيانات مختلفة
  if (A.pseudoElement && B.pseudoElement && A.pseudoElement !== B.pseudoElement) return true;

  // معرّفان مختلفان: العنصر له معرّف واحد فقط
  if (A.ids.size && B.ids.size) {
    const shared = [...A.ids].some((x) => B.ids.has(x));
    if (!shared) return true;
  }

  // اسمان عنصريان مختلفان (‎div‎ مقابل ‎table‎)
  if (A.elements.size && B.elements.size) {
    const shared = [...A.elements].some((x) => B.elements.has(x));
    if (!shared) return true;
  }

  // نفس السمة بقيمتين مختلفتين (‎[data-tone='ok']‎ مقابل ‎[data-tone='low']‎)
  for (const x of A.attrs) {
    for (const y of B.attrs) {
      if (x.name === y.name && x.value !== null && y.value !== null && x.value !== y.value) return true;
    }
  }

  return false;
}

/* ── الخصوصية ── */
export function specificity(selector) {
  let a = 0;
  let b = 0;
  let c = 0;
  // :where() لا تُحسب، :not()/:is() تُحسب بأقوى ما بداخلها
  const clean = selector.replace(/:where\([^)]*\)/g, '');
  const expand = (s) => {
    let out = s;
    const re = /:is\(([^)]*)\)|:not\(([^)]*)\)/;
    let m;
    while ((m = re.exec(out))) {
      const inner = m[1] ?? m[2];
      const best = splitSelectorList(inner)
        .map((x) => specificity(x))
        .sort((p, q) => q[0] - p[0] || q[1] - p[1] || q[2] - p[2])[0] ?? [0, 0, 0];
      a += best[0];
      b += best[1];
      c += best[2];
      out = out.replace(m[0], '');
    }
    return out;
  };
  clean2(expand(clean));
  function clean2(s) {
    a += (s.match(/#[\w-]+/g) || []).length;
    b += (s.match(/\.[\w-]+/g) || []).length;
    b += (s.match(/\[[^\]]*\]/g) || []).length;
    c += (s.match(/::[\w-]+/g) || []).length;
    const noPseudo = s.replace(/::?[\w-]+(\([^)]*\))?/g, '');
    c += (noPseudo.match(/(^|[\s>+~])([a-zA-Z][\w-]*)/g) || []).length;
  }
  return [a, b, c];
}
