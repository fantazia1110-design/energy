/**
 * خدمة المشتريات والاستلام — أوامر الشراء، الاستلام (GRN)، تحديث المخزون
 * وسجل الأسعار ومتوسط التكلفة، حساب المورد ومدفوعاته. كل الحركات في معاملة واحدة.
 */
import { eq, and, desc, sql, inArray, or, isNull, type SQL } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import {
  purchaseOrders,
  purchaseOrderLines,
  goodsReceipts,
  goodsReceiptLines,
  supplierAccountMovements,
  supplierPayments,
  suppliers,
  rawMaterials,
  rawMaterialPrices,
  packagingItems,
  products,
  units,
  currencies,
  warehouses,
} from '@/db/schema';
import { add, dec, div, mul, sub, toFixed, gt, gte, isZero, type Dec } from './decimal';
import { maxFromNumbers, seqNumberFor } from './seq-number';
import { lockStockItem, moveStock } from './inventory-service';
import { methodAccountKey, postEntry } from './accounting-service';
import type { DbClient, DbExecutor } from './server-db';
import { DEFAULT_CURRENCY_CODE } from './currencies';
import { convertQuantity, toUnitMap, UnitConversionError } from './units-server';
import { allocateByValue, movingAverageCost, receiptLineCost } from './costing-integrity';
import { hasLotData, validateLotInput } from './lot-fefo';

export type PurchaseItemType = 'raw_material' | 'packaging' | 'product';

export class PurchaseError extends Error {
  status = 400;
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'PurchaseError';
    this.details = details;
    // بعض الاستدعاءات تمرّر { status: 404 } كتفاصيل — نرفع الحالة الصحيحة للاستجابة.
    if (details && typeof details === 'object' && 'status' in details) {
      const status = Number((details as { status?: unknown }).status);
      if (Number.isInteger(status) && status >= 400 && status <= 599) this.status = status;
    }
  }
}

const ITEM_LABELS: Record<PurchaseItemType, string> = {
  raw_material: 'المادة الخام',
  packaging: 'صنف التعبئة',
  product: 'المنتج',
};

