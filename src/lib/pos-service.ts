/**
 * خدمة الكاشير POS — الورديات، الدرج النقدي، الفواتير المعلّقة،
 * وتقارير مبيعات الوردية. كل العمليات الحسابية على الخادم.
 */
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import {
  customers,
  invoicePayments,
  invoices,
  posHeldSales,
  posShifts,
  salesReturns,
} from '@/db/schema';
import { add, dec, sub, toFixed, gt, lt } from './decimal';
import type { DbExecutor } from './server-db';

export type PosSection = 'detergents' | 'cosmetics' | 'perfumes';

const SECTIONS: PosSection[] = ['detergents', 'cosmetics', 'perfumes'];

export class PosError extends Error {
  status = 400;
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'PosError';
    this.details = details;
  }
}

function normalizeSection(value: unknown): PosSection {
  if (typeof value === 'string' && (SECTIONS as string[]).includes(value)) {
    return value as PosSection;
  }
  throw new PosError('القسم مطلوب (detergents أو cosmetics أو perfumes)');
}

function localizedName(name: unknown): string {
  if (!name) return 'بدون اسم';
  if (typeof name === 'string') return name;
  if (typeof name === 'object') {
    const n = name as { ar?: string; en?: string };
    return n.ar || n.en || 'بدون اسم';
  }
  return 'بدون اسم';
}

/* ============================================================
   العميل النقدي النظامي (D2)
   ============================================================ */

