/**
 * الشيكات الصادرة والواردة — دورة حياة كاملة في معاملة واحدة لكل حدث:
 * إصدار/استلام (رصيد الطرف + حساب وسيط)، صرف/تحصيل (بنك)، ارتداد/إلغاء
 * (عكس الإنشاء وإعادة رصيد الطرف)، مع سجل أحداث وقيد لكل انتقال.
 */
import { and, desc, eq, isNull, or } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import {
  chequeEvents,
  cheques,
  customerAccountMovements,
  customers,
  supplierAccountMovements,
  suppliers,
} from '@/db/schema';
import { add, dec, gt, toFixed } from './decimal';
import { postEntry, type JournalSource } from './accounting-service';
import {
  chequeJournalLines,
  chequePartyBalanceDelta,
  nextChequeStatus,
  type ChequeAction,
  type ChequeDirection,
  type ChequeEvent,
  type ChequeStatus,
} from './cheque-core';
import type { DbClient, DbExecutor } from './server-db';

export class ChequeError extends Error {
  status = 400;
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'ChequeError';
    this.details = details;
    if (details && typeof details === 'object' && 'status' in details) {
      const status = Number((details as { status?: unknown }).status);
      if (Number.isInteger(status) && status >= 400 && status <= 599) this.status = status;
    }
  }
}

export interface CreateChequeParams {
  direction: ChequeDirection;
  chequeNumber: string;
  bankName: string;
  branchName?: string | null;
  amount: string | number;
  currencyCode?: string | null;
  issueDate?: string | null;
  dueDate: string;
  supplierId?: string | null;
  customerId?: string | null;
  section?: string | null;
  referenceType?: string | null;
  referenceId?: string | null;
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
}

function localizedName(name: unknown): string {
  if (typeof name === 'string') return name;
  if (name && typeof name === 'object') {
    const n = name as { ar?: string; en?: string };
    return n.ar || n.en || 'بدون اسم';
  }
  return 'بدون اسم';
}

function parseDate(value: string | null | undefined, label: string): string {
  const text = String(value || '').trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(Date.parse(text))) {
    throw new ChequeError(`${label} غير صالح`);
  }
  return text;
}

const JOURNAL_SOURCE: Record<ChequeDirection, Record<ChequeEvent, JournalSource>> = {
  issued: {
    create: 'cheque_issue', clear: 'cheque_clear', bounce: 'cheque_bounce', cancel: 'cheque_cancel',
  },
  received: {
    create: 'cheque_receive', clear: 'cheque_clear', bounce: 'cheque_bounce', cancel: 'cheque_cancel',
  },
};

const EVENT_LABEL: Record<ChequeDirection, Record<ChequeEvent, string>> = {
  issued: { create: 'إصدار شيك', clear: 'صرف شيك', bounce: 'ارتداد شيك', cancel: 'إلغاء شيك' },
  received: { create: 'استلام شيك', clear: 'تحصيل شيك', bounce: 'ارتداد شيك', cancel: 'إلغاء شيك' },
};