function normalizeItemType(value: unknown): PurchaseItemType {
  if (value === 'raw_material' || value === 'packaging' || value === 'product') return value;
  throw new PurchaseError('نوع الصنف غير معروف (raw_material / packaging / product)');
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

async function loadItem(tx: DbExecutor, itemType: PurchaseItemType, itemId: string) {
  if (itemType === 'raw_material') {
    const [row] = await (tx as DbExecutor)
      .select()
      .from(rawMaterials)
      .where(eq(rawMaterials.id, itemId))
      .limit(1);
    return row ?? null;
  }
  if (itemType === 'packaging') {
    const [row] = await (tx as DbExecutor)
      .select()
      .from(packagingItems)
      .where(eq(packagingItems.id, itemId))
      .limit(1);
    return row ?? null;
  }
  const [row] = await (tx as DbExecutor)
    .select()
    .from(products)
    .where(eq(products.id, itemId))
    .limit(1);
  return row ?? null;
}

/** المتوسط المرجّح المتحرك: (كمية قديمة×تكلفة قديمة + كمية واردة×سعر) ÷ الإجمالي */
function movingAverage(oldQty: Dec, oldAvg: Dec, inQty: Dec, inPrice: Dec): Dec {
  return movingAverageCost(oldQty, oldAvg, inQty, inPrice);
}

/* ============================================================
   أوامر الشراء
   ============================================================ */

export interface PurchaseLineInput {
  itemType: PurchaseItemType | string;
  itemId: string;
  unitId?: string | null;
  quantity: string | number;
  unitPrice: string | number;
  discountAmount?: string | number;
  notes?: string | null;
}

export interface CreatePurchaseOrderParams {
  supplierId: string;
  section?: string | null;
  orderDate?: string | null;
  expectedDate?: string | null;
  discountAmount?: string | number;
  taxAmount?: string | number;
  /** شحن/جمارك بعملة الأمر — landed cost يدخل متوسط التكلفة عند الاستلام */
  shippingAmount?: string | number;
  customsAmount?: string | number;
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
  /** رقم الأمر — اتركه فارغًا (أو لا تُرسله) للترقيم التلقائي PO-YYYY-NNNN */
  poNumber?: string | null;
  // Phase 1d: عملة العملية (اختيارية — الافتراضي من جدول isDefault، ولا تخمين EGP مسبق إن غاب الأساس).
  currencyCode?: string | null;
  lines: PurchaseLineInput[];
}

/**
 * Phase 1d: تثبيت عملة العملية + سعر الصرف وقت الإنشاء (لا إعادة تقييم لاحقًا).
 * تحقق من وجود العملة ونشاطها وسعرها — مرفوض عند التثبيت المخالف. لا تحويل صامت.
 */
export async function loadPinnedCurrency(tx: DbExecutor, requested?: string | null) {
  const rows = await (tx as DbExecutor).select().from(currencies);
  const norm = (c?: string | null) => String(c || '').trim().toUpperCase();
  const baseRow = rows.find((r) => r.isDefault) || rows.find((r) => norm(r.code) === DEFAULT_CURRENCY_CODE);
  const base = baseRow ? norm(baseRow.code) : DEFAULT_CURRENCY_CODE;
  const code = norm(requested) || base;
  const row = rows.find((r) => norm(r.code) === code);
  if (!requested && !row) return { currency_code: code, base_currency_code: base, exchange_rate: null as string | null };
  if (!row) throw new PurchaseError(`عملة غير موجودة: ${code}`, { status: 400 });
  if (!row.isActive) throw new PurchaseError(`عملة غير نشطة: ${code}`, { status: 400 });
  const rate = String((row as { rate?: unknown }).rate ?? '1');
  if (!Number.isFinite(Number(rate)) || Number(rate) <= 0) throw new PurchaseError(`سعر صرف غير صالح: ${code}`, { status: 400 });
  return { currency_code: code, base_currency_code: base, exchange_rate: code === base ? '1' : rate };
}

/** Validate tenant-owned references before allowing experimental tenant writes. */
export async function validateTenantPurchaseOrder(tx: DbExecutor, params: CreatePurchaseOrderParams, organizationId: string) {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const allowed = (owner: string | null, section?: string | null) =>
    (!owner || owner === organizationId) && (!section || section === params.section);
  if (!params.section || !params.supplierId || !uuid.test(params.supplierId)) throw new PurchaseError('القسم والمورد مطلوبان');
  const [supplier] = await tx.select().from(suppliers).where(eq(suppliers.id, params.supplierId)).limit(1);
  if (!supplier || !supplier.isActive || !allowed(supplier.organizationId, supplier.section)) throw new PurchaseError('المورد غير موجود', { status: 404 });
  if (!Array.isArray(params.lines) || params.lines.length < 1 || params.lines.length > 500) throw new PurchaseError('عدد البنود غير صالح');
  const validAmount = (value: unknown, required = false) => {
    if (value == null || value === '') return !required;
    const text = String(value).trim();
    return /^\d{1,10}(?:\.\d{1,4})?$/.test(text);
  };
  if (!validAmount(params.discountAmount) || !validAmount(params.taxAmount)) throw new PurchaseError('الخصم أو الضريبة غير صالحين');
  for (const line of params.lines) {
    if (!line || typeof line !== 'object' || !validAmount(line.quantity, true) || !validAmount(line.unitPrice, true) || !validAmount(line.discountAmount)) throw new PurchaseError('قيم البند غير صالحة');
    const type = normalizeItemType(line.itemType);
    if (!line.itemId || !uuid.test(line.itemId)) throw new PurchaseError('معرف الصنف غير صالح');
    const item = await loadItem(tx, type, line.itemId);
    if (!item || !item.isActive || !allowed(item.organizationId, 'section' in item ? item.section : null)) throw new PurchaseError('الصنف غير موجود', { status: 404 });
    if (line.unitId) {
      if (!uuid.test(line.unitId)) throw new PurchaseError('معرف الوحدة غير صالح');
      const [unit] = await tx.select().from(units).where(eq(units.id, line.unitId)).limit(1);
      if (!unit || !allowed(unit.organizationId)) throw new PurchaseError('الوحدة غير موجودة', { status: 404 });
    }
  }
}

export async function createPurchaseOrder(tx: DbExecutor, params: CreatePurchaseOrderParams) {
  if (!params.supplierId) throw new PurchaseError('المورد مطلوب');
  const lines = Array.isArray(params.lines) ? params.lines : [];
  if (lines.length === 0) throw new PurchaseError('يجب إضافة بند واحد على الأقل');

  const [supplier] = await (tx as DbExecutor)
    .select()
    .from(suppliers)
    .where(eq(suppliers.id, params.supplierId))
    .limit(1);
  if (!supplier) throw new PurchaseError('المورد غير موجود', { status: 404 });

  const now = new Date();
  const prepared: Array<{
    itemType: PurchaseItemType;
    itemId: string;
    unitId: string | null;
    quantity: Dec;
    unitPrice: Dec;
    discount: Dec;
    lineTotal: Dec;
    notes: string | null;
  }> = [];

  for (const [index, line] of lines.entries()) {
    const itemType = normalizeItemType(line.itemType);
    if (!line.itemId) throw new PurchaseError(`البند رقم ${index + 1}: الصنف مطلوب`);
    const item = await loadItem(tx, itemType, line.itemId);
    if (!item) throw new PurchaseError(`البند رقم ${index + 1}: ${ITEM_LABELS[itemType]} غير موجود`);

    const quantity = dec(line.quantity);
    if (!gt(quantity, 0)) throw new PurchaseError(`البند رقم ${index + 1}: الكمية يجب أن تكون أكبر من صفر`);
    const unitPrice = dec(line.unitPrice);
    if (gt(unitPrice, 0) === false && unitPrice < 0n) {
      throw new PurchaseError(`البند رقم ${index + 1}: السعر لا يمكن أن يكون سالباً`);
    }
    const discount = dec(line.discountAmount ?? '0');
    const lineTotal = sub(mul(quantity, unitPrice), discount);
    if (lineTotal < 0n) throw new PurchaseError(`البند رقم ${index + 1}: إجمالي البند سالب`);

    prepared.push({
      itemType,
      itemId: line.itemId,
      unitId: line.unitId || null,
      quantity,
      unitPrice,
      discount,
      lineTotal,
      notes: line.notes?.trim() || null,
    });
  }

  const subtotal = prepared.reduce<bigint>((s, l) => s + l.lineTotal, 0n);
  const orderDiscount = dec(params.discountAmount ?? '0');
  const tax = dec(params.taxAmount ?? '0');
  const shipping = dec(params.shippingAmount ?? '0');
  const customs = dec(params.customsAmount ?? '0');
  if (orderDiscount < 0n || tax < 0n || shipping < 0n || customs < 0n) throw new PurchaseError('الخصم والضريبة والشحن والجمارك لا يمكن أن تكون سالبة');
  // الخصم على الأمر لا يتجاوز المجموع الفرعي — بدون هذا الحارس اختلف الإجمالي المحفوظ عن المعاينة المعروضة.
  if (gt(orderDiscount, subtotal)) throw new PurchaseError('خصم على الأمر أكبر من المجموع الفرعي');
  const total = add(add(sub(subtotal, orderDiscount), tax), shipping, customs);
  if (total < 0n) throw new PurchaseError('إجمالي أمر الشراء لا يمكن أن يكون سالباً');

  /* رقم الأمر: المكتوب يدويًا (بعد فحص التكرار) أو تلقائي PO-YYYY-NNNN من الأكبر الحالي */
  const requestedPo = String(params.poNumber ?? '').trim();
  let poNumber: string;
  if (requestedPo) {
    if (requestedPo.length > 50) {
      throw new PurchaseError('رقم الأمر طويل جدًا — الحد الأقصى 50 حرفًا');
    }
    const [existing] = await (tx as DbExecutor)
      .select({ id: purchaseOrders.id })
      .from(purchaseOrders)
      .where(eq(purchaseOrders.poNumber, requestedPo))
      .limit(1);
    if (existing) {
      throw new PurchaseError(`رقم الأمر «${requestedPo}» مستخدم بالفعل — اختر رقمًا آخر أو اتركه فارغًا للترقيم التلقائي`);
    }
    poNumber = requestedPo;
  } else {
    await (tx as DbExecutor).execute(sql`select pg_advisory_xact_lock(hashtext('doc-number:po'))`);
    const countResult = await (tx as DbExecutor)
      .select({ poNumber: purchaseOrders.poNumber })
      .from(purchaseOrders)
      .where(sql`${purchaseOrders.poNumber} LIKE ${`PO-${now.getFullYear()}-%`}`);
    poNumber = seqNumberFor('PO', now, maxFromNumbers(countResult.map((r) => r.poNumber), 'PO', now.getFullYear()));
  }

  const poId = uuidv4();
  // Phase 1d: تثبيت عملة أمر الشراء وقت إنشائه.
  const poPin = await loadPinnedCurrency(tx, params.currencyCode);
  const [po] = await (tx as DbExecutor)
    .insert(purchaseOrders)
    .values({
      id: poId,
      organizationId: params.organizationId || null,
      section: params.section || null,
      poNumber,
      supplierId: params.supplierId,
      orderDate: params.orderDate ? new Date(params.orderDate) : now,
      expectedDate: params.expectedDate ? new Date(params.expectedDate) : null,
      status: 'draft',
      subtotal: toFixed(subtotal, 2),
      discountAmount: toFixed(orderDiscount, 2),
      taxAmount: toFixed(tax, 2),
      shippingAmount: toFixed(shipping, 2),
      customsAmount: toFixed(customs, 2),
      total: toFixed(total, 2),
      paidAmount: '0',
      currencyCode: poPin.currency_code,
      baseCurrencyCode: poPin.base_currency_code,
      exchangeRate: poPin.exchange_rate,
      notes: params.notes || null,
      createdBy: params.createdBy || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await (tx as DbExecutor).insert(purchaseOrderLines).values(
    prepared.map((l) => ({
      id: uuidv4(),
      poId,
      itemType: l.itemType,
      itemId: l.itemId,
      unitId: l.unitId,
      quantity: toFixed(l.quantity, 4),
      unitPrice: toFixed(l.unitPrice, 4),
      discountAmount: toFixed(l.discount, 2),
      lineTotal: toFixed(l.lineTotal, 2),
      receivedQuantity: '0',
      notes: l.notes,
      createdAt: now,
    }))
  );

  return po;
}

/** Tenant-mode state transition: lock first and never move a received order backwards. */
export async function transitionTenantPurchaseOrder(tx: DbExecutor, poId: string, organizationId: string, action: 'approve' | 'cancel') {
  const [po] = await tx.select().from(purchaseOrders)
    .where(and(eq(purchaseOrders.id, poId), or(eq(purchaseOrders.organizationId, organizationId), isNull(purchaseOrders.organizationId))))
    .for('update').limit(1);
  if (!po) throw new PurchaseError('أمر الشراء غير موجود', { status: 404 });
  const target = action === 'approve' ? 'approved' : 'cancelled';
  if (po.status === target) return po;
  if (action === 'approve' ? po.status !== 'draft' : !['draft', 'approved'].includes(po.status)) {
    throw new PurchaseError('لا يمكن تنفيذ العملية في حالة أمر الشراء الحالية', { status: 409 });
  }
  const [updated] = await tx.update(purchaseOrders).set({ status: target, updatedAt: new Date() })
    .where(eq(purchaseOrders.id, po.id)).returning();
  return updated;
}

export async function approvePurchaseOrder(tx: DbExecutor, poId: string) {
  const [po] = await (tx as DbExecutor)
    .select()
    .from(purchaseOrders)
    .where(eq(purchaseOrders.id, poId))
    .for('update')
    .limit(1);
  if (!po) throw new PurchaseError('أمر الشراء غير موجود', { status: 404 });
  if (po.status === 'cancelled') throw new PurchaseError('أمر الشراء ملغى');
  if (po.status === 'received') throw new PurchaseError('أمر الشراء مستلم بالكامل');
  const [updated] = await (tx as DbExecutor)
    .update(purchaseOrders)
    .set({ status: 'approved', updatedAt: new Date() })
    .where(eq(purchaseOrders.id, poId))
    .returning();
  return updated;
}

export async function cancelPurchaseOrder(tx: DbExecutor, poId: string) {
  const [po] = await (tx as DbExecutor)
    .select()
    .from(purchaseOrders)
    .where(eq(purchaseOrders.id, poId))
    .for('update')
    .limit(1);
  if (!po) throw new PurchaseError('أمر الشراء غير موجود', { status: 404 });
  if (po.status === 'received' || po.status === 'partial') {
    throw new PurchaseError('لا يمكن إلغاء أمر شراء تم استلامه جزئياً أو كلياً');
  }
  if (po.status === 'cancelled') return po;
  const [updated] = await (tx as DbExecutor)
    .update(purchaseOrders)
    .set({ status: 'cancelled', updatedAt: new Date() })
    .where(eq(purchaseOrders.id, poId))
    .returning();
  return updated;
}

/* ============================================================
   الاستلام (GRN)
   ============================================================ */

export interface ReceiptLineInput {
  poLineId?: string | null;
  itemType: PurchaseItemType | string;
  itemId: string;
  unitId?: string | null;
  quantity: string | number;
  unitPrice: string | number;
  /** خصم البند بعملة الاستلام (يُخصم من التكلفة والمستحق) */
  discountAmount?: string | number;
  batchNumber?: string | null;
  expiryDate?: string | null;
  /** تاريخ تصنيع اللوت — مع shelf_life_days يشتق الصلاحية عند غيابها */
  manufactureDate?: string | null;
  notes?: string | null;
}

export interface ReceiveGoodsParams {
  supplierId?: string | null;
  poId?: string | null;
  section?: string | null;
  receiptDate?: string | null;
  isCredit?: boolean;
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
  // Phase 1d: عملة الاستلام (اختيارية — الافتراضي من isDefault).
  currencyCode?: string | null;
  /** خصم/ضريبة/شحن/جمارك بعملة الاستلام؛ غيابها مع أمر شراء = تناسب من الأمر */
  discountAmount?: string | number;
  taxAmount?: string | number;
  shippingAmount?: string | number;
  customsAmount?: string | number;
  /** المستودع الذي تُستلم فيه الأصناف (اختياري — الافتراضي: المستودع الافتراضي) */
  warehouseId?: string | null;
  lines: ReceiptLineInput[];
}

/** Restricted tenant pilot: one PO raw-material line in the stock unit and an explicit warehouse. */
export async function validateTenantReceipt(tx: DbExecutor, params: ReceiveGoodsParams, organizationId: string) {
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const validId = (v: unknown): v is string => typeof v === 'string' && uuid.test(v);
  const owned = (v: string | null) => !v || v === organizationId;
  const inSection = (v: string | null) => !v || v === params.section;
  if (!params.section || !validId(params.poId) || !validId(params.warehouseId)) throw new PurchaseError('أمر شراء ومستودع وقسم مطلوبة');
  if (!Array.isArray(params.lines) || params.lines.length !== 1) throw new PurchaseError('الاستلام التجريبي يقبل بندًا واحدًا فقط');
  const line = params.lines[0];
  if (!line || line.itemType !== 'raw_material' || !validId(line.itemId) || !validId(line.poLineId) || !validId(line.unitId)) throw new PurchaseError('يلزم بند خامة مرتبط بأمر شراء ووحدة تخزينه');
  if (!/^\d{1,10}(?:\.\d{1,4})?$/.test(String(line.quantity)) || !/^\d{1,10}(?:\.\d{1,4})?$/.test(String(line.unitPrice))) throw new PurchaseError('قيم الاستلام غير صالحة');
  if (params.receiptDate && Number.isNaN(Date.parse(params.receiptDate))) throw new PurchaseError('تاريخ الاستلام غير صالح');
  if (line.expiryDate && Number.isNaN(Date.parse(line.expiryDate))) throw new PurchaseError('تاريخ الصلاحية غير صالح');
  if (line.manufactureDate && Number.isNaN(Date.parse(line.manufactureDate))) throw new PurchaseError('تاريخ التصنيع غير صالح');
  const [po] = await tx.select().from(purchaseOrders).where(eq(purchaseOrders.id, params.poId)).for('update').limit(1);
  if (!po || !owned(po.organizationId) || !inSection(po.section)) throw new PurchaseError('أمر الشراء غير موجود', { status: 404 });
  if (!['approved', 'partial'].includes(po.status)) throw new PurchaseError('أمر الشراء غير جاهز للاستلام', { status: 409 });
  if (params.supplierId && params.supplierId !== po.supplierId) throw new PurchaseError('المورد لا يطابق أمر الشراء');
  const [supplier] = await tx.select().from(suppliers).where(eq(suppliers.id, po.supplierId)).for('update').limit(1);
  if (!supplier || !supplier.isActive || !owned(supplier.organizationId) || !inSection(supplier.section)) throw new PurchaseError('المورد غير موجود', { status: 404 });
  const [warehouse] = await tx.select().from(warehouses).where(eq(warehouses.id, params.warehouseId)).limit(1);
  if (!warehouse || !warehouse.isActive || !owned(warehouse.organizationId) || !inSection(warehouse.section)) throw new PurchaseError('المستودع غير موجود', { status: 404 });
  const [poLine] = await tx.select().from(purchaseOrderLines).where(eq(purchaseOrderLines.id, line.poLineId)).limit(1);
  if (!poLine || poLine.poId !== po.id || poLine.itemType !== line.itemType || poLine.itemId !== line.itemId || poLine.unitId !== line.unitId) throw new PurchaseError('البند لا يطابق أمر الشراء');
  // Lock before reading weighted average: concurrent receipts must see committed prior cost.
  await lockStockItem(tx, 'raw_material', line.itemId);
  const [material] = await tx.select().from(rawMaterials).where(eq(rawMaterials.id, line.itemId)).limit(1);
  if (!material || !material.isActive || !owned(material.organizationId) || !inSection(material.section) || material.unitId !== line.unitId) throw new PurchaseError('الخامة أو وحدة التخزين غير صالحة');
  const [unit] = await tx.select().from(units).where(eq(units.id, line.unitId)).limit(1);
  if (!unit || !owned(unit.organizationId)) throw new PurchaseError('الوحدة غير موجودة', { status: 404 });
  // Global sequence generation is otherwise a read-max race between distinct POs.
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('doc-number:grn'))`);
}

export async function receiveGoods(tx: DbExecutor, params: ReceiveGoodsParams, options: { strictWarehouse?: boolean } = {}) {
  const rawLines = Array.isArray(params.lines) ? params.lines : [];
  // تجميع الأسطر المكررة لنفس بند أمر الشراء (نفس الصنف والسعر والوحدة)
  // قبل فحص سقف المتبقي، وإلا تجاوز مجموعها السقف رغم سلامة كل سطر وحده.
  const aggregated = new Map<string, (typeof rawLines)[number]>();
  const lines: typeof rawLines = [];
  for (const line of rawLines) {
    if (!line.poLineId) { lines.push(line); continue; }
    const key = [line.poLineId, line.itemType, line.itemId, line.unitId ?? '', String(line.unitPrice), line.batchNumber?.trim() ?? '', line.expiryDate ?? '', line.manufactureDate ?? ''].join('|');
    const prev = aggregated.get(key);
    if (prev) prev.quantity = toFixed(add(dec(prev.quantity), dec(line.quantity)), 6);
    else { const copy = { ...line }; aggregated.set(key, copy); lines.push(copy); }
  }
  if (lines.length === 0) throw new PurchaseError('يجب إضافة بند استلام واحد على الأقل');

  let po: typeof purchaseOrders.$inferSelect | undefined;
  if (params.poId) {
    [po] = await (tx as DbExecutor)
      .select()
      .from(purchaseOrders)
      .where(eq(purchaseOrders.id, params.poId))
      .for('update')
      .limit(1);
    if (!po) throw new PurchaseError('أمر الشراء غير موجود', { status: 404 });
    if (po.status === 'cancelled') throw new PurchaseError('أمر الشراء ملغى');
    if (po.status === 'received') throw new PurchaseError('أمر الشراء مستلم بالكامل');
    // G4: الاستلام المرتبط بأمر شراء يشترط الاعتماد. الاستلام المباشر (بدون poId) مسموح كحالة موثقة.
    if (po.status === 'draft') throw new PurchaseError('يجب اعتماد أمر الشراء قبل الاستلام');
  }

  const supplierId = params.supplierId || po?.supplierId;
  if (!supplierId) throw new PurchaseError('المورد مطلوب');

  const [supplier] = await (tx as DbExecutor)
    .select()
    .from(suppliers)
    .where(eq(suppliers.id, supplierId))
    .for('update')
    .limit(1);
  if (!supplier) throw new PurchaseError('المورد غير موجود', { status: 404 });

  const warehouseId = params.warehouseId?.trim() || null;
  if (warehouseId) {
    const [wh] = await (tx as DbExecutor)
      .select({ id: warehouses.id, isActive: warehouses.isActive })
      .from(warehouses)
      .where(eq(warehouses.id, warehouseId))
      .limit(1);
    if (!wh) throw new PurchaseError('المستودع المحدد غير موجود', { status: 404 });
    if (!wh.isActive) throw new PurchaseError('المستودع المحدد غير مفعّل');
  }

  const now = new Date();
  const receiptId = uuidv4();

  // Currency pinned once; a PO-linked receipt inherits the PO's pinned rate
  // (not today's rate) unless a currency was explicitly requested.
  const receiptPin = await loadPinnedCurrency(tx, params.currencyCode ?? po?.currencyCode);
  const pinnedRate = !params.currencyCode && po?.exchangeRate ? po.exchangeRate : receiptPin.exchange_rate;
  const exchangeRate = dec(pinnedRate ?? '1');
  if (receiptPin.currency_code !== receiptPin.base_currency_code && !gt(exchangeRate, 0)) {
    throw new PurchaseError(`سعر صرف غير صالح لعملة الاستلام: ${receiptPin.currency_code}`);
  }
  const unitRows = await (tx as DbExecutor).select().from(units);
  const unitMap = toUnitMap(unitRows.map((u) => ({
    id: u.id, symbol: u.symbol, type: u.type, conversionFactor: u.conversionFactor, isBase: u.isBase,
  })));
  const basePieceUnitId = unitRows.find((u) => u.type === 'piece' && u.isBase)?.id
    ?? unitRows.find((u) => u.type === 'piece')?.id ?? null;

  const prepared: Array<{
    poLineId: string | null;
    itemType: PurchaseItemType;
    itemId: string;
    unitId: string | null;
    stockUnitId: string | null;
    quantity: Dec;
    stockQty: Dec;
    unitPrice: Dec;
    lineDiscount: Dec;
    netGoods: Dec;
    lineTotal: Dec;
    payable: Dec;
    unitCostBase: Dec;
    batchNumber: string | null;
    expiryDate: Date | null;
    manufactureDate: Date | null;
    lineId: string;
    notes: string | null;
  }> = [];

  for (const [index, line] of lines.entries()) {
    const itemType = normalizeItemType(line.itemType);
    if (!line.itemId) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: الصنف مطلوب`);
    let poLineDiscount = dec(0);
    if (line.poLineId) {
      if (!po) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: ربط بند بأمر شراء يتطلب poId`);
      const [poLine] = await (tx as DbExecutor)
        .select()
        .from(purchaseOrderLines)
        .where(eq(purchaseOrderLines.id, line.poLineId))
        .limit(1);
      if (!poLine) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: بند أمر الشراء غير موجود`);
      if (poLine.poId !== po.id) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: بند أمر الشراء يتبع أمرًا آخر`);
      if (String(poLine.itemId) !== String(line.itemId)) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: الصنف لا يطابق بند أمر الشراء`);
      if (String(poLine.itemType) !== String(itemType)) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: نوع الصنف لا يطابق بند أمر الشراء`);
      const alreadyReceived = dec(poLine.receivedQuantity);
      const remainingQty = sub(dec(poLine.quantity), alreadyReceived);
      const requestedQty = dec(line.quantity);
      if (gt(requestedQty, remainingQty)) {
        throw new PurchaseError(
          `بند الاستلام رقم ${index + 1}: الكمية (${toFixed(requestedQty, 2)}) تتجاوز المتبقي في أمر الشراء (${toFixed(remainingQty, 2)})`
        );
      }
      // PO line discount prorated to the received fraction of that line.
      if (gt(dec(poLine.quantity), 0)) {
        poLineDiscount = div(mul(dec(poLine.discountAmount), requestedQty), dec(poLine.quantity));
      }
    }
    const item = await loadItem(tx, itemType, line.itemId);
    if (!item) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: ${ITEM_LABELS[itemType]} غير موجود`);

    const quantity = dec(line.quantity);
    if (!gt(quantity, 0)) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: الكمية يجب أن تكون أكبر من صفر`);
    const unitPrice = dec(line.unitPrice);
    if (unitPrice < 0n) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: السعر لا يمكن أن يكون سالباً`);
    const lineDiscount = line.discountAmount !== undefined ? dec(line.discountAmount) : poLineDiscount;
    if (lineDiscount < 0n || gt(lineDiscount, mul(quantity, unitPrice))) {
      throw new PurchaseError(`بند الاستلام رقم ${index + 1}: خصم البند غير صالح`);
    }

    // Purchase-unit -> stock-unit conversion (1 tonne into a kg-stocked
    // material adds 1000 kg at tonne-price/1000, not 1 kg at tonne price).
    const stockUnitId = (item as { unitId?: string | null }).unitId ?? basePieceUnitId;
    let stockQty = quantity;
    if (line.unitId && stockUnitId && line.unitId !== stockUnitId) {
      try {
        stockQty = convertQuantity(quantity, line.unitId, stockUnitId, unitMap,
          (item as { density?: string | null }).density, { requireDensity: true });
      } catch (error) {
        if (error instanceof UnitConversionError) {
          throw new PurchaseError(`بند الاستلام رقم ${index + 1}: ${error.message}`);
        }
        throw error;
      }
    } else if (line.unitId && !unitMap.has(line.unitId)) {
      throw new PurchaseError(`بند الاستلام رقم ${index + 1}: وحدة قياس غير معروفة — لا يمكن الاستلام.`);
    }
    if (!gt(stockQty, 0)) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: الكمية بعد تحويل الوحدة غير صالحة`);
    const lotInvalid = validateLotInput({
      lotNumber: line.batchNumber, expiryDate: line.expiryDate, manufactureDate: line.manufactureDate,
    });
    if (lotInvalid) throw new PurchaseError(`بند الاستلام رقم ${index + 1}: ${lotInvalid}`);

    prepared.push({
      poLineId: line.poLineId || null,
      itemType,
      itemId: line.itemId,
      unitId: line.unitId || null,
      stockUnitId,
      quantity,
      stockQty,
      unitPrice,
      lineDiscount,
      netGoods: sub(mul(quantity, unitPrice), lineDiscount),
      lineTotal: dec(0),
      payable: dec(0),
      unitCostBase: dec(0),
      batchNumber: line.batchNumber?.trim() || null,
      expiryDate: line.expiryDate ? new Date(line.expiryDate) : null,
      manufactureDate: line.manufactureDate ? new Date(line.manufactureDate) : null,
      lineId: uuidv4(),
      notes: line.notes?.trim() || null,
    });
  }

  // Order-level discount/tax/shipping/customs: explicit receipt values win;
  // otherwise prorate the PO amounts by this receipt's share of PO subtotal.
  const netGoodsTotal = prepared.reduce<bigint>((s, l) => s + l.netGoods, 0n);
  const poShare = po && gt(dec(po.subtotal), 0)
    ? (gt(div(netGoodsTotal, dec(po.subtotal)), dec(1)) ? dec(1) : div(netGoodsTotal, dec(po.subtotal)))
    : dec(0);
  const orderAmount = (explicit: string | number | undefined, poValue: string | null | undefined): Dec => {
    const value = explicit !== undefined ? dec(explicit) : mul(dec(poValue ?? '0'), poShare);
    if (value < 0n) throw new PurchaseError('الخصم والضريبة والشحن والجمارك لا يمكن أن تكون سالبة');
    return value;
  };
  const orderDiscount = orderAmount(params.discountAmount, po?.discountAmount);
  const taxTotal = orderAmount(params.taxAmount, po?.taxAmount);
  const shippingTotal = orderAmount(params.shippingAmount, po?.shippingAmount);
  const customsTotal = orderAmount(params.customsAmount, po?.customsAmount);
  if (gt(orderDiscount, netGoodsTotal)) throw new PurchaseError('خصم الاستلام أكبر من قيمة البضاعة');

  const discountShares = allocateByValue(prepared.map((l) => l.netGoods), orderDiscount);
  const landedShares = allocateByValue(prepared.map((l) => l.netGoods), add(shippingTotal, customsTotal));
  const taxShares = allocateByValue(prepared.map((l) => l.netGoods), taxTotal);
  prepared.forEach((l, i) => {
    const cost = receiptLineCost({
      purchaseQty: l.quantity,
      unitPrice: l.unitPrice,
      stockQty: l.stockQty,
      exchangeRate,
      lineDiscount: l.lineDiscount,
      orderDiscountShare: discountShares[i],
      landedShare: landedShares[i],
      taxShare: taxShares[i],
    });
    l.lineTotal = cost.inventoryValueBase;
    l.payable = cost.payableBase;
    l.unitCostBase = cost.unitCostBase;
  });

  const payableTotal = prepared.reduce<bigint>((s, l) => s + l.payable, 0n);
  const landedBaseTotal = mul(add(shippingTotal, customsTotal), exchangeRate);
  const taxBaseTotal = mul(taxTotal, exchangeRate);
  const discountBaseTotal = mul(add(orderDiscount, prepared.reduce<bigint>((s, l) => s + l.lineDiscount, 0n)), exchangeRate);
  // Receipt total (base currency) = goods payable + shipping/customs paid out.
  const total = add(payableTotal, landedBaseTotal);

  const grnRows = await (tx as DbExecutor)
    .select({ grnNumber: goodsReceipts.grnNumber })
    .from(goodsReceipts)
    .where(sql`${goodsReceipts.grnNumber} LIKE ${`GRN-${now.getFullYear()}-%`}`);
  const grnNumber = `GRN-${now.getFullYear()}-${String(maxFromNumbers(grnRows.map((r) => r.grnNumber), 'GRN', now.getFullYear()) + 1).padStart(4, '0')}`;

  const [receipt] = await (tx as DbExecutor)
    .insert(goodsReceipts)
    .values({
      id: receiptId,
      organizationId: params.organizationId || po?.organizationId || null,
      section: params.section || po?.section || null,
      grnNumber,
      poId: po?.id || null,
      supplierId,
      receiptDate: params.receiptDate ? new Date(params.receiptDate) : now,
      status: 'posted',
      isCredit: Boolean(params.isCredit),
      total: toFixed(total, 2),
      discountAmount: toFixed(discountBaseTotal, 2),
      taxAmount: toFixed(taxBaseTotal, 2),
      shippingAmount: toFixed(mul(shippingTotal, exchangeRate), 2),
      customsAmount: toFixed(mul(customsTotal, exchangeRate), 2),
      currencyCode: receiptPin.currency_code,
      baseCurrencyCode: receiptPin.base_currency_code,
      exchangeRate: pinnedRate,
      warehouseId,
      notes: params.notes || null,
      createdBy: params.createdBy || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await (tx as DbExecutor).insert(goodsReceiptLines).values(
    prepared.map((l) => ({
      id: l.lineId,
      receiptId,
      poLineId: l.poLineId,
      itemType: l.itemType,
      itemId: l.itemId,
      unitId: l.unitId,
      quantity: toFixed(l.quantity, 4),
      unitPrice: toFixed(l.unitPrice, 4),
      lineTotal: toFixed(l.lineTotal, 2),
      batchNumber: l.batchNumber,
      expiryDate: l.expiryDate ? l.expiryDate.toISOString().slice(0, 10) : null,
      notes: l.notes,
      createdAt: now,
    }))
  );

  for (const line of prepared) {
    // الرصيد الحالي ومتوسط التكلفة قبل الاستلام
    const item = await loadItem(tx, line.itemType, line.itemId);
    const oldQty = item ? dec(item.currentQuantity) : 0n;
    const oldAvg = item ? dec((item as { avgCost?: string }).avgCost ?? '0') : 0n;

    // زيادة المخزون (يسجّل حركة مخزون) — رقم التشغيلة/الصلاحية/التصنيع
    // تنشئ لوتاً في stock_lots (023) يُصرف لاحقاً FEFO في التصنيع والبيع.
    const moved = await moveStock(tx, {
      itemType: line.itemType,
      itemId: line.itemId,
      delta: line.stockQty,
      movementType: 'purchase',
      referenceType: 'goods_receipt',
      referenceId: receiptId,
      unitId: line.stockUnitId,
      warehouseId,
      strictWarehouse: options.strictWarehouse,
      organizationId: params.organizationId || po?.organizationId || null,
      createdBy: params.createdBy || null,
      notes: `استلام مشتريات ${grnNumber}`,
      lot: hasLotData({ lotNumber: line.batchNumber, expiryDate: line.expiryDate, manufactureDate: line.manufactureDate })
        ? {
            lotNumber: line.batchNumber,
            expiryDate: line.expiryDate,
            manufactureDate: line.manufactureDate,
            supplierId,
            unitCost: line.unitCostBase,
            sourceType: 'goods_receipt',
            sourceId: receiptId,
            section: params.section || po?.section || null,
          }
        : null,
    });
    if (moved.lotId) {
      await (tx as DbExecutor)
        .update(goodsReceiptLines)
        .set({ lotId: moved.lotId })
        .where(eq(goodsReceiptLines.id, line.lineId));
    }

    // Avg cost in base currency per stock unit, landed and after discount.
    const newAvg = movingAverage(oldQty, oldAvg, line.stockQty, line.unitCostBase);

    if (line.itemType === 'raw_material') {
      await (tx as DbExecutor)
        .update(rawMaterials)
        .set({
          currentPrice: toFixed(line.unitCostBase, 4),
          avgCost: toFixed(newAvg, 6),
          updatedAt: now,
        })
        .where(eq(rawMaterials.id, line.itemId));
      await (tx as DbExecutor).insert(rawMaterialPrices).values({
        id: uuidv4(),
        rawMaterialId: line.itemId,
        price: toFixed(line.unitCostBase, 4),
        effectiveDate: now,
        supplierId,
        notes: `استلام مشتريات ${grnNumber}`,
        createdAt: now,
      });
    } else if (line.itemType === 'packaging') {
      await (tx as DbExecutor)
        .update(packagingItems)
        .set({
          currentPrice: toFixed(line.unitCostBase, 4),
          avgCost: toFixed(newAvg, 6),
          updatedAt: now,
        })
        .where(eq(packagingItems.id, line.itemId));
    } else {
      await (tx as DbExecutor)
        .update(products)
        .set({
          purchasePrice: toFixed(line.unitCostBase, 4),
          avgCost: toFixed(newAvg, 6),
          updatedAt: now,
        })
        .where(eq(products.id, line.itemId));
    }

    // تحديث الكمية المستلمة في بند أمر الشراء
    if (line.poLineId) {
      await (tx as DbExecutor)
        .update(purchaseOrderLines)
        .set({
          receivedQuantity: sql`${purchaseOrderLines.receivedQuantity} + ${toFixed(line.quantity, 4)}`,
        })
        .where(eq(purchaseOrderLines.id, line.poLineId));
    }
  }

  // تحديث حالة أمر الشراء (كامل/جزئي)
  if (po) {
    const poLines = await (tx as DbExecutor)
      .select()
      .from(purchaseOrderLines)
      .where(eq(purchaseOrderLines.poId, po.id));
    const fullyReceived = poLines.every((l) => gte(dec(l.receivedQuantity), dec(l.quantity)));
    const anyReceived = poLines.some((l) => gt(dec(l.receivedQuantity), 0));
    const status = fullyReceived ? 'received' : anyReceived ? 'partial' : po.status;
    await (tx as DbExecutor)
      .update(purchaseOrders)
      .set({ status, updatedAt: now })
      .where(eq(purchaseOrders.id, po.id));
  }

  // الآجل: نزيد رصيد المورد بمقدار الاستلام ونُسجّل حركة الحساب
  if (params.isCredit) {
    const balanceBefore = dec(supplier.balance);
    const balanceAfter = add(balanceBefore, payableTotal);
    await (tx as DbExecutor)
      .update(suppliers)
      .set({ balance: toFixed(balanceAfter, 2), updatedAt: now })
      .where(eq(suppliers.id, supplierId));
    await (tx as DbExecutor).insert(supplierAccountMovements).values({
      id: uuidv4(),
      supplierId,
      movementType: 'credit',
      amount: toFixed(payableTotal, 2),
      balanceBefore: toFixed(balanceBefore, 2),
      balanceAfter: toFixed(balanceAfter, 2),
      referenceType: 'receipt',
      referenceId: receiptId,
      description: `استلام مشتريات ${grnNumber} (آجل)`,
      createdAt: now,
    });
  }

  // قيد الاستلام: المخزون مدين حسب نوع البند، والمقابل مورد دائن (آجل) أو صندوق دائن (نقدي)
  {
    const byType = new Map<string, Dec>();
    for (const l of prepared) {
      const key = l.itemType === 'raw_material' ? 'inv_raw' : l.itemType === 'packaging' ? 'inv_packaging' : 'inv_product';
      byType.set(key, add(byType.get(key) ?? dec(0), l.lineTotal));
    }
    await postEntry(tx, {
      sourceType: 'goods_receipt',
      sourceId: receiptId,
      description: `استلام مشتريات ${grnNumber}`,
      date: now,
      section: params.section ?? null,
      organizationId: params.organizationId || null,
      createdBy: params.createdBy || null,
      lines: [
        ...[...byType].map(([account, v]) => ({ account, debit: v })),
        // Input tax nets against tax payable; it is not inventory cost.
        { account: 'tax_payable', debit: taxBaseTotal },
        params.isCredit
          ? { account: 'ap_suppliers', credit: payableTotal, partyType: 'supplier' as const, partyId: supplierId }
          : { account: 'cash', credit: payableTotal },
        // Shipping/customs are paid out (landed), not owed to the supplier.
        { account: 'cash', credit: landedBaseTotal },
      ],
    });
  }

  return { receipt, total };
}

/* ============================================================
   مدفوعات الموردين
   ============================================================ */

export interface SupplierPaymentParams {
  supplierId: string;
  amount: string | number;
  paymentMethod?: string;
  paymentDate?: string | null;
  referenceNumber?: string | null;
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
}

export async function createSupplierPayment(tx: DbExecutor, params: SupplierPaymentParams) {
  if (!params.supplierId) throw new PurchaseError('المورد مطلوب');
  const amount = dec(params.amount);
  if (!gt(amount, 0)) throw new PurchaseError('مبلغ الدفعة يجب أن يكون أكبر من صفر');

  const [supplier] = await (tx as DbExecutor)
    .select()
    .from(suppliers)
    .where(eq(suppliers.id, params.supplierId))
    .for('update')
    .limit(1);
  if (!supplier) throw new PurchaseError('المورد غير موجود', { status: 404 });

  const now = new Date();
  const balanceBefore = dec(supplier.balance);
  // سقف مدفوعات المورد (G9): لا دفع يتجاوز الدين المستحق — يمنع رصيدًا سالبًا صامتًا.
  if (gt(amount, balanceBefore)) {
    throw new PurchaseError('مبلغ الدفعة يتجاوز رصيد المورد المستحق', {
      balance: toFixed(balanceBefore, 2),
      amount: toFixed(amount, 2),
    });
  }
  const balanceAfter = sub(balanceBefore, amount);
  const paymentId = uuidv4();

  await (tx as DbExecutor).insert(supplierPayments).values({
    id: paymentId,
    organizationId: params.organizationId || null,
    supplierId: params.supplierId,
    amount: toFixed(amount, 2),
    paymentMethod: params.paymentMethod || 'cash',
    paymentDate: params.paymentDate ? new Date(params.paymentDate) : now,
    referenceNumber: params.referenceNumber || null,
    notes: params.notes || null,
    createdBy: params.createdBy || null,
    createdAt: now,
  });

  await (tx as DbExecutor)
    .update(suppliers)
    .set({ balance: toFixed(balanceAfter, 2), updatedAt: now })
    .where(eq(suppliers.id, params.supplierId));

  await postEntry(tx, {
    sourceType: 'supplier_payment',
    sourceId: paymentId,
    description: 'سداد للمورد',
    date: now,
    organizationId: params.organizationId || null,
    createdBy: params.createdBy || null,
    lines: [
      { account: 'ap_suppliers', debit: amount, partyType: 'supplier' as const, partyId: params.supplierId },
      { account: methodAccountKey(params.paymentMethod), credit: amount },
    ],
  });

  await (tx as DbExecutor).insert(supplierAccountMovements).values({
    id: uuidv4(),
    supplierId: params.supplierId,
    movementType: 'debit',
    amount: toFixed(amount, 2),
    balanceBefore: toFixed(balanceBefore, 2),
    balanceAfter: toFixed(balanceAfter, 2),
    referenceType: 'payment',
    referenceId: paymentId,
    description: `سداد للمورد${params.referenceNumber ? ` — ${params.referenceNumber}` : ''}`,
    createdAt: now,
  });

  return { id: paymentId, amount: toFixed(amount, 2), balanceAfter: toFixed(balanceAfter, 2) };
}

export interface SuggestedOrderLine {
  itemType: 'raw_material' | 'packaging' | 'product';
  itemId: string;
  name: string;
  quantity: string;
  unitPrice: string;
  supplierId: string | null;
}

/**
 * يحوّل نواقص أمر تصنيع إلى أوامر شراء فعلية — واحدة لكل مورد.
 * كل صنف ناقص يذهب لمورده: المادة الخام لموردها، والعبوة لموردها.
 * النتيجة: أمر شراء «مسودة» لكل مورد ينتظر الاعتماد من صفحة المشتريات.
 */
export async function createPurchaseOrdersFromShortages(
  tx: DbExecutor,
  params: {
    section?: string | null;
    lines: SuggestedOrderLine[];
    notes?: string | null;
    organizationId?: string | null;
    createdBy?: string | null;
    /** يُضاف لكل أمر: مرجع أمر التصنيع */
    referenceNumber?: string | null;
  }
): Promise<
  Array<{
    poId: string;
    poNumber: string;
    supplierId: string;
    supplierName: string;
    lines: number;
    total: string;
  }>
> {
  const bySupplier = new Map<string, SuggestedOrderLine[]>();
  for (const line of params.lines) {
    if (!line.supplierId) continue;
    const list = bySupplier.get(line.supplierId) || [];
    list.push(line);
    bySupplier.set(line.supplierId, list);
  }
  if (bySupplier.size === 0) {
    throw new PurchaseError('لا توجد نواقص قابلة للتحويل — كل بند إما متوفر أو بلا مورد');
  }

  const now = new Date();
  await (tx as DbExecutor).execute(sql`select pg_advisory_xact_lock(hashtext('doc-number:po'))`);
  const existing = await (tx as DbExecutor)
    .select({ poNumber: purchaseOrders.poNumber })
    .from(purchaseOrders);
  let seq = maxFromNumbers(existing.map((r) => r.poNumber), 'PO', now.getFullYear());

  const created: Array<{
    poId: string;
    poNumber: string;
    supplierId: string;
    supplierName: string;
    lines: number;
    total: string;
  }> = [];

  for (const [supplierId, lines] of bySupplier.entries()) {
    const [supplier] = await (tx as DbExecutor)
      .select({ name: suppliers.name })
      .from(suppliers)
      .where(eq(suppliers.id, supplierId))
      .limit(1);
    if (!supplier) continue;

    const poNumber = seqNumberFor('PO', now, seq);
    seq += 1;    const po = await createPurchaseOrder(tx, {
      supplierId,
      section: params.section ?? null,
      orderDate: now.toISOString(),
      discountAmount: '0',
      taxAmount: '0',
      notes: params.notes ?? null,
      poNumber,
      organizationId: params.organizationId ?? null,
      createdBy: params.createdBy ?? null,
      lines: lines.map((l) => ({
        itemType: l.itemType,
        itemId: l.itemId,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        discountAmount: '0',
        notes: l.name,
      })),
    });

    created.push({
      poId: po.id,
      poNumber: po.poNumber,
      supplierId,
      supplierName: localizedName(supplier.name),
      lines: lines.length,
      total: po.total,
    });
  }

  if (created.length === 0) {
    throw new PurchaseError('تعذّر إنشاء أوامر الشراء — تحقق من بيانات الموردين');
  }
  return created;
}

/* ============================================================
   القراءة / التقارير
   ============================================================ */

export async function listPurchaseOrders(
  dbClient: DbClient,
  filters: { supplierId?: string | null; status?: string | null; section?: string | null; limit?: number; organizationId?: string } = {}
) {
  const conditions = [];
  if (filters.organizationId) conditions.push(or(eq(purchaseOrders.organizationId, filters.organizationId), isNull(purchaseOrders.organizationId))!);
  if (filters.supplierId) conditions.push(eq(filters.organizationId ? suppliers.id : purchaseOrders.supplierId, filters.supplierId));
  if (filters.status) conditions.push(eq(purchaseOrders.status, filters.status));
  if (filters.section) conditions.push(eq(purchaseOrders.section, filters.section));

  const rows = await dbClient
    .select({
      id: purchaseOrders.id,
      poNumber: purchaseOrders.poNumber,
      section: purchaseOrders.section,
      supplierId: filters.organizationId ? suppliers.id : purchaseOrders.supplierId,
      supplierName: suppliers.name,
      orderDate: purchaseOrders.orderDate,
      expectedDate: purchaseOrders.expectedDate,
      status: purchaseOrders.status,
      subtotal: purchaseOrders.subtotal,
      discountAmount: purchaseOrders.discountAmount,
      taxAmount: purchaseOrders.taxAmount,
      total: purchaseOrders.total,
      paidAmount: purchaseOrders.paidAmount,
      notes: purchaseOrders.notes,
      createdAt: purchaseOrders.createdAt,
    })
    .from(purchaseOrders)
    .leftJoin(suppliers, filters.organizationId ? and(eq(purchaseOrders.supplierId, suppliers.id), or(eq(suppliers.organizationId, filters.organizationId), isNull(suppliers.organizationId))) : eq(purchaseOrders.supplierId, suppliers.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(purchaseOrders.createdAt))
    .limit(Math.min(500, filters.limit || 100));

  return rows.map((r) => ({ ...r, supplierName: localizedName(r.supplierName) }));
}

async function scopedPurchaseLines<T extends { itemType: string; itemId: string; unitId: string | null }>(dbClient: DbClient, lines: T[], organizationId: string) {
  const ids = [...new Set(lines.map(line => line.itemId))];
  const unitIds = [...new Set(lines.flatMap(line => line.unitId ? [line.unitId] : []))];
  const [raw, pack, product, allowedUnits] = await Promise.all([
    ids.length ? dbClient.select({ id: rawMaterials.id, name: rawMaterials.name }).from(rawMaterials).where(and(inArray(rawMaterials.id, ids), or(eq(rawMaterials.organizationId, organizationId), isNull(rawMaterials.organizationId)))) : [],
    ids.length ? dbClient.select({ id: packagingItems.id, name: packagingItems.name }).from(packagingItems).where(and(inArray(packagingItems.id, ids), or(eq(packagingItems.organizationId, organizationId), isNull(packagingItems.organizationId)))) : [],
    ids.length ? dbClient.select({ id: products.id, name: products.name }).from(products).where(and(inArray(products.id, ids), or(eq(products.organizationId, organizationId), isNull(products.organizationId)))) : [],
    unitIds.length ? dbClient.select({ id: units.id }).from(units).where(and(inArray(units.id, unitIds), or(eq(units.organizationId, organizationId), isNull(units.organizationId)))) : [],
  ]);
  const names = new Map<string, string>();
  for (const [type, rows] of [['raw_material', raw], ['packaging', pack], ['product', product]] as const) {
    for (const row of rows) names.set(`${type}:${row.id}`, localizedName(row.name));
  }
  const validUnits = new Set(allowedUnits.map(row => row.id));
  return { names, lines: lines.filter(line => names.has(`${line.itemType}:${line.itemId}`) && (!line.unitId || validUnits.has(line.unitId))) };
}

export async function getPurchaseOrder(dbClient: DbClient, poId: string, organizationId?: string) {
  const [po] = await dbClient
    .select()
    .from(purchaseOrders)
    .where(and(eq(purchaseOrders.id, poId), organizationId ? or(eq(purchaseOrders.organizationId, organizationId), isNull(purchaseOrders.organizationId)) : undefined))
    .limit(1);
  if (!po) throw new PurchaseError('أمر الشراء غير موجود', { status: 404 });

  const lines = await dbClient
    .select({
      id: purchaseOrderLines.id,
      itemType: purchaseOrderLines.itemType,
      itemId: purchaseOrderLines.itemId,
      unitId: purchaseOrderLines.unitId,
      quantity: purchaseOrderLines.quantity,
      unitPrice: purchaseOrderLines.unitPrice,
      discountAmount: purchaseOrderLines.discountAmount,
      lineTotal: purchaseOrderLines.lineTotal,
      receivedQuantity: purchaseOrderLines.receivedQuantity,
      notes: purchaseOrderLines.notes,
      unitSymbol: units.symbol,
    })
    .from(purchaseOrderLines)
    .leftJoin(units, eq(purchaseOrderLines.unitId, units.id))
    .where(eq(purchaseOrderLines.poId, poId));

  if (organizationId) {
    const scoped = await scopedPurchaseLines(dbClient, lines, organizationId);
    const [supplier] = await dbClient.select({ id: suppliers.id, name: suppliers.name }).from(suppliers)
      .where(and(eq(suppliers.id, po.supplierId), or(eq(suppliers.organizationId, organizationId), isNull(suppliers.organizationId)))).limit(1);
    return { ...po, supplierId: supplier?.id ?? null, createdBy: null,
      supplierName: supplier ? localizedName(supplier.name) : null,
      lines: scoped.lines.map(line => ({ ...line, itemName: scoped.names.get(`${line.itemType}:${line.itemId}`) })) };
  }
  const itemIds = lines.map((l) => l.itemId);
  const names = new Map<string, string>();
  if (itemIds.length) {
    const rms = await dbClient
      .select({ id: rawMaterials.id, name: rawMaterials.name })
      .from(rawMaterials)
      .where(inArray(rawMaterials.id, itemIds));
    const pkgs = await dbClient
      .select({ id: packagingItems.id, name: packagingItems.name })
      .from(packagingItems)
      .where(inArray(packagingItems.id, itemIds));
    for (const r of [...rms, ...pkgs]) names.set(r.id, localizedName(r.name));
  }

  const [supplier] = await dbClient
    .select({ name: suppliers.name })
    .from(suppliers)
    .where(eq(suppliers.id, po.supplierId))
    .limit(1);

  return {
    ...po,
    supplierName: localizedName(supplier?.name),
    lines: lines.map((l) => ({ ...l, itemName: names.get(l.itemId) || ITEM_LABELS[l.itemType as PurchaseItemType] || 'صنف' })),
  };
}

export async function listGoodsReceipts(
  dbClient: DbClient,
  filters: { supplierId?: string | null; poId?: string | null; section?: string | null; limit?: number; organizationId?: string } = {}
) {
  const conditions = [];
  if (filters.organizationId) conditions.push(or(eq(goodsReceipts.organizationId, filters.organizationId), isNull(goodsReceipts.organizationId))!);
  if (filters.supplierId) conditions.push(eq(filters.organizationId ? suppliers.id : goodsReceipts.supplierId, filters.supplierId));
  if (filters.poId) conditions.push(eq(filters.organizationId ? purchaseOrders.id : goodsReceipts.poId, filters.poId));
  if (filters.section) conditions.push(eq(goodsReceipts.section, filters.section));

  const rows = await dbClient
    .select({
      id: goodsReceipts.id,
      grnNumber: goodsReceipts.grnNumber,
      section: goodsReceipts.section,
      poId: filters.organizationId ? purchaseOrders.id : goodsReceipts.poId,
      supplierId: filters.organizationId ? suppliers.id : goodsReceipts.supplierId,
      supplierName: suppliers.name,
      receiptDate: goodsReceipts.receiptDate,
      status: goodsReceipts.status,
      isCredit: goodsReceipts.isCredit,
      total: goodsReceipts.total,
      notes: goodsReceipts.notes,
      warehouseId: filters.organizationId ? warehouses.id : goodsReceipts.warehouseId,
      warehouseName: warehouses.name,
      createdAt: goodsReceipts.createdAt,
    })
    .from(goodsReceipts)
    .leftJoin(suppliers, filters.organizationId ? and(eq(goodsReceipts.supplierId, suppliers.id), or(eq(suppliers.organizationId, filters.organizationId), isNull(suppliers.organizationId))) : eq(goodsReceipts.supplierId, suppliers.id))
    .leftJoin(warehouses, filters.organizationId ? and(eq(goodsReceipts.warehouseId, warehouses.id), or(eq(warehouses.organizationId, filters.organizationId), isNull(warehouses.organizationId))) : eq(goodsReceipts.warehouseId, warehouses.id))
    .leftJoin(purchaseOrders, filters.organizationId ? and(eq(goodsReceipts.poId, purchaseOrders.id), or(eq(purchaseOrders.organizationId, filters.organizationId), isNull(purchaseOrders.organizationId))) : eq(goodsReceipts.poId, purchaseOrders.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(goodsReceipts.createdAt))
    .limit(Math.min(500, filters.limit || 100));

  return rows.map((r) => ({
    ...r,
    supplierName: localizedName(r.supplierName),
    warehouseName: r.warehouseName ? localizedName(r.warehouseName) : null,
  }));
}

export async function getGoodsReceipt(dbClient: DbClient, receiptId: string, organizationId?: string) {
  const [receipt] = await dbClient
    .select()
    .from(goodsReceipts)
    .where(and(eq(goodsReceipts.id, receiptId), organizationId ? or(eq(goodsReceipts.organizationId, organizationId), isNull(goodsReceipts.organizationId)) : undefined))
    .limit(1);
  if (!receipt) throw new PurchaseError('إذن الاستلام غير موجود', { status: 404 });

  const lines = await dbClient
    .select({
      id: goodsReceiptLines.id,
      poLineId: goodsReceiptLines.poLineId,
      itemType: goodsReceiptLines.itemType,
      itemId: goodsReceiptLines.itemId,
      unitId: goodsReceiptLines.unitId,
      quantity: goodsReceiptLines.quantity,
      unitPrice: goodsReceiptLines.unitPrice,
      lineTotal: goodsReceiptLines.lineTotal,
      batchNumber: goodsReceiptLines.batchNumber,
      expiryDate: goodsReceiptLines.expiryDate,
      notes: goodsReceiptLines.notes,
      unitSymbol: units.symbol,
    })
    .from(goodsReceiptLines)
    .leftJoin(units, eq(goodsReceiptLines.unitId, units.id))
    .where(eq(goodsReceiptLines.receiptId, receiptId));

  if (organizationId) {
    const scoped = await scopedPurchaseLines(dbClient, lines, organizationId);
    const [supplier, warehouse, po] = await Promise.all([
      dbClient.select({ id: suppliers.id }).from(suppliers).where(and(eq(suppliers.id, receipt.supplierId), or(eq(suppliers.organizationId, organizationId), isNull(suppliers.organizationId)))).limit(1),
      receipt.warehouseId ? dbClient.select({ id: warehouses.id }).from(warehouses).where(and(eq(warehouses.id, receipt.warehouseId), or(eq(warehouses.organizationId, organizationId), isNull(warehouses.organizationId)))).limit(1) : [],
      receipt.poId ? dbClient.select({ id: purchaseOrders.id }).from(purchaseOrders).where(and(eq(purchaseOrders.id, receipt.poId), or(eq(purchaseOrders.organizationId, organizationId), isNull(purchaseOrders.organizationId)))).limit(1) : [],
    ]);
    const orderLines = po[0] ? await dbClient.select({ id: purchaseOrderLines.id, itemId: purchaseOrderLines.itemId, itemType: purchaseOrderLines.itemType })
      .from(purchaseOrderLines).where(eq(purchaseOrderLines.poId, po[0].id)) : [];
    const safePoLines = new Set(orderLines.map(line => `${line.id}:${line.itemType}:${line.itemId}`));
    return { ...receipt, supplierId: supplier[0]?.id ?? null, warehouseId: warehouse[0]?.id ?? null, poId: po[0]?.id ?? null, createdBy: null,
      lines: scoped.lines.map(line => ({ ...line, poLineId: line.poLineId && safePoLines.has(`${line.poLineId}:${line.itemType}:${line.itemId}`) ? line.poLineId : null })) };
  }
  return { ...receipt, lines };
}

export async function getSupplierAccount(dbClient: DbClient, supplierId: string) {
  const [supplier] = await dbClient
    .select()
    .from(suppliers)
    .where(eq(suppliers.id, supplierId))
    .limit(1);
  if (!supplier) throw new PurchaseError('المورد غير موجود', { status: 404 });

  const movements = await dbClient
    .select()
    .from(supplierAccountMovements)
    .where(eq(supplierAccountMovements.supplierId, supplierId))
    .orderBy(desc(supplierAccountMovements.createdAt))
    .limit(300);

  const receipts = await dbClient
    .select({
      id: goodsReceipts.id,
      grnNumber: goodsReceipts.grnNumber,
      receiptDate: goodsReceipts.receiptDate,
      total: goodsReceipts.total,
      isCredit: goodsReceipts.isCredit,
    })
    .from(goodsReceipts)
    .where(eq(goodsReceipts.supplierId, supplierId))
    .orderBy(desc(goodsReceipts.createdAt))
    .limit(100);

  const payments = await dbClient
    .select()
    .from(supplierPayments)
    .where(eq(supplierPayments.supplierId, supplierId))
    .orderBy(desc(supplierPayments.createdAt))
    .limit(100);

  return {
    supplier: { ...supplier, name: localizedName(supplier.name), balance: supplier.balance },
    movements,
    receipts,
    payments,
  };
}

/**
 * تقرير مشتريات: إجمالي المشتريات والمدفوعات والرصيد لكل مورد.
 * نُجمّع كل جدول على حدة (GROUP BY) ثم ندمج في JS — تفادياً لعدم موثوقية
 * الاستعلامات الفرعية المترابطة في هذه النسخة من Drizzle.
 */
export async function purchasesSummary(dbClient: DbClient, filters: { section?: string | null; organizationId?: string | null } = {}) {
  // فلتر القسم: بدونه تختلط أقسام البرنامج في تقرير المشتريات وبطاقات الإحصائيات.
  // ونطاق المؤسسة على كل استعلام (صفوف قديمة بلا مؤسسة تبقى ظاهرة كالمعتاد).
  const orgScope = (col: typeof suppliers.organizationId | typeof goodsReceipts.organizationId | typeof supplierPayments.organizationId | typeof purchaseOrders.organizationId) =>
    filters.organizationId ? or(eq(col, filters.organizationId), isNull(col))! : undefined;
  const supplierConditions: SQL[] = [eq(suppliers.isActive, true), ...(orgScope(suppliers.organizationId) ? [orgScope(suppliers.organizationId)!] : [])];
  if (filters.section) supplierConditions.push(eq(suppliers.section, filters.section));

  const supplierRows = await dbClient
    .select({
      supplierId: suppliers.id,
      supplierName: suppliers.name,
      balance: suppliers.balance,
    })
    .from(suppliers)
    .where(and(...supplierConditions))
    .orderBy(desc(suppliers.createdAt));

  const receiptConditions: SQL[] = [eq(goodsReceipts.status, 'posted'), ...(orgScope(goodsReceipts.organizationId) ? [orgScope(goodsReceipts.organizationId)!] : [])];
  if (filters.section) receiptConditions.push(eq(goodsReceipts.section, filters.section));

  const receivedRows = await dbClient
    .select({
      supplierId: goodsReceipts.supplierId,
      total: sql<string>`COALESCE(SUM(${goodsReceipts.total}), 0)`,
    })
    .from(goodsReceipts)
    .where(and(...receiptConditions))
    .groupBy(goodsReceipts.supplierId);

  const paidRows = await dbClient
    .select({
      supplierId: supplierPayments.supplierId,
      total: sql<string>`COALESCE(SUM(${supplierPayments.amount}), 0)`,
    })
    .from(supplierPayments)
    .where(orgScope(supplierPayments.organizationId))
    .groupBy(supplierPayments.supplierId);

  const orderRows = await dbClient
    .select({
      supplierId: purchaseOrders.supplierId,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(purchaseOrders)
    .where(and(
      filters.section ? eq(purchaseOrders.section, filters.section) : undefined,
      orgScope(purchaseOrders.organizationId),
    ))
    .groupBy(purchaseOrders.supplierId);

  const receivedMap = new Map(receivedRows.map((r) => [r.supplierId, r.total]));
  const paidMap = new Map(paidRows.map((r) => [r.supplierId, r.total]));
  const orderMap = new Map(orderRows.map((r) => [r.supplierId, r.count]));

  return supplierRows.map((r) => ({
    supplierId: r.supplierId,
    supplierName: localizedName(r.supplierName),
    balance: r.balance,
    totalReceived: receivedMap.get(r.supplierId) ?? '0',
    totalPaid: paidMap.get(r.supplierId) ?? '0',
    ordersCount: orderMap.get(r.supplierId) ?? 0,
  }));
}

export { isZero };
