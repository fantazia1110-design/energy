/**
 * دورة حياة الشيكات — دوال نقية قابلة للاختبار الذهبي.
 *
 * صادر لمورد:  issued  -> cleared (صُرف من البنك) | bounced (ارتد) | cancelled
 * وارد من عميل: received -> cleared (حُصّل)        | bounced          | cancelled
 *
 * المحاسبة بحسابات وسيطة (أوراق دفع 2150 / أوراق قبض 1140) حتى لا يتحرك
 * رصيد البنك قبل الصرف/التحصيل الفعلي، ورصيد الطرف (مورد/عميل) يتحرك
 * عند الإصدار/الاستلام ويعود عند الارتداد/الإلغاء.
 */
import { dec, neg, type Dec } from './decimal';

export type ChequeDirection = 'issued' | 'received';
export type ChequeStatus = 'issued' | 'received' | 'cleared' | 'bounced' | 'cancelled';
export type ChequeAction = 'clear' | 'bounce' | 'cancel';
export type ChequeEvent = 'create' | ChequeAction;

const TRANSITIONS: Record<ChequeAction, ChequeStatus> = {
  clear: 'cleared',
  bounce: 'bounced',
  cancel: 'cancelled',
};

/** الشيك قيد التحصيل ما دامت حالته هي حالة إنشائه (issued/received). */
export function isPendingCheque(direction: ChequeDirection, status: ChequeStatus): boolean {
  return status === direction;
}

/** الحالة التالية لفعل على شيك، أو null لو الانتقال غير مسموح (حالة نهائية). */
export function nextChequeStatus(
  direction: ChequeDirection,
  status: ChequeStatus,
  action: ChequeAction
): ChequeStatus | null {
  if (!isPendingCheque(direction, status)) return null;
  return TRANSITIONS[action] ?? null;
}

export interface ChequeJournalLine {
  account: string;
  debit?: Dec;
  credit?: Dec;
  partyType?: 'customer' | 'supplier';
  partyId?: string | null;
}

/**
 * سطور قيد حدث شيك. الإلغاء يعكس قيد الإنشاء تمامًا مثل الارتداد،
 * والفرق بينهما توثيقي (سبب/تاريخ) لا محاسبي.
 */
export function chequeJournalLines(input: {
  direction: ChequeDirection;
  event: ChequeEvent;
  amount: Dec | string | number;
  supplierId?: string | null;
  customerId?: string | null;
}): ChequeJournalLine[] {
  const amount = dec(input.amount);
  if (input.direction === 'issued') {
    const ap: ChequeJournalLine = {
      account: 'ap_suppliers',
      partyType: 'supplier',
      partyId: input.supplierId ?? null,
    };
    switch (input.event) {
      case 'create':
        return [{ ...ap, debit: amount }, { account: 'cheques_payable', credit: amount }];
      case 'clear':
        return [{ account: 'cheques_payable', debit: amount }, { account: 'bank', credit: amount }];
      case 'bounce':
      case 'cancel':
        return [{ account: 'cheques_payable', debit: amount }, { ...ap, credit: amount }];
    }
  }
  const ar: ChequeJournalLine = {
    account: 'ar_customers',
    partyType: 'customer',
    partyId: input.customerId ?? null,
  };
  switch (input.event) {
    case 'create':
      return [{ account: 'cheques_receivable', debit: amount }, { ...ar, credit: amount }];
    case 'clear':
      return [{ account: 'bank', debit: amount }, { account: 'cheques_receivable', credit: amount }];
    case 'bounce':
    case 'cancel':
      return [{ ...ar, debit: amount }, { account: 'cheques_receivable', credit: amount }];
  }
}

/**
 * أثر حدث الشيك على رصيد الطرف الفرعي (مورد أو عميل) بإشارة:
 * الإصدار/الاستلام ينقص المستحق، والارتداد/الإلغاء يعيده، والصرف لا يمسّه.
 */
export function chequePartyBalanceDelta(event: ChequeEvent, amount: Dec | string | number): Dec {
  const value = dec(amount);
  if (event === 'create') return neg(value);
  if (event === 'bounce' || event === 'cancel') return value;
  return dec(0);
}
