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