/** يحرّك رصيد الطرف الفرعي ويسجّل حركته — بلا أثر عند الصرف/التحصيل. */
async function applyPartyBalance(
  tx: DbExecutor,
  cheque: { id: string; direction: ChequeDirection; supplierId: string | null; customerId: string | null; chequeNumber: string },
  event: ChequeEvent,
  amount: ReturnType<typeof dec>,
  now: Date
) {
  const delta = chequePartyBalanceDelta(event, amount);
  if (delta === 0n) return;
  const description = `${EVENT_LABEL[cheque.direction][event]} ${cheque.chequeNumber}`;
  if (cheque.direction === 'issued' && cheque.supplierId) {
    const [supplier] = await tx.select().from(suppliers)
      .where(eq(suppliers.id, cheque.supplierId)).for('update').limit(1);
    if (!supplier) throw new ChequeError('المورد غير موجود', { status: 404 });
    const before = dec(supplier.balance);
    const after = add(before, delta);
    await tx.update(suppliers).set({ balance: toFixed(after, 2), updatedAt: now })
      .where(eq(suppliers.id, supplier.id));
    await tx.insert(supplierAccountMovements).values({
      id: uuidv4(),
      supplierId: supplier.id,
      movementType: delta < 0n ? 'debit' : 'credit',
      amount: toFixed(amount, 2),
      balanceBefore: toFixed(before, 2),
      balanceAfter: toFixed(after, 2),
      referenceType: 'cheque',
      referenceId: cheque.id,
      description,
      createdAt: now,
    });
  } else if (cheque.direction === 'received' && cheque.customerId) {
    const [customer] = await tx.select().from(customers)
      .where(eq(customers.id, cheque.customerId)).for('update').limit(1);
    if (!customer) throw new ChequeError('العميل غير موجود', { status: 404 });
    const before = dec(customer.balance);
    const after = add(before, delta);
    await tx.update(customers).set({ balance: toFixed(after, 2), updatedAt: now })
      .where(eq(customers.id, customer.id));
    await tx.insert(customerAccountMovements).values({
      id: uuidv4(),
      customerId: customer.id,
      movementType: delta < 0n ? 'credit' : 'debit',
      amount: toFixed(amount, 2),
      balanceBefore: toFixed(before, 2),
      balanceAfter: toFixed(after, 2),
      referenceType: 'cheque',
      referenceId: cheque.id,
      description,
      createdAt: now,
    });
  }
}

