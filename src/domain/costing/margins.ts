/**
 * دلالات الهامش والزيادة على التكلفة — معادلات نقية بلا تقريب وبلا عرض.
 *
 *  marginPct  = الربح ÷ سعر البيع    (هامش الربح على المبيعات)
 *  markupPct  = الربح ÷ التكلفة      (الزيادة على التكلفة — ليست هامشًا)
 *  priceFromMargin: سعر البيع = التكلفة ÷ (1 − الهامش/100)
 *
 * قرارات مثبتة:
 *  - الهامش السالب مسموح حسابيًا (بيع بخسارة) ونتيجته سعر أقل من التكلفة.
 *  - لا قسمة على صفر: مقام ≤ 0 أو هامش ≥ 100 ⇒ 0 بدل Infinity/NaN.
 *  - لا تقريب داخل هذه الدوال؛ المستهلك يقرّر سياسته (roundMoney عند العرض).
 */

function finite(value: number): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** هامش الربح على سعر البيع. إيراد ≤ 0 ⇒ 0. */
export function marginPct(profit: number, revenue: number): number {
  const r = finite(revenue);
  const p = finite(profit);
  if (r === null || p === null || r <= 0) return 0;
  return (p / r) * 100;
}

/** الزيادة على التكلفة (Markup). تكلفة ≤ 0 ⇒ 0. */
export function markupPct(profit: number, cost: number): number {
  const c = finite(cost);
  const p = finite(profit);
  if (c === null || p === null || c <= 0) return 0;
  return (p / c) * 100;
}

/**
 * سعر البيع من تكلفة الوحدة + هامش الربح المستهدف على البيع.
 * تكلفة ≤ 0 أو هامش ≥ 100 ⇒ 0 (لا سعر بلا تكلفة، ولا هامش كامل).
 */
export function priceFromMargin(unitCost: number, marginPctWanted: number): number {
  const c = finite(unitCost);
  const m = finite(marginPctWanted);
  if (c === null || m === null || c <= 0 || m >= 100) return 0;
  return c / (1 - m / 100);
}
