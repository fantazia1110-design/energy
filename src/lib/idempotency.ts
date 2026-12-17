/**
 * منع تكرار العمليات المالية (D1 — Idempotency).
 *
 * المشكلة: ضغط «تسجيل الدفع» مرتين، أو إعادة إرسال الطلب عند فشل الشبكة،
 * يُنشئ عمليتين ماليتين منفصلتين. خطأ مالي صامت لا يمكن اكتشافه لاحقًا.
 *
 * الحل: مفتاح فريد لكل محاولة منطقية، يُحجز **داخل نفس معاملة** العملية.
 * أي محاولة مكرّرة تصطدم بالقيد الفريد `idempotency_keys_scope_key_uidx`
 * على مستوى قاعدة البيانات — لا على مستوى التطبيق — فلا تنجح حتى مع
 * طلبات متزامنة تمامًا.
 *
 * دورة الحياة:
 *   1. claim()   — يحجز المفتاح (status='pending'). يفشل إن كان محجوزًا.
 *   2. complete() — يضع result_id و status='done' بعد نجاح العملية.
 *   3. release()  — يحرّر الحجز (status='failed') عند فشل العملية،
 *                   فيسمح بإعادة المحاولة بنفس المفتاح.
 *
 * كل الدوال تعمل على DbExecutor (عميل أو معاملة) — لا تفتح معاملة بنفسها.
 */
import { and, eq } from 'drizzle-orm';
import type { DbExecutor } from '@/lib/server-db';
import { idempotencyKeys } from '@/db/schema';

/** نطاقات العمليات المدعومة — تُستخدم كنصف أول من المفتاح الفريد. */
export const IdempotencyScope = {
  INVOICE_CREATE: 'invoice.create',
  CUSTOMER_PAYMENT: 'customer_payment.create',
  SUPPLIER_PAYMENT: 'supplier_payment.create',
  INVOICE_RETURN: 'invoice_return.create',
  GOODS_RECEIPT: 'goods_receipt.create',
  INVENTORY_ADJUST: 'inventory_adjust.create',
  TRANSFER: 'transfer.create',
  STOCKTAKE_POST: 'stocktake.post',
  PRODUCTION_COMPLETE: 'production.complete',
} as const;

export type IdempotencyScopeValue = (typeof IdempotencyScope)[keyof typeof IdempotencyScope];

export class IdempotencyConflictError extends Error {
  constructor(
    readonly scope: string,
    readonly key: string,
    readonly existingResultId: string | null,
    readonly existingStatus: string
  ) {
    super('تمّت معالجة هذه العملية بالفعل');
    this.name = 'IdempotencyConflictError';
  }
}

/** نتيجة محاولة الحجز. */
export type ClaimResult =
  | { claimed: true }
  | { claimed: false; resultId: string | null; status: string };

/**
 * يحجز مفتاحًا جديدًا. يجب أن يُستدعى **داخل** معاملة العملية نفسها،
 * قبل أي إدراج مالي، حتى يشارك الحجز مصير العملية (commit/rollback).
 *
 * @throws IdempotencyConflictError إذا كان المفتاح محجوزًا وناجحًا سابقًا.
 */
export async function claim(
  tx: DbExecutor,
  params: {
    scope: IdempotencyScopeValue | string;
    key: string;
    organizationId?: string | null;
    requestHash?: string | null;
  }
): Promise<ClaimResult> {
  const scope = String(params.scope || '').trim();
  const key = String(params.key || '').trim();

  if (!scope) throw new Error('idempotency: scope مطلوب');
  if (!key) throw new Error('idempotency: key مطلوب');
  if (key.length > 200) throw new Error('idempotency: key طويل جدًا');

  // المحاولة الأولى: إدراج مباشر. إن نجح، فالمفتاح لنا.
  // ON CONFLICT DO NOTHING يجعلها ذرّية دون انتظار أو استثناء.
  const inserted = await (tx as DbExecutor)
    .insert(idempotencyKeys)
    .values({
      scope,
      key,
      organizationId: params.organizationId ?? null,
      requestHash: params.requestHash ?? null,
      status: 'pending',
    })
    .onConflictDoNothing({ target: [idempotencyKeys.scope, idempotencyKeys.key] })
    .returning({ id: idempotencyKeys.id });

  if (inserted.length > 0) return { claimed: true };

  // المفتاح موجود مسبقًا — نقرأ حالته لنقرر: مكتمل (نُعيد النتيجة) أم جارٍ/فاشل.
  const [existing] = await (tx as DbExecutor)
    .select({
      resultId: idempotencyKeys.resultId,
      status: idempotencyKeys.status,
      requestHash: idempotencyKeys.requestHash,
    })
    .from(idempotencyKeys)
    .where(and(eq(idempotencyKeys.scope, scope), eq(idempotencyKeys.key, key)))
    .limit(1);

  if (!existing) {
    // حالة نادرة: حُذف بين الإدراج والقراءة. نعتبرها تعارضًا آمنًا.
    throw new IdempotencyConflictError(scope, key, null, 'unknown');
  }

  // Callers opting into payload binding must never replay a key for a different
  // request, including an older key that was stored without a hash.
  if (params.requestHash != null && existing.requestHash !== params.requestHash) {
    throw new IdempotencyConflictError(scope, key, existing.resultId ?? null, 'payload_mismatch');
  }

  if (existing.status === 'done') {
    return { claimed: false, resultId: existing.resultId ?? null, status: 'done' };
  }

  // 'pending' أو 'failed': المفتاح ما زال محجوزًا من محاولة لم تكتمل.
  // 'failed' يُحرَّر صريحًا بـ release() فلا يصل هنا، لكن نتعامل بأمان.
  return { claimed: false, resultId: existing.resultId ?? null, status: existing.status };
}

/**
 * يُثبت نجاح العملية ويربطها بالكيان المُنشأ.
 * بعد هذا، أي إعادة إرسال بنفس المفتاح تُعيد نفس النتيجة دون تنفيذ.
 */
export async function complete(
  tx: DbExecutor,
  params: { scope: string; key: string; resultId: string }
): Promise<void> {
  await (tx as DbExecutor)
    .update(idempotencyKeys)
    .set({ status: 'done', resultId: params.resultId, completedAt: new Date() })
    .where(and(eq(idempotencyKeys.scope, params.scope), eq(idempotencyKeys.key, params.key)));
}

/**
 * يحرّر الحجز عند فشل العملية، فيسمح بإعادة المحاولة بنفس المفتاح.
 * يُستدعى داخل معاملة منفصلة فقط (لأن معاملة العملية تكون قد تراجعت).
 */
export async function release(tx: DbExecutor, params: { scope: string; key: string }): Promise<void> {
  await (tx as DbExecutor)
    .delete(idempotencyKeys)
    .where(and(eq(idempotencyKeys.scope, params.scope), eq(idempotencyKeys.key, params.key), eq(idempotencyKeys.status, 'pending')));
}

/**
 * يتحقّق أن المفتاح صالح كمعرّف طلب: نص غير فارغ بطول معقول.
 * مفاتيح UUID مفضّلة، لكن نقبل أي نص قصير (لتوافق العملاء).
 */
export function isValidKey(key: unknown): key is string {
  return typeof key === 'string' && key.trim().length > 0 && key.trim().length <= 200;
}
