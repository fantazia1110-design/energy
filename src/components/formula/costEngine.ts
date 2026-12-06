/**
 * ============================================================
 *  محرك حسابات التكلفة والتسعير والربحية — دوال نقية فقط
 * ============================================================
 *  القاعدة الذهبية (مصدر واحد للحساب في كل الجداول):
 *    إجمالي التكلفة = خامات + تصنيع + تعبئة + عمالة + هالك
 *                     + مصاريف غير مباشرة + تكاليف إضافية
 *    تكلفة الوحدة   = إجمالي التكلفة ÷ كمية الإنتاج
 *    ربح الوحدة     = سعر البيع − تكلفة الوحدة
 *    إجمالي الربح   = ربح الوحدة × الكمية
 *    Margin = الربح ÷ الإيرادات  |  Markup = الربح ÷ التكلفة
 * ------------------------------------------------------------
 *  كل الدوال آمنة: لا NaN ولا Infinity أبداً.
 *  الكميات والأسعار السالبة تُعامل كصفر في المجاميع.
 * ============================================================
 */

export type CostKind = 'fixed' | 'variable' | 'semi';

/** أي قيمة → رقم آمن (NaN/Infinity/null/undefined → 0) */
export function num(v: unknown): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
}

/** رقم غير سالب (للكميات والأسعار والمجاميع) */
export function nonNeg(v: unknown): number {
  return Math.max(0, num(v));
}

/** قسمة آمنة: المقام ≤ صفر → صفر */
export function safeDiv(a: unknown, b: unknown): number {
  const x = num(a);
  const y = num(b);
  if (!Number.isFinite(x) || y <= 0) return 0;
  const r = x / y;
  return Number.isFinite(r) ? r : 0;
}

/** مجاميع التكلفة حسب النوع — تُستخدم لتجميع كل جدول */
export interface KindTotals {
  fixed: number;
  variable: number;
  semi: number;
  total: number;
}

export function emptyKindTotals(): KindTotals {
  return { fixed: 0, variable: 0, semi: 0, total: 0 };
}

/** يجمع مبالغ بنوع واحد */
export function sumKind(values: unknown[], kind: CostKind): KindTotals {
  const t = values.reduce<number>((s, v) => s + nonNeg(v), 0);
  const out = emptyKindTotals();
  out[kind] = t;
  out.total = t;
  return out;
}

/** يدمج عدة مجاميع نوعية في مجموع واحد */
export function mergeKinds(...parts: KindTotals[]): KindTotals {
  const out = emptyKindTotals();
  for (const p of parts) {
    out.fixed += nonNeg(p.fixed);
    out.variable += nonNeg(p.variable);
    out.semi += nonNeg(p.semi);
  }
  out.total = out.fixed + out.variable + out.semi;
  return out;
}

/** إجمالي التكلفة الكلي = مجموع كل البنود */
export function grandTotal(...parts: unknown[]): number {
  return parts.reduce<number>((s, v) => s + nonNeg(v), 0);
}

/** تكلفة الوحدة = الإجمالي ÷ الكمية (صفر عند كمية صفر) */
export function unitCostOf(total: unknown, qty: unknown): number {
  return safeDiv(nonNeg(total), nonNeg(qty));
}

/** ربح الوحدة = سعر البيع − تكلفة الوحدة */
export function unitProfitOf(sellPrice: unknown, unitCost: unknown): number {
  return num(sellPrice) - num(unitCost);
}

/** إجمالي الربح = ربح الوحدة × الكمية */
export function totalProfitOf(unitProfit: unknown, qty: unknown): number {
  return num(unitProfit) * nonNeg(qty);
}

/** الإيرادات = سعر البيع × الكمية */
export function revenueOf(sellPrice: unknown, qty: unknown): number {
  return num(sellPrice) * nonNeg(qty);
}

/** Margin = الربح ÷ الإيرادات × 100 (هامش الربح على المبيعات) */
export function marginPct(profit: unknown, revenue: unknown): number {
  const r = num(revenue);
  if (r <= 0) return 0;
  return (num(profit) / r) * 100;
}

/** Markup = الربح ÷ التكلفة × 100 (الزيادة على التكلفة) */
export function markupPct(profit: unknown, cost: unknown): number {
  const c = num(cost);
  if (c <= 0) return 0;
  return (num(profit) / c) * 100;
}

/** النسبة المئوية لجزء من كل (0-100، صفر عند إجمالي صفر) */
export function sharePct(part: unknown, total: unknown): number {
  const t = num(total);
  if (t <= 0) return 0;
  const p = (nonNeg(part) / t) * 100;
  return Math.min(100, Math.max(0, p));
}

/** نسبة محصورة بين 0 و 100 */
export function clampPct(v: unknown): number {
  return Math.min(100, Math.max(0, num(v)));
}

/** سعر البيع من التكلفة + هامش مستهدف: price = cost / (1 - margin) */
export function priceFromMargin(unitCost: unknown, margin: unknown): number {
  const c = nonNeg(unitCost);
  const m = clampPct(margin);
  if (m >= 100) return 0;
  return c / (1 - m / 100);
}

/** سعر البيع من التكلفة + ربح مستهدف للوحدة */
export function priceFromTargetProfit(unitCost: unknown, profitPerUnit: unknown): number {
  return nonNeg(unitCost) + num(profitPerUnit);
}

/** سعر البيع من التكلفة + نسبة زيادة (Cost Plus) */
export function priceFromMarkup(unitCost: unknown, markup: unknown): number {
  return nonNeg(unitCost) * (1 + num(markup) / 100);
}

/** نتيجة نقطة التعادل */
export interface BreakEven {
  /** هامش المساهمة = سعر البيع − التكلفة المتغيرة للوحدة */
  contribution: number;
  /** وحدات التعادل */
  units: number;
  /** إيراد التعادل */
  revenue: number;
  /** ممكنة؟ (السعر > المتغيرة والثابتة > 0) */
  feasible: boolean;
}

export function breakEven(fixed: unknown, sellPrice: unknown, varPerUnit: unknown): BreakEven {
  const f = nonNeg(fixed);
  const p = num(sellPrice);
  const v = nonNeg(varPerUnit);
  const contribution = p - v;
  if (f <= 0 || contribution <= 0) {
    return { contribution, units: 0, revenue: 0, feasible: false };
  }
  const units = f / contribution;
  return { contribution, units, revenue: units * p, feasible: true };
}

/**
 * الموازنة المرنة للسيناريوهات (Flexible Budget):
 * التكاليف الثابتة تبقى، والمتغيرة تتناسب مع الكمية،
 * وشبه المتغيرة تُقسم نصف ثابت + نصف متغير (افتراض موثق).
 */
export function flexBudget(
  fixed: unknown,
  variable: unknown,
  semi: unknown,
  baseQty: unknown,
  qty: unknown,
): { total: number; unit: number; ok: boolean } {
  const f = nonNeg(fixed);
  const v = nonNeg(variable);
  const s = nonNeg(semi);
  const base = nonNeg(baseQty);
  const q = nonNeg(qty);
  if (q <= 0) return { total: 0, unit: 0, ok: false };
  if (base <= 0) {
    const total = f + v + s;
    return { total, unit: total / q, ok: true };
  }
  const ratio = q / base;
  const total = f + s * 0.5 + (v + s * 0.5) * ratio;
  return { total, unit: total / q, ok: true };
}

/** تكلفة عنصر = الكمية × سعر الوحدة (لبنود الإدخال) */
export function lineCost(qty: unknown, unitPrice: unknown): number {
  return nonNeg(qty) * nonNeg(unitPrice);
}
