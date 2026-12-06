import { formatNumber } from '@/lib/number-format';
import { formatMoneyLean, formatPercent } from '@/lib/display-format';

export interface FormulaPricingMeta {
  name?: string;
  description?: string;
  code?: string;
  category?: string;
  status?: string;
  quality?: string;
  image?: string;
}

export interface PricingMaterial {
  id: string;
  name: string;
  /** وزن الحصة من الطلبية بالجرام */
  grams: number;
  /** النسبة من إجمالي الطلبية % */
  pct: number;
  /** سعر الكيلوجرام */
  pricePerKg: number;
  /** التكلفة داخل الطلبية */
  cost: number;
}

/* ---------------- أدوات ---------------- */

export const r2 = (n: number) => Math.round(n * 100) / 100;
/** منزلة واحدة — للهامش عشان مايعرضش 32.142857% */
export const round1 = (n: number) => Math.round(n * 10) / 10;

/** أقل عدد منازل يكفي لتمثيل الرقم بلا أصفار زائدة (بسقف معيّن) */
export function decimalsFor(n: number, max: number): number {
  const frac = String(Math.abs(n)).split('.')[1];
  return frac ? Math.min(max, frac.length) : 0;
}

/** رقم نظيف: منازل أقل للأرقام الكبيرة وبلا أصفار زائدة */
export function fmtW(n: number): string {
  const v = Math.abs(n);
  if (v === 0) return '0';
  if (v >= 10000) return formatNumber(n, decimalsFor(n, 0));
  if (v >= 1000) return formatNumber(n, decimalsFor(n, 1));
  if (v >= 100) return formatNumber(n, decimalsFor(n, 2));
  return formatNumber(n, decimalsFor(n, 3));
}

export const fmtPct = (n: number) => formatPercent(n, decimalsFor(n, 1));

/**
 * مبلغ للعرض العام — منزلتين بالكتير وبس.
 * formatCurrency بيمشي على الإعداد العام للبرنامج (اللي ممكن يكون 3 منازل)
 * فبيطلع «13,500.000 ج.م» — تقيلة بصرياً لمبالغ أرقام صحيحة.
 */
export function cur(n: number): string {
  return formatMoneyLean(n);
}

/**
 * سعر بيع من هامش ربح **على سعر البيع** (مش زيادة على التكلفة).
 * الهامش 10% على تكلفة 36.30 → 36.30 ÷ 0.9 = 40.33 بالظبط.
 *
 * مفيش تقريب «لأرقام حلوة» هنا عن قصد: التقريب بيبوّل الهامش المتفق عليه
 * (تقريب لأعلى → الهامش يقل عن المطلوب، لتحت → يزيد)، فبيبقى الرقم اللي
 * في خانة «هدف الربح» غلط بعد الضغط على الزر.
 *
 * الأثمنة كلها بالسنت، فسعر 40.3333 بيبقى 40.33 والهامش بيطلع 9.99 بدل 10.
 * عشان كده لو التقريب خلّى الرقم الظاهر في الخانة مش زي المطلوب،
 * بنظبط السعر بالقرش من غير ما نكبّر رقمه.
 */
export function priceFromMargin(cost: number, marginPct: number): number {
  if (cost <= 0 || marginPct >= 100) return 0;
  const raw = cost / (1 - marginPct / 100);
  const shown = (p: number) => round1(((p - cost) / p) * 100);
  const base = r2(raw);
  if (shown(base) === marginPct) return base;
  for (const d of [0.01, -0.01, 0.02, -0.02, 0.03, -0.03]) {
    const cand = r2(base + d);
    if (cand > 0 && shown(cand) === marginPct) return cand;
  }
  return base;
}