export async function createCheque(tx: DbExecutor, params: CreateChequeParams) {
  if (params.direction !== 'issued' && params.direction !== 'received') {
    throw new ChequeError('اتجاه الشيك غير صالح (issued أو received)');
  }
  const chequeNumber = String(params.chequeNumber || '').trim();
  const bankName = String(params.bankName || '').trim();
  if (!chequeNumber) throw new ChequeError('رقم الشيك مطلوب');
  if (!bankName) throw new ChequeError('اسم البنك مطلوب');
  const amount = dec(params.amount);
  if (!gt(amount, 0)) throw new ChequeError('مبلغ الشيك يجب أن يكون أكبر من صفر');
  const issueDate = parseDate(params.issueDate || new Date().toISOString().slice(0, 10), 'تاريخ الإصدار');
  const dueDate = parseDate(params.dueDate, 'تاريخ الاستحقاق');
  if (dueDate < issueDate) throw new ChequeError('تاريخ الاستحقاق قبل تاريخ الإصدار');

  const now = new Date();
  let partyName: string;
  let partySection: string | null = null;
  let supplierId: string | null = null;
  let customerId: string | null = null;

  // سقف الشيك هو المستحق على الطرف — مثل سقف الدفعة، بلا رصيد سالب صامت.
  if (params.direction === 'issued') {
    if (!params.supplierId) throw new ChequeError('الشيك الصادر يتطلب موردًا');
    const [supplier] = await tx.select().from(suppliers)
      .where(eq(suppliers.id, params.supplierId)).for('update').limit(1);
    if (!supplier) throw new ChequeError('المورد غير موجود', { status: 404 });
    if (params.organizationId && supplier.organizationId && supplier.organizationId !== params.organizationId) {
      throw new ChequeError('المورد غير موجود', { status: 404 });
    }
    if (params.section && supplier.section && supplier.section !== params.section) {
      throw new ChequeError('المورد غير موجود', { status: 404 });
    }
    partySection = supplier.section ?? null;
    if (gt(amount, dec(supplier.balance))) {
      throw new ChequeError('مبلغ الشيك يتجاوز رصيد المورد المستحق', {
        balance: toFixed(dec(supplier.balance), 2),
        amount: toFixed(amount, 2),
      });
    }
    supplierId = supplier.id;
    partyName = localizedName(supplier.name);
  } else {
    if (!params.customerId) throw new ChequeError('الشيك الوارد يتطلب عميلًا');
    const [customer] = await tx.select().from(customers)
      .where(eq(customers.id, params.customerId)).for('update').limit(1);
    if (!customer) throw new ChequeError('العميل غير موجود', { status: 404 });
    if (params.organizationId && customer.organizationId && customer.organizationId !== params.organizationId) {
      throw new ChequeError('العميل غير موجود', { status: 404 });
    }
    if (params.section && customer.section && customer.section !== params.section) {
      throw new ChequeError('العميل غير موجود', { status: 404 });
    }
    partySection = customer.section ?? null;
    if (gt(amount, dec(customer.balance))) {
      throw new ChequeError('مبلغ الشيك يتجاوز رصيد العميل المستحق', {
        balance: toFixed(dec(customer.balance), 2),
        amount: toFixed(amount, 2),
      });
    }
    customerId = customer.id;
    partyName = localizedName(customer.name);
  }

  const chequeId = uuidv4();
  let created: typeof cheques.$inferSelect;
  try {
    [created] = await tx.insert(cheques).values({
      id: chequeId,
      organizationId: params.organizationId || null,
      // بلا قسم صريح: قسم الشيك هو قسم طرفه، فلا يظهر في كل الأقسام.
      section: params.section || partySection,
      direction: params.direction,
      status: params.direction,
      chequeNumber,
      bankName,
      branchName: params.branchName?.trim() || null,
      amount: toFixed(amount, 2),
      currencyCode: params.currencyCode?.trim().toUpperCase() || null,
      issueDate,
      dueDate,
      supplierId,
      customerId,
      partyName,
      referenceType: params.referenceType?.trim() || null,
      referenceId: params.referenceId || null,
      notes: params.notes?.trim() || null,
      createdBy: params.createdBy || null,
      createdAt: now,
      updatedAt: now,
    }).returning();
  } catch (error) {
    const pgCode = (error as { code?: string })?.code
      ?? (error as { cause?: { code?: string } })?.cause?.code;
    if (pgCode === '23505') {
      throw new ChequeError(`رقم الشيك «${chequeNumber}» مستخدم بالفعل على نفس البنك والاتجاه`, { status: 409 });
    }
    throw error;
  }

  await tx.insert(chequeEvents).values({
    id: uuidv4(),
    chequeId,
    fromStatus: null,
    toStatus: params.direction,
    eventDate: issueDate,
    createdBy: params.createdBy || null,
    createdAt: now,
  });

  await applyPartyBalance(tx, {
    id: chequeId, direction: params.direction, supplierId, customerId, chequeNumber,
  }, 'create', amount, now);

  await postEntry(tx, {
    sourceType: JOURNAL_SOURCE[params.direction].create,
    sourceId: chequeId,
    description: `${EVENT_LABEL[params.direction].create} ${chequeNumber} — ${partyName}`,
    date: now,
    section: params.section || partySection,
    organizationId: params.organizationId || null,
    createdBy: params.createdBy || null,
    lines: chequeJournalLines({ direction: params.direction, event: 'create', amount, supplierId, customerId }),
  });

  return created;
}

export interface TransitionChequeParams {
  action: ChequeAction;
  date?: string | null;
  reason?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
}

