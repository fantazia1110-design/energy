/* ═══ purchaseslib المركزي — ملفات مدموجة في purchases.ts (بانر باسم كل ملف أصلي). ═══ */

import { type Dec, add, dec, div, gt, minDec, mul, sub } from '@/lib/core';

/* ═════════ src/lib/purchase-return-core.ts (مدمج) ═════════ */
/**
 * حسابات مرتجع المشتريات — دوال نقية قابلة للاختبار الذهبي.
 *
 * المرتجع يعكس إذن الاستلام بنفس تكلفته الأصلية: بند الاستلام يحمل قيمة
 * مخزون شاملة الشحن/الجمارك (landed) وبعد الخصم، والمستحق للمورد هو
 * صافي البضاعة + نصيبها من الضريبة (بلا landed، فهو مدفوع لغير المورد).
 * نصيب كل بند يُشتق تناسبيًا من إجماليات الإذن المحفوظة، فلا نحتاج أعمدة
 * إضافية على بنود الاستلام ولا نعيد تسعير المرتجع بسعر اليوم.
 */


export interface ReceiptLineReturnInput {
  /** كمية بند الاستلام بوحدة الشراء */
  receiptLineQuantity: Dec | string | number;
  /** قيمة مخزون بند الاستلام بالأساسية (line_total: شاملة landed وبعد الخصم) */
  receiptLineInventoryValue: Dec | string | number;
  /** مجموع قيم مخزون كل بنود الإذن بالأساسية */
  receiptInventoryTotal: Dec | string | number;
  /** ضريبة الإذن بالأساسية */
  receiptTaxTotal: Dec | string | number;
  /** شحن+جمارك الإذن بالأساسية */
  receiptLandedTotal: Dec | string | number;
  /** كمية المرتجع بوحدة الشراء نفسها */
  returnQuantity: Dec | string | number;
}

export interface ReceiptLineReturnAmounts {
  /** صافي قيمة البضاعة المرتجعة (قبل الضريبة، بلا landed) */
  netGoods: Dec;
  tax: Dec;
  landed: Dec;
  /** قيمة المخزون المُخرجة (netGoods + landed) */
  inventory: Dec;
  /** المستحق المعكوس للمورد (netGoods + tax) */
  payable: Dec;
}

export function receiptLineReturnAmounts(input: ReceiptLineReturnInput): ReceiptLineReturnAmounts {
  const lineQty = dec(input.receiptLineQuantity);
  const returnQty = dec(input.returnQuantity);
  const lineInventory = dec(input.receiptLineInventoryValue);
  const inventoryTotal = dec(input.receiptInventoryTotal);
  const taxTotal = dec(input.receiptTaxTotal);
  const landedTotal = dec(input.receiptLandedTotal);
  if (!gt(lineQty, 0) || !gt(returnQty, 0)) {
    return { netGoods: dec(0), tax: dec(0), landed: dec(0), inventory: dec(0), payable: dec(0) };
  }
  const fraction = div(returnQty, lineQty);
  const netGoodsTotal = sub(inventoryTotal, landedTotal);
  // landed وُزّع على البنود بنسبة صافي بضاعتها، لذا صافي البند يُستعاد
  // بضرب قيمة مخزونه في نسبة الصافي إلى إجمالي قيمة المخزون.
  const lineNetGoods = gt(inventoryTotal, 0) && gt(netGoodsTotal, 0)
    ? div(mul(lineInventory, netGoodsTotal), inventoryTotal)
    : lineInventory;
  const lineTax = gt(netGoodsTotal, 0) && gt(taxTotal, 0)
    ? div(mul(taxTotal, lineNetGoods), netGoodsTotal)
    : dec(0);
  const inventory = mul(lineInventory, fraction);
  const netGoods = mul(lineNetGoods, fraction);
  const tax = mul(lineTax, fraction);
  return {
    netGoods,
    tax,
    landed: sub(inventory, netGoods),
    inventory,
    payable: add(netGoods, tax),
  };
}

export type PurchaseReturnRefundMethod = 'balance' | 'cash';

export interface PurchaseReturnSettlementInput {
  /** المستحق المعكوس (صافي بضاعة + ضريبة) */
  payable: Dec | string | number;
  landed: Dec | string | number;
  /** هل ردّ المورد الشحن/الجمارك؟ لا = تصبح مصروفًا على المنشأة */
  landedRecovered: boolean;
  refundMethod: PurchaseReturnRefundMethod;
  supplierBalance: Dec | string | number;
}

export interface PurchaseReturnSettlement {
  /** ما يُخصم من رصيد المورد فعلًا (بسقف الرصيد — لا رصيد سالب صامت) */
  balanceApplied: Dec;
  /** ما يُسترد نقدًا (كاملًا في وضع cash، أو الفائض فوق الرصيد في وضع balance) */
  cashRefund: Dec;
  /** landed غير المسترد — يُرحَّل مصروفًا */
  landedExpense: Dec;
}

/**
 * تسوية المرتجع. توازن القيد مضمون بالبناء:
 * مدين (رصيد مورد + نقدي + مصروف landed) = دائن (مخزون + ضريبة)
 * لأن payable + landed = (netGoods + tax) + landed = inventory + tax.
 */
export function settlePurchaseReturn(input: PurchaseReturnSettlementInput): PurchaseReturnSettlement {
  const payable = dec(input.payable);
  const landed = dec(input.landed);
  const owed = input.landedRecovered ? add(payable, landed) : payable;
  const balance = dec(input.supplierBalance);
  const balanceApplied = input.refundMethod === 'balance'
    ? minDec(owed, gt(balance, 0) ? balance : dec(0))
    : dec(0);
  return {
    balanceApplied,
    cashRefund: sub(owed, balanceApplied),
    landedExpense: input.landedRecovered ? dec(0) : landed,
  };
}

