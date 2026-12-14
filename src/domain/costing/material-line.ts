/**
 * سطر مادة خام — الكمية ووحدتها وسعر الكيلو → الكيلوجرام والجرامات والتكلفة.
 *
 * القرار المرتبط (وحدة «تكلفة الخامات»):
 *  - لا معامل افتراضي: `factor` يُمرَّر جاهزًا من `resolveUnit` في طبقة المكتبة،
 *    و`null` معناها «وحدة غير معروفة/تالفة» ⇒ السطر **غير صالح**.
 *  - القيم غير الصالحة (سالب/NaN/Infinity) تُرفض ولا تتحول إلى صفر.
 *  - السطر غير الصالح لا يحمل أرقامًا (`null`) بدل صفر يبدو ماليًا حقيقيًا.
 *
 * طبقة نطاق فقط: بلا React وبلا وحدات قياس مستوردة — والحساب عديم التقريب
 * (المستهلك هو من يقرّر التقريب عند العرض).
 */

export type MaterialLineReason =
  | 'unit-invalid'
  | 'quantity-invalid'
  | 'price-invalid'
  | 'arithmetic-invalid';

export type MaterialLine = {
  valid: boolean;
  reason: MaterialLineReason | null;
  /** الكمية بالكيلوجرام (أساس الوزن في البرنامج) */
  kg: number | null;
  grams: number | null;
  /** تكلفة السطر = الكيلوجرام × سعر الكيلو */
  cost: number | null;
  /** سعر الكيلو كما هو مُدخل (بلا تحويل) */
  pricePerKg: number | null;
};

const invalid = (reason: MaterialLineReason): MaterialLine => ({
  valid: false,
  reason,
  kg: null,
  grams: null,
  cost: null,
  pricePerKg: null,
});

const toNumber = (v: unknown): number => (typeof v === 'number' ? v : Number(v));

/**
 * يحلّ سطر مادة واحدة. `factor` هو معامل الوحدة إلى الأساس (كجم)،
 * ويُمرَّر `null` عندما تكون الوحدة مجهولة أو معاملها غير منتهٍ/≤0.
 */
export function resolveMaterialLine(input: { quantity: unknown; price: unknown; factor: number | null }): MaterialLine {
  const factor = input.factor;
  if (factor === null || typeof factor !== 'number' || !Number.isFinite(factor) || factor <= 0) {
    return invalid('unit-invalid');
  }
  const quantity = toNumber(input.quantity);
  if (!Number.isFinite(quantity) || quantity < 0) return invalid('quantity-invalid');
  const price = toNumber(input.price);
  if (!Number.isFinite(price) || price < 0) return invalid('price-invalid');

  const kg = quantity * factor;
  const grams = kg * 1000;
  const cost = kg * price;
  if (!Number.isFinite(kg) || !Number.isFinite(grams) || !Number.isFinite(cost)) {
    return invalid('arithmetic-invalid');
  }
  return { valid: true, reason: null, kg, grams, cost, pricePerKg: price };
}
