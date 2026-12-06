/**
 * Phase 1d — مرجع محاسبي مركزي للهامش (لا يغيّر معادلات التخزين القائمة).
 *
 * sellingPrice = cost / (1 - marginPct / 100)   [هامش على البيع]
 * margin = (price - cost) / price × 100
 * markup = (price - cost) / cost × 100          [عائد على التكلفة — يُسمى كذلك ولا يُسمّى هامشًا]
 */
export function priceFromCostAndMargin(cost: number, marginPct: number): number {
  if (!Number.isFinite(cost) || cost <= 0) throw new Error('التكلفة يجب أن تكون أكبر من صفر.');
  if (!Number.isFinite(marginPct) || marginPct < 0 || marginPct >= 100) {
    throw new Error('هامش الربح يجب أن يكون من 0 إلى أقل من 100.');
  }
  return cost / (1 - marginPct / 100);
}

export function marginPct(price: number, cost: number): number {
  if (!Number.isFinite(price) || price <= 0) return 0;
  return ((price - cost) / price) * 100;
}

export function markupPct(price: number, cost: number): number {
  if (!Number.isFinite(cost) || cost <= 0) return 0;
  return ((price - cost) / cost) * 100;
}

/** فحص 400 للمتبنيات 0≤m<100 — للتحقق قبل أي حساب (دالة الحساب ليست تحققًا). */
export function validateMarginPct(marginPct: number): void {
  if (!Number.isFinite(marginPct) || marginPct < 0 || marginPct >= 100) {
    throw new Error('هامش الربح يجب أن يكون من 0 إلى أقل من 100.');
  }
}
