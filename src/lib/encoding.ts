/* ══════════════════════════════════════════════════════════════════════
 *  إصلاح ترميز النصوص العربية (Double-Encoding عبر windows-1256)
 * ══════════════════════════════════════════════════════════════════════
 *  لو ملف اتقرا بـ PowerShell على إنه ANSI ( windows-1256 ) وبعدين اتكتب
 *  UTF-8، كل بايت عربي اتحول لمحرف واحد غريب. مثال:
 *      'كجم'  →  'ط¬ظ'
 *  العكس: لكل محرف نرجّع بايت windows-1256 الأصلي، وبعدين نقرا الناتج UTF-8.
 *
 *  الدالة `isMojibake` بتتأكد إن النص فعلاً تالف قبل ما نلمسه — عشان
 *  النص السليم (أرقام، إنجليزي، عربي عادي) يعدّي زي ما هو.
 */

let BACK: Map<string, number> | null = null;

function backTable(): Map<string, number> {
  if (BACK) return BACK;
  BACK = new Map();
  let dec: TextDecoder;
  try {
    dec = new TextDecoder('windows-1256');
  } catch {
    // بيئة من غير ICU — هنستخدم الخريطة اليدوية الصغيرة دي
    const manual: Record<string, number> = { '\u00A2': 0xAA, '\u00AC': 0xAC, '\u0637': 0xD7, '\u0638': 0xD8, '\u00AB': 0xAB, '\u00BB': 0xBB };
    BACK = new Map(Object.entries(manual));
    return BACK;
  }
  for (let b = 0; b < 256; b++) {
    const ch = dec.decode(Uint8Array.of(b));
    if (!BACK.has(ch)) BACK.set(ch, b);
  }
  return BACK;
}

/** علامات تنسيق معمولة في كلامنا — لو وحدها جوّه سطر عربي متبطّلش repair */
const PUNCT = new Set(['·', '«', '»', '×', '÷', '±', '©', '®', '°', '¢', '£', '¥', '²', '³', ' ', '–', '—']);

/** محارف artifacts لما يُقرأ UTF-8 على إنه windows-1256:
 *  Latin-1 Supplement (0xA1–0xFF) + علامات ترقيم مولّدة (0x2010–0x205F)
 *  + محرف البديل U+FFFD (بايتات مفقودة). */
function artifactCount(s: string): number {
  let n = 0;
  for (const c of s) {
    const p = c.codePointAt(0)!;
    if (PUNCT.has(c)) continue;
    if (p === 0xfffd) { n++; continue; }
    if (p >= 0xa1 && p <= 0xff) { n++; continue; }
    if (p >= 0x2010 && p <= 0x205f) { n++; continue; }
  }
  return n;
}

/** «اشتباه» بصري: محارف Latin/Currency التي تظهر في التالف ولو كانت من
 *  علامات الترقيم (زي ± · ¢). بتنفصل عن artifactCount عشان نكشف طبقة
 *  واحدة متبقية في كلمة قصيرة (زي «ط؛ظٹط±» → «غير»). */
function suspCount(s: string): number {
  let n = 0;
  for (const c of s) {
    const p = c.codePointAt(0)!;
    if (p === 0xfffd) n++;
    else if (p >= 0xa0 && p <= 0xff) n++;
    else if (p >= 0x2000 && p <= 0x205f) n++;
  }
  return n;
}

/** تكلفة التالف: كل ما قلّت كانت النسخة أنضف (بدون middot/بديل/؟/artifacts) */
function damagePenalty(s: string): number {
  let mid = 0, rep = 0, q = 0;
  for (const c of s) {
    if (c === '·') mid++;
    if (c === '\uFFFD') rep++;
    if (c === '?') q++;
  }
  return 5 * mid + 5 * artifactCount(s) + 10 * rep + 10 * q + 2 * suspCount(s);
}

/** هل السلسلة فيها بصمة تلف؟ (عربي + محارف ناتجة عن تلف الترميز) */
export function isMojibake(s: string): boolean {
  if (!s || !/[\u0600-\u06FF]/.test(s)) return false;
  return artifactCount(s) > 0;
}

