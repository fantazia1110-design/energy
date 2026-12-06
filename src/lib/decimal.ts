/**
 * حساب عشري آمن للمال والكميات الكيميائية.
 * القيمة العشرية تُخزَّن كعدد صحيح مضروب في 10^6 (bigint) — بلا أخطاء الفاصلة العائمة.
 *
 * الاستخدام:
 *   const q = mul(batchSize, div(percentage, dec(100)));
 *   toFixed(q, 4) // نص جاهز لقاعدة البيانات
 */

export const DECIMAL_SCALE = 6;
const FACTOR = 10n ** BigInt(DECIMAL_SCALE);

export type Dec = bigint;

function abs(n: bigint): bigint {
  return n < 0n ? -n : n;
}

/** قسمة صحيحة بتقريب نصف بعيداً عن الصفر */
function divRound(n: bigint, d: bigint): bigint {
  if (d === 0n) throw new Error('القسمة على صفر غير مسموحة');
  const negative = n < 0n !== d < 0n;
  const a = abs(n);
  const b = abs(d);
  let q = a / b;
  const r = a % b;
  if (r * 2n >= b) q += 1n;
  return negative ? -q : q;
}

/** يحوّل قيمة (نص/رقم) إلى عدد عشري آمن. القيم غير الصالحة = صفر. */
export function dec(value: Dec | string | number | null | undefined): Dec {
  if (value === null || value === undefined || value === '') return 0n;
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 0n;
    value = value.toString();
  }
  let raw = String(value).trim();
  if (!raw) return 0n;
  // إزالة الفواصل الألفية والمسافات
  raw = raw.replace(/[,\s\u066c]/g, '');
  // الأرقام العربية إلى لاتينية
  raw = raw.replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660));
  let negative = false;
  if (raw.startsWith('-')) {
    negative = true;
    raw = raw.slice(1);
  } else if (raw.startsWith('+')) {
    raw = raw.slice(1);
  }
  // دعم الصيغة الأسية البسيطة (1e-3)
  const expMatch = raw.match(/^(\d*)(?:\.(\d*))?[eE]([+-]?\d+)$/);
  if (expMatch) {
    const intPart = expMatch[1] || '0';
    const fracPart = expMatch[2] || '';
    const exp = parseInt(expMatch[3], 10);
    raw = `${intPart}${fracPart}`;
    const pointAt = intPart.length + exp;
    if (pointAt <= 0) raw = `0.${'0'.repeat(-pointAt)}${raw}`;
    else if (pointAt >= raw.length) raw = `${raw}${'0'.repeat(pointAt - raw.length)}`;
    else raw = `${raw.slice(0, pointAt)}.${raw.slice(pointAt)}`;
  }
  if (!/^\d*(\.\d*)?$/.test(raw)) return 0n;
  const [intPartRaw = '0', fracRaw = ''] = raw.split('.');
  const intPart = intPartRaw.replace(/^0+(?=\d)/, '') || '0';
  const fracPadded = (fracRaw + '0'.repeat(DECIMAL_SCALE)).slice(0, DECIMAL_SCALE);
  const extraDigit = fracRaw.length > DECIMAL_SCALE ? Number(fracRaw[DECIMAL_SCALE]) : 0;
  let result = BigInt(intPart) * FACTOR + BigInt(fracPadded || '0');
  if (extraDigit >= 5) result += 1n;
  return negative ? -result : result;
}

export function add(...values: Array<Dec | string | number | null | undefined>): Dec {
  return values.reduce<bigint>((sum, v) => sum + (typeof v === 'bigint' ? v : dec(v)), 0n);
}

export function sub(a: Dec | string | number, b: Dec | string | number): Dec {
  return dec(a) - dec(b);
}

export function mul(a: Dec | string | number, b: Dec | string | number): Dec {
  return divRound(dec(a) * dec(b), FACTOR);
}

export function div(a: Dec | string | number, b: Dec | string | number): Dec {
  return divRound(dec(a) * FACTOR, dec(b));
}

/**
 * يحسب value × (multiply...) ÷ (divide...) بتقريب واحد فقط،
 * لتجنّب تراكم خطأ التقريب في التحويلات المتسلسلة.
 */
export function scaleDec(
  value: Dec | string | number,
  multiply: Array<Dec | string | number> = [],
  divide: Array<Dec | string | number> = []
): Dec {
  const m = multiply.length;
  const d = divide.length;
  let numerator = dec(value);
  for (const factor of multiply) numerator *= dec(factor);
  let denominator = 1n;
  for (const factor of divide) denominator *= dec(factor);
  const exponent = m - d;
  if (exponent >= 0) denominator *= FACTOR ** BigInt(exponent);
  else numerator *= FACTOR ** BigInt(-exponent);
  return divRound(numerator, denominator);
}

/** نسبة من مبلغ: amount × percent ÷ 100 */
export function percentOf(amount: Dec | string | number, percent: Dec | string | number): Dec {
  return scaleDec(amount, [percent], [100]);
}

export function neg(a: Dec | string | number): Dec {
  return -dec(a);
}

export function absDec(a: Dec | string | number): Dec {
  return abs(dec(a));
}

export function cmp(a: Dec | string | number, b: Dec | string | number): number {
  const x = dec(a);
  const y = dec(b);
  return x === y ? 0 : x > y ? 1 : -1;
}

export const gt = (a: Dec | string | number, b: Dec | string | number) => cmp(a, b) > 0;
export const gte = (a: Dec | string | number, b: Dec | string | number) => cmp(a, b) >= 0;
export const lt = (a: Dec | string | number, b: Dec | string | number) => cmp(a, b) < 0;
export const lte = (a: Dec | string | number, b: Dec | string | number) => cmp(a, b) <= 0;
export const isZero = (a: Dec | string | number) => dec(a) === 0n;
export const minDec = (a: Dec | string | number, b: Dec | string | number) => (lt(a, b) ? dec(a) : dec(b));

/** تقريب لعدد خانات عشرية محدد (نصف بعيداً عن الصفر) */
export function roundTo(value: Dec | string | number, decimals = 2): Dec {
  const d = Math.max(0, Math.min(DECIMAL_SCALE, Math.trunc(decimals)));
  const factor = 10n ** BigInt(DECIMAL_SCALE - d);
  return divRound(dec(value), factor) * factor;
}

/** نص ثابت لعدد الخانات — جاهز لحقول numeric في PostgreSQL */
export function toFixed(value: Dec | string | number, decimals = 6): string {
  const d = Math.max(0, Math.min(DECIMAL_SCALE, Math.trunc(decimals)));
  const rounded = roundTo(value, d);
  const negative = rounded < 0n;
  const n = abs(rounded);
  const intPart = (n / FACTOR).toString();
  const fracFull = (n % FACTOR).toString().padStart(DECIMAL_SCALE, '0');
  const frac = d > 0 ? `.${fracFull.slice(0, d)}` : '';
  return `${negative ? '-' : ''}${intPart}${frac}`;
}

/** يحوّل إلى رقم JS للعرض فقط — لا تستخدمه في الحسابات المالية */
export function toNumber(value: Dec | string | number): number {
  return Number(toFixed(value, DECIMAL_SCALE));
}

/** يحسب مجموع نسب ويضمن أنها 100 بالضبط (مع تقريب 6 خانات) */
export function percentTotal(values: Array<Dec | string | number>): Dec {
  return values.reduce<bigint>((s, v) => s + dec(v), 0n);
}

export function isPercentTotalValid(values: Array<Dec | string | number>, tolerance = 0n): boolean {
  return abs(percentTotal(values) - dec(100)) <= tolerance;
}
