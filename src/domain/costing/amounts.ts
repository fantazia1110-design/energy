/**
 * طبقة نطاق التكلفة — قيم السطور (كمية × سعر وحدة).
 *
 * الحدود المقصودة (مثبتة في تقرير `reports/architecture/PHASE-1-UNIT-COSTING.md`):
 *  - لا React · لا قاعدة بيانات · لا Drizzle.
 *  - لا تحويل وحدات: المستدعي يمرّر الكمية والسعر **بنفس الوحدة المتفق عليها**.
 *  - لا عملة: الحساب عديم العملة، والعرض يتولاه `formatCurrency`/`formatMoney`.
 *  - لا تقريب هنا: التقريب سياسة مستقلة في `rounding.ts` يطبّقها المستهلك.
 *
 * المدخلات غير الصالحة **تُرفض** ولا تُصفَّر صامتة (قرار المالك: الرفض عند التحقق).
 */

/** خطأ نطاق التكلفة — رسالة عربية قابلة للعرض في الواجهة كما هي. */
export class CostingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CostingError';
  }
}

function assertFinite(value: number, label: string): void {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new CostingError(`${label} غير صالح — يجب أن يكون رقمًا منتهيًا.`);
  }
  if (value < 0) {
    throw new CostingError(`${label} لا يقبل قيمة سالبة (${value}).`);
  }
}

/**
 * تكلفة سطر = الكمية × سعر الوحدة.
 * القيم الصالحة تُحسب بدقة كاملة بلا تقريب، والسالبة/غير المنتهية تُرفض.
 */
export function lineAmount(quantity: number, unitPrice: number): number {
  assertFinite(quantity, 'الكمية');
  assertFinite(unitPrice, 'سعر الوحدة');
  return quantity * unitPrice;
}