/**
 * بايتات مفقودة في windows-1256 (0x85 / 0x8D / 0x8F / 0x90 / 0x9D) بتضيع
 *  أثناء التلف وبتصير محرف بديل (U+FFFD) — فلوحدها مش راجعة. لكن وحدات
 *  البرنامج معروفة، فبنطابقها على شكلها التالف ونرجّعها بالاسم الصحيح.
 * فبنطابقها على شكلها التالف ونرجّعها بالاسم الصحيح.
 */
const UNITS = ['كجم', 'جم', 'ملجم', 'غرام', 'طن', 'رطل', 'لتر', 'مل', 'سنتيمتر', 'مللي', 'مليلتر', 'عدد', 'قطعة', 'أنبوب', 'كرتون'];
let UNITS_MAP: Map<string, string> | null = null;

function unitsMojibake(): Map<string, string> {
  if (UNITS_MAP) return UNITS_MAP;
  UNITS_MAP = new Map();
  let dec: TextDecoder;
  try { dec = new TextDecoder('windows-1256'); } catch { return UNITS_MAP; }
  const enc = new TextEncoder();
  for (const u of UNITS) {
    // نحوّل النصين لنفس «الشكل التالف» عشان المطابقة تكون من غيرographics
    const m = dec.decode(enc.encode(u)).replace(/\uFFFD/g, '?');
    UNITS_MAP.set(m, u);
  }
  return UNITS_MAP;
}

/** محارف متصلة في التالف: عربي + Latin-1 + ترقيم/عملات.
 *  الحروف اللاتينية والأرقام والمسافات فواصل طبيعية (بايتات ASCII
 *  ما بتشارك في تسلسلات UTF-8 متعددة البايت). */
function isRunChar(cp: number): boolean {
  return (cp >= 0x600 && cp <= 0x6FF) || (cp >= 0xa0 && cp <= 0x2fff) || cp === 0xfffd || cp === 0x20ac;
}

/** مرور عكسي واحد: كل محرف → بايت windows-1256 → قراءة الناتج UTF-8 */
function unmojiOnce(s: string): string {
  const back = backTable();
  const bs: number[] = [];
  for (const c of s) {
    const b = back.get(c);
    bs.push(b === undefined ? 0x3f : b);
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(Uint8Array.from(bs));
}

/** إصلاح مقطع واحد تالف — التكرار ممكن يكون أكثر من طبقة
 *  (ملفات اتحفظت غلط أكتر من مرة)، بنجرّب لحد ١٢ مرور ونختار
 *  النسخة الأقل تكلفة (الغسول بيتوقف قبل ما يقلب النص السليم لغرب). */
function fixRun(s: string): string {
  const origP = damagePenalty(s);
  let best = s;
  let bestP = origP;
  let cur = s;
  for (let i = 0; i < 12; i++) {
    cur = unmojiOnce(cur);
    const p = damagePenalty(cur);
    // عند تساوي التكلفة: الأقصر هو الأصح (الترميز يضاعف الطول كل
    // طبقة، فالنص الصحيح دائماً أقصر من شكله التالف)
    if (p < bestP || (p === bestP && cur.length < best.length)) { bestP = p; best = cur; }
    if (cur.length <= 2 && best.length <= 2) break;
  }
  return bestP < origP || best !== s ? best : s;
}

/** بيرجّع النص لأصله، أو زي ما هو لو كان سليم */
export function fixMojibake(s: string): string {
  if (!s || !/[\u0600-\u06FF]/.test(s)) return s;

  // ① نفكّك النص لمقاطع متصلة (عربي/ترقيم) ونصلّح كل مقطع لوحده،
  //    عشان الإنجليزي/الأرقام/الكود ما تتلمس.
  let out = '';
  let cur = '';
  const flush = () => {
    if (cur.length >= 2) out += fixRun(cur);
    else out += cur;
    cur = '';
  };
  for (const c of s) {
    if (isRunChar(c.codePointAt(0)!)) cur += c;
    else { flush(); out += c; }
  }
  flush();
  if (out !== s) return out;

  // ② بايتات ضايعة → نجاوب من قاموس الوحدات
  const key = s.replace(/\uFFFD/g, '?');
  const unit = unitsMojibake().get(key);
  if (unit) return unit;

  return s;
}

/** بيشتغل على أي نص عادي أو مصفوفة/كائن بسيط */
export function fixText<T>(v: T): T {
  if (typeof v === 'string') return fixMojibake(v) as unknown as T;
  if (Array.isArray(v)) return v.map((x) => fixText(x)) as unknown as T;
  if (v && typeof v === 'object') {
    const o: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) o[k] = fixText(val);
    return o as unknown as T;
  }
  return v;
}

