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