export async function transitionCheque(tx: DbExecutor, chequeId: string, params: TransitionChequeParams) {
  if (!['clear', 'bounce', 'cancel'].includes(params.action)) {
    throw new ChequeError('فعل الشيك غير صالح (clear أو bounce أو cancel)');
  }
  const [cheque] = await tx.select().from(cheques)
    .where(eq(cheques.id, chequeId)).for('update').limit(1);
  if (!cheque) throw new ChequeError('الشيك غير موجود', { status: 404 });
  if (params.organizationId && cheque.organizationId && cheque.organizationId !== params.organizationId) {
    throw new ChequeError('الشيك غير موجود', { status: 404 });
  }
  const direction = cheque.direction as ChequeDirection;
  const status = cheque.status as ChequeStatus;
  const target = nextChequeStatus(direction, status, params.action);
  if (!target) {
    // إعادة إرسال نفس الانتقال الناجح آمنة: نعيد الحالة كما هي بلا قيد مكرر.
    const already = { clear: 'cleared', bounce: 'bounced', cancel: 'cancelled' }[params.action];
    if (status === already) return cheque;
    throw new ChequeError(`لا يمكن تنفيذ «${params.action}» على شيك حالته ${status}`, { status: 409 });
  }

  const now = new Date();
  const eventDate = parseDate(params.date || now.toISOString().slice(0, 10), 'تاريخ الحدث');
  const amount = dec(cheque.amount);

  const [updated] = await tx.update(cheques).set({
    status: target,
    ...(params.action === 'clear' ? { clearedDate: eventDate } : {}),
    ...(params.action === 'bounce' ? { bouncedDate: eventDate, bounceReason: params.reason?.trim() || null } : {}),
    ...(params.action === 'cancel' ? { cancelledDate: eventDate } : {}),
    updatedAt: now,
  }).where(eq(cheques.id, chequeId)).returning();

  await tx.insert(chequeEvents).values({
    id: uuidv4(),
    chequeId,
    fromStatus: status,
    toStatus: target,
    eventDate,
    reason: params.reason?.trim() || null,
    createdBy: params.createdBy || null,
    createdAt: now,
  });

  await applyPartyBalance(tx, {
    id: chequeId,
    direction,
    supplierId: cheque.supplierId,
    customerId: cheque.customerId,
    chequeNumber: cheque.chequeNumber,
  }, params.action, amount, now);

  await postEntry(tx, {
    sourceType: JOURNAL_SOURCE[direction][params.action],
    sourceId: chequeId,
    description: `${EVENT_LABEL[direction][params.action]} ${cheque.chequeNumber} — ${cheque.partyName || ''}`.trim(),
    date: now,
    section: cheque.section,
    organizationId: params.organizationId || cheque.organizationId || null,
    createdBy: params.createdBy || null,
    lines: chequeJournalLines({
      direction, event: params.action, amount,
      supplierId: cheque.supplierId, customerId: cheque.customerId,
    }),
  });

  return updated;
}

export async function listCheques(
  dbClient: DbClient,
  filters: {
    direction?: string | null; status?: string | null; supplierId?: string | null;
    customerId?: string | null; section?: string | null; dueBefore?: string | null;
    limit?: number; organizationId?: string;
  } = {}
) {
  const conditions = [];
  if (filters.organizationId) {
    conditions.push(or(eq(cheques.organizationId, filters.organizationId), isNull(cheques.organizationId))!);
  }
  if (filters.direction) conditions.push(eq(cheques.direction, filters.direction));
  if (filters.status) conditions.push(eq(cheques.status, filters.status));
  if (filters.supplierId) conditions.push(eq(cheques.supplierId, filters.supplierId));
  if (filters.customerId) conditions.push(eq(cheques.customerId, filters.customerId));
  if (filters.section) conditions.push(eq(cheques.section, filters.section));
  const rows = await dbClient.select().from(cheques)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(cheques.dueDate, desc(cheques.createdAt))
    .limit(Math.min(500, filters.limit || 100));
  return filters.dueBefore ? rows.filter((r) => r.dueDate <= filters.dueBefore!) : rows;
}

export async function getCheque(dbClient: DbClient, id: string, organizationId?: string) {
  const [row] = await dbClient.select().from(cheques)
    .where(and(
      eq(cheques.id, id),
      organizationId ? or(eq(cheques.organizationId, organizationId), isNull(cheques.organizationId)) : undefined
    ))
    .limit(1);
  if (!row) return null;
  const events = await dbClient.select().from(chequeEvents)
    .where(eq(chequeEvents.chequeId, id))
    .orderBy(chequeEvents.createdAt);
  return { ...row, events };
}