/* ══════════════════════════════════════════════════════════════════════
 *  تنظيف النصوص قبل تخزينها في قاعدة البيانات
 * ══════════════════════════════════════════════════════════════════════
 *  قاعدة البيانات بترميز windows-1256 (وليس UTF8)، فترفض Postgres أي
 *  محرف لا يمكن تمثيله فيه — ومنها الأرقام العربية (٠١٢٣) والإيموجي
 *  والرموز النادرة — فيفشل الحفظ بخطأ 500.
 *
 *  toDbSafe يطبّع النصوص قبل الإرسال:
 *    1) الأرقام العربية/الفارسية ← أرقام لاتينية (0-9)
 *    2) حذف كل محرف لا يمكن تمثيله في windows-1256
 *    3) الإبقاء على محارف التحكم المفيدة (tab/newline/cr) فقط
 * ══════════════════════════════════════════════════════════════════════ */

const ARABIC_INDIC = /[٠-٩]/g;
const PERSIAN_INDIC = /[۰-۹]/g;
const ARABIC_DIGIT_OFFSET = 0x0660;
const PERSIAN_DIGIT_OFFSET = 0x06f0;

/** كل محرف يمكن تمثيله في windows-1256 */
let win1256Chars: Set<string> | null = null;
function win1256Set(): Set<string> {
  if (win1256Chars) return win1256Chars;
  const set = new Set<string>();
  try {
    const dec = new TextDecoder('windows-1256');
    for (let b = 0; b < 256; b += 1) {
      const ch = dec.decode(Uint8Array.of(b));
      if (ch !== '\uFFFD' && ch >= ' ') set.add(ch);
    }
  } catch {
    for (let b = 0x20; b < 0x100; b += 1) set.add(String.fromCharCode(b));
  }
  win1256Chars = set;
  return set;
}

/** يحوّل الأرقام العربية/الفارسية إلى أرقام لاتينية */
export function normalizeDigits(text: string): string {
  return text
    .replace(ARABIC_INDIC, (ch) => String(ch.charCodeAt(0) - ARABIC_DIGIT_OFFSET))
    .replace(PERSIAN_INDIC, (ch) => String(ch.charCodeAt(0) - PERSIAN_DIGIT_OFFSET));
}

/** ينظّف نصًا واحدًا ليُخزَّن في قاعدة بترميز windows-1256 */
export function sanitizeForDbText(text: string): string {
  const allowed = win1256Set();
  const normalized = normalizeDigits(text);
  let out = '';
  for (const ch of normalized) {
    if (ch === '\n' || ch === '\t' || ch === '\r') {
      out += ch;
      continue;
    }
    if (allowed.has(ch)) out += ch;
  }
  return out;
}

/**
 * ينظّف أي قيمة قبل إرسالها لقاعدة البيانات (نصوص متداخلة في كائنات/مصفوفات).
 * الأرقام والتواريخ والمعرّفات لا تُمسّ.
 */
export function toDbSafe<T>(value: T): T {
  if (typeof value === 'string') return sanitizeForDbText(value) as unknown as T;
  if (Array.isArray(value)) return value.map((v) => toDbSafe(v)) as unknown as T;
  if (value && typeof value === 'object') {
    if (value instanceof Date) return value;
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) return value;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = toDbSafe(v);
    }
    return out as unknown as T;
  }
  return value;
}