export async function ensureCashCustomer(tx: DbExecutor, section: string) {
  const normalized = normalizeSection(section);
  const code = `CASH-${normalized.toUpperCase()}`;

  const [existing] = await (tx as DbExecutor)
    .select()
    .from(customers)
    .where(and(eq(customers.code, code), eq(customers.section, normalized)))
    .limit(1);
  if (existing) return existing;

  const now = new Date();
  const [created] = await (tx as DbExecutor)
    .insert(customers)
    .values({
      id: uuidv4(),
      section: normalized,
      code,
      name: { ar: 'عميل نقدي', en: 'Cash Customer' },
      phone: null,
      balance: '0',
      creditLimit: '0',
      totalPurchases: '0',
      totalPayments: '0',
      notes: 'عميل نظامي لبيع الكاشير النقدي — لا يُحذف',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return created;
}

/* ============================================================
   الورديات
   ============================================================ */

export async function getOpenShift(tx: DbExecutor, section: string) {
  const normalized = normalizeSection(section);
  const [shift] = await (tx as DbExecutor)
    .select()
    .from(posShifts)
    .where(and(eq(posShifts.section, normalized), eq(posShifts.status, 'open')))
    .orderBy(desc(posShifts.openedAt))
    .limit(1);
  return shift ?? null;
}

export interface OpenShiftParams {
  section: string;
  openingCash?: string | number;
  userId?: string | null;
  organizationId?: string | null;
  notes?: string;
}

export async function openShift(tx: DbExecutor, params: OpenShiftParams) {
  const section = normalizeSection(params.section);
  const openingCash = dec(params.openingCash ?? '0');
  if (lt(openingCash, 0)) throw new PosError('النقدية الافتتاحية لا يمكن أن تكون سالبة');

  const existing = await getOpenShift(tx, section);
  if (existing) {
    throw new PosError('توجد وردية مفتوحة بالفعل لهذا القسم — أغلقها أولاً', {
      shiftId: existing.id,
    });
  }

  const now = new Date();
  const [shift] = await (tx as DbExecutor)
    .insert(posShifts)
    .values({
      id: uuidv4(),
      organizationId: params.organizationId || null,
      userId: params.userId || null,
      section,
      openedAt: now,
      openingCash: toFixed(openingCash, 2),
      expectedCash: toFixed(openingCash, 2),
      status: 'open',
      notes: params.notes || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return shift;
}

export interface ShiftStats {
  shiftId: string;
  invoicesCount: number;
  salesTotal: string;
  paidTotal: string;
  creditTotal: string;
  returnsTotal: string;
  refundTotal: string;
  cashSales: string;
  nonCashSales: string;
  expectedCash: string;
  openingCash: string;
  paymentBreakdown: Record<string, string>;
}

export async function getShiftStats(tx: DbExecutor, shiftId: string): Promise<ShiftStats> {
  const [shift] = await (tx as DbExecutor)
    .select()
    .from(posShifts)
    .where(eq(posShifts.id, shiftId))
    .limit(1);
  if (!shift) throw new PosError('الوردية غير موجودة', { status: 404 });

  const shiftInvoices = await (tx as DbExecutor)
    .select({
      id: invoices.id,
      total: invoices.total,
      paidAmount: invoices.paidAmount,
      remainingAmount: invoices.remainingAmount,
      status: invoices.status,
    })
    .from(invoices)
    .where(eq(invoices.posShiftId, shiftId));

  const invoiceIds = shiftInvoices.map((row) => row.id);
  const liveInvoiceIds = new Set(
    shiftInvoices.filter((row) => row.status !== 'cancelled').map((row) => row.id)
  );

  let salesTotal = 0n;
  let paidTotal = 0n;
  let creditTotal = 0n;
  for (const row of shiftInvoices) {
    if (row.status === 'cancelled') continue;
    salesTotal = add(salesTotal, dec(row.total));
    paidTotal = add(paidTotal, dec(row.paidAmount));
    creditTotal = add(creditTotal, dec(row.remainingAmount));
  }

  const paymentBreakdown: Record<string, string> = {};
  let cashSales = 0n;
  let nonCashSales = 0n;

  if (invoiceIds.length > 0) {
    const paymentRows = await (tx as DbExecutor)
      .select({
        method: invoicePayments.method,
        amount: invoicePayments.amount,
        invoiceId: invoicePayments.invoiceId,
      })
      .from(invoicePayments)
      .where(inArray(invoicePayments.invoiceId, invoiceIds));

    for (const row of paymentRows) {
      if (!liveInvoiceIds.has(row.invoiceId)) continue;
      const amount = dec(row.amount);
      paymentBreakdown[row.method] = toFixed(
        add(paymentBreakdown[row.method] ?? '0', amount),
        2
      );
      if (row.method === 'cash') cashSales = add(cashSales, amount);
      else nonCashSales = add(nonCashSales, amount);
    }
  }

  let returnsTotal = 0n;
  let refundTotal = 0n;
  if (liveInvoiceIds.size > 0) {
    const returnRows = await (tx as DbExecutor)
      .select({
        total: salesReturns.total,
        refundAmount: salesReturns.refundAmount,
      })
      .from(salesReturns)
      .where(
        and(
          inArray(salesReturns.invoiceId, Array.from(liveInvoiceIds)),
          eq(salesReturns.status, 'confirmed')
        )
      );
    for (const row of returnRows) {
      returnsTotal = add(returnsTotal, dec(row.total));
      refundTotal = add(refundTotal, dec(row.refundAmount));
    }
  }

  // النقدية المتوقعة = افتتاحي + مبيعات نقدية − المرتجعات النقدية (المستردّة)
  const expectedCash = sub(add(dec(shift.openingCash), cashSales), refundTotal);

  return {
    shiftId: shift.id,
    invoicesCount: liveInvoiceIds.size,
    salesTotal: toFixed(salesTotal, 2),
    paidTotal: toFixed(paidTotal, 2),
    creditTotal: toFixed(creditTotal, 2),
    returnsTotal: toFixed(returnsTotal, 2),
    refundTotal: toFixed(refundTotal, 2),
    cashSales: toFixed(cashSales, 2),
    nonCashSales: toFixed(nonCashSales, 2),
    expectedCash: toFixed(expectedCash, 2),
    openingCash: toFixed(dec(shift.openingCash), 2),
    paymentBreakdown,
  };
}

export interface CloseShiftParams {
  shiftId: string;
  countedCash: string | number;
  notes?: string;
}

export async function closeShift(tx: DbExecutor, params: CloseShiftParams) {
  const counted = dec(params.countedCash);
  if (lt(counted, 0)) throw new PosError('النقدية المعدودة لا يمكن أن تكون سالبة');

  const [shift] = await (tx as DbExecutor)
    .select()
    .from(posShifts)
    .where(eq(posShifts.id, params.shiftId))
    .for('update')
    .limit(1);
  if (!shift) throw new PosError('الوردية غير موجودة', { status: 404 });
  if (shift.status !== 'open') throw new PosError('الوردية مغلقة بالفعل');

  const stats = await getShiftStats(tx, shift.id);
  const expected = dec(stats.expectedCash);
  const difference = sub(counted, expected);
  const now = new Date();

  const [updated] = await (tx as DbExecutor)
    .update(posShifts)
    .set({
      closedAt: now,
      expectedCash: toFixed(expected, 2),
      countedCash: toFixed(counted, 2),
      difference: toFixed(difference, 2),
      status: 'closed',
      notes: params.notes !== undefined ? params.notes || null : shift.notes,
      updatedAt: now,
    })
    .where(eq(posShifts.id, shift.id))
    .returning();

  return { shift: updated, stats };
}

export async function getShiftReport(tx: DbExecutor, shiftId: string) {
  const [shift] = await (tx as DbExecutor)
    .select()
    .from(posShifts)
    .where(eq(posShifts.id, shiftId))
    .limit(1);
  if (!shift) throw new PosError('الوردية غير موجودة', { status: 404 });
  const stats = await getShiftStats(tx, shiftId);
  return { shift, stats };
}

export async function listShifts(tx: DbExecutor, section: string, limit = 20) {
  const normalized = normalizeSection(section);
  return (tx as DbExecutor)
    .select()
    .from(posShifts)
    .where(eq(posShifts.section, normalized))
    .orderBy(desc(posShifts.openedAt))
    .limit(Math.min(Math.max(limit, 1), 100));
}

/* ============================================================
   الفواتير المعلّقة
   ============================================================ */

export interface HoldSaleParams {
  shiftId?: string | null;
  section: string;
  label?: string;
  payload: unknown;
  organizationId?: string | null;
}

export async function holdSale(tx: DbExecutor, params: HoldSaleParams) {
  const section = normalizeSection(params.section);
  if (!params.payload || typeof params.payload !== 'object') {
    throw new PosError('بيانات الفاتورة المعلّقة غير صالحة');
  }

  const now = new Date();
  const [held] = await (tx as DbExecutor)
    .insert(posHeldSales)
    .values({
      id: uuidv4(),
      organizationId: params.organizationId || null,
      shiftId: params.shiftId || null,
      section,
      label: params.label?.trim() || 'فاتورة معلّقة',
      payload: params.payload,
      createdAt: now,
    })
    .returning();
  return held;
}

export async function listHeldSales(
  tx: DbExecutor,
  filters: { section?: string | null; shiftId?: string | null }
) {
  const conditions = [];
  if (filters.section) conditions.push(eq(posHeldSales.section, normalizeSection(filters.section)));
  if (filters.shiftId) conditions.push(eq(posHeldSales.shiftId, filters.shiftId));

  const base = (tx as DbExecutor).select().from(posHeldSales);
  const filtered = conditions.length > 0 ? base.where(and(...conditions)) : base;
  return filtered.orderBy(desc(posHeldSales.createdAt));
}

export async function getHeldSale(tx: DbExecutor, id: string) {
  const [held] = await (tx as DbExecutor)
    .select()
    .from(posHeldSales)
    .where(eq(posHeldSales.id, id))
    .limit(1);
  if (!held) throw new PosError('الفاتورة المعلّقة غير موجودة', { status: 404 });
  return held;
}

export async function deleteHeldSale(tx: DbExecutor, id: string) {
  const [deleted] = await (tx as DbExecutor)
    .delete(posHeldSales)
    .where(eq(posHeldSales.id, id))
    .returning();
  if (!deleted) throw new PosError('الفاتورة المعلّقة غير موجودة', { status: 404 });
  return deleted;
}

export { localizedName, normalizeSection };