/** أقصى كمية قابلة للإرجاع من بند استلام بعد مرتجعات سابقة مرحَّلة. */
export function maxReturnableQuantity(
  receivedQuantity: Dec | string | number,
  alreadyReturned: Dec | string | number
): Dec {
  const remaining = sub(dec(receivedQuantity), dec(alreadyReturned));
  return gt(remaining, 0) ? remaining : dec(0);
}

/**
 * متوسط التكلفة بعد إخراج مرتجع بتكلفة الاستلام الأصلية — العكس الحسابي
 * للمتوسط المرجّح عند الاستلام. لو لم يتبقَّ مخزون يبقى المتوسط كما هو
 * (الاستلام التالي يعيد حسابه من الصفر)، والقيمة السالبة تُقصّ عند صفر
 * بدل متوسط سالب يلوّث التكلفة.
 */
export function avgCostAfterReturn(input: {
  currentQuantity: Dec | string | number;
  currentAvg: Dec | string | number;
  returnStockQuantity: Dec | string | number;
  returnUnitCost: Dec | string | number;
}): Dec {
  const qty = dec(input.currentQuantity);
  const avg = dec(input.currentAvg);
  const outQty = dec(input.returnStockQuantity);
  const remaining = sub(qty, outQty);
  if (!gt(remaining, 0) || !gt(outQty, 0)) return avg;
  const remainingValue = sub(mul(qty, avg), mul(outQty, dec(input.returnUnitCost)));
  if (!gt(remainingValue, 0)) return dec(0);
  return div(remainingValue, remaining);
}

/* ═════════ src/lib/purchase-returns-cheques-ui.ts (مدمج) ═════════ */
/**
 * تسميات وحسابات عرض نقية لشاشتي مرتجعات الشراء والشيكات —
 * مصدر واحد للنصوص العربية والحالات حتى لا تتكرر بين الشاشتين
 * والاختبارات، وبلا أي اعتماد على قاعدة البيانات أو الواجهة.
 */

export type ChequeDirectionUi = 'issued' | 'received';
export type ChequeStatusUi = 'issued' | 'received' | 'cleared' | 'bounced' | 'cancelled';
export type ChequeActionUi = 'clear' | 'bounce' | 'cancel';
export type BadgeTone = 'neutral' | 'green' | 'amber' | 'red' | 'blue' | 'indigo';

export function chequeDirectionLabel(direction: string): string {
  return direction === 'issued' ? 'صادر لمورد' : direction === 'received' ? 'وارد من عميل' : direction;
}

/** حالة الشيك بنص يفرّق بين الصادر والوارد (صُرف/حُصّل، قيد الصرف/قيد التحصيل). */
export function chequeStatusLabel(direction: string, status: string): string {
  switch (status) {
    case 'issued':
      return 'قيد الصرف';
    case 'received':
      return 'قيد التحصيل';
    case 'cleared':
      return direction === 'issued' ? 'صُرف من البنك' : 'حُصّل في البنك';
    case 'bounced':
      return 'مرتد';
    case 'cancelled':
      return 'ملغي';
    default:
      return status;
  }
}

export function chequeStatusTone(status: string): BadgeTone {
  switch (status) {
    case 'cleared':
      return 'green';
    case 'bounced':
      return 'red';
    case 'cancelled':
      return 'neutral';
    case 'issued':
    case 'received':
      return 'amber';
    default:
      return 'neutral';
  }
}

export function chequeActionLabel(direction: string, action: ChequeActionUi): string {
  if (action === 'clear') return direction === 'issued' ? 'صرف الشيك' : 'تحصيل الشيك';
  if (action === 'bounce') return 'تسجيل الارتداد';
  return 'إلغاء الشيك';
}

/** الشيك ما زال مفتوحًا ما دامت حالته هي حالة إنشائه — نفس قاعدة الخادم. */
export function isChequePending(direction: string, status: string): boolean {
  return status === direction;
}

/** شيك مفتوح فات تاريخ استحقاقه (مقارنة ISO yyyy-mm-dd نصية آمنة). */
export function isChequeOverdue(
  direction: string,
  status: string,
  dueDate: string | null | undefined,
  todayIso: string
): boolean {
  if (!isChequePending(direction, status) || !dueDate) return false;
  return String(dueDate).slice(0, 10) < todayIso.slice(0, 10);
}

export function purchaseReturnStatusLabel(status: string): string {
  if (status === 'posted') return 'مُرحّل';
  if (status === 'cancelled') return 'ملغي';
  return status;
}

export function purchaseReturnStatusTone(status: string): BadgeTone {
  if (status === 'posted') return 'green';
  if (status === 'cancelled') return 'red';
  return 'neutral';
}

export function refundMethodLabel(method: string): string {
  if (method === 'balance') return 'خصم من رصيد المورد';
  if (method === 'cash') return 'استرداد نقدي';
  return method;
}

export function purchaseItemTypeLabel(itemType: string): string {
  if (itemType === 'raw_material') return 'مادة خام';
  if (itemType === 'packaging') return 'عبوة / تغليف';
  if (itemType === 'product') return 'منتج جاهز';
  return itemType;
}

/**
 * المتاح للإرجاع من بند استلام بعد مرتجعات سابقة — للعرض والتحقق
 * في الواجهة فقط؛ الخادم يعيد الفحص تراكميًا داخل المعاملة.
 */
export function remainingReturnable(received: string | number, alreadyReturned: string | number): number {
  const remaining = (parseFloat(String(received)) || 0) - (parseFloat(String(alreadyReturned)) || 0);
  return remaining > 0 ? Math.round(remaining * 10000) / 10000 : 0;
}
