/**
 * خدمة المبيعات — إنشاء الفاتورة، خصم المخزون، حساب التكلفة والربح،
 * تحديث حساب العميل، الإلغاء، والمرتجعات. كل شيء داخل معاملة واحدة.
 */
import { eq, and, or, isNull, desc, sql, inArray } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import {
  invoices,
  invoiceItems,
  invoicePayments,
  customers,
  products,
  payments,
  customerAccountMovements,
  posShifts,
  salesReturns,
  salesReturnItems,
  currencies,
  warehouses,
  warehouseStocks,
  priceLists,
  priceListItems,
} from '@/db/schema';
import { add, dec, div, mul, neg, percentOf, sub, toFixed, gt, gte, lt, minDec, isZero, type Dec } from './decimal';
import { moveStock, InventoryError } from './inventory-service';
import { methodAccountKey, postEntry, reverseEntryBySource } from './accounting-service';
import type { DbExecutor } from './server-db';
import { DEFAULT_CURRENCY_CODE } from './currencies';
import { cogsUnitCost, returnTaxShare, saleAmountsBase, toBaseCurrency } from './costing-integrity';
import {
  choosePriceList,
  isValidPriceTypeInput,
  parsePriceType,
  resolveDefaultUnitPriceBase,
  type PriceSource,
  type PriceType,
} from './price-resolution';

export class SalesError extends Error {
  status = 400;
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'SalesError';
    this.details = details;
    // بعض الاستدعاءات تمرّر { status: 404 } كتفاصيل — نرفع الحالة الصحيحة للاستجابة.
    if (details && typeof details === 'object' && 'status' in details) {
      const status = Number((details as { status?: unknown }).status);
      if (Number.isInteger(status) && status >= 400 && status <= 599) this.status = status;
    }
  }
}

export interface SaleItemInput {
  productId: string;
  quantity: string | number;
  unitPrice?: string | number;
  discountAmount?: string | number;
  notes?: string;
}

export interface SalePaymentInput {
  method: 'cash' | 'bank_transfer' | 'vodafone_cash' | 'instapay' | 'other';
  amount: string | number;
  referenceNumber?: string;
}

export interface CreateSaleParams {
  customerId: string;
  section: 'detergents' | 'cosmetics' | 'perfumes';
  items: SaleItemInput[];
  discountAmount?: string | number;
  discountPercentage?: string | number;
  taxAmount?: string | number;
  taxPercentage?: string | number;
  paidAmount?: string | number;
  paymentMethod?: 'cash' | 'bank_transfer' | 'vodafone_cash' | 'instapay' | 'other';
  /** دفعات متعددة (دفع مختلط) — تتجاوز paidAmount/paymentMethod عند تمريرها. */
  payments?: SalePaymentInput[];
  /** ربط الفاتورة بوردية كاشير مفتوحة. */
  shiftId?: string | null;
  dueDate?: string | null;
  notes?: string;
  organizationId?: string | null;
  createdBy?: string | null;
  // Phase 1d: عملة العملية (اختيارية — الافتراضي = isDefault من جدول currencies).
  currencyCode?: string | null;
  /**
   * المرحلة 2: نوع سعر الفاتورة (جملة/تجزئة) وقائمة أسعار صريحة.
   * عند طلب أيٍّ منهما — أو وجود قائمة معيّنة للعميل — يُحسب السعر من
   * القائمة/نوع السعر ولا يُؤخذ unitPrice المُرسل (الواجهات الحالية ترسل
   * سعر التجزئة دائمًا)، إلا إذا كان priceOverride=true فيُحترم السعر اليدوي.
   * بدون أيٍّ منها يبقى السلوك القديم: unitPrice أو سعر تجزئة المنتج.
   */
  priceType?: PriceType | string | null;
  priceListId?: string | null;
  priceOverride?: boolean;
}

import { invoiceNumberFor, seqNumberFor, maxFromNumbers } from './seq-number';

const PAYMENT_METHODS = new Set(['cash', 'bank_transfer', 'vodafone_cash', 'instapay', 'other']);

function statusFor(total: Dec, paid: Dec): 'paid' | 'partially_paid' | 'confirmed' {
  if (gte(paid, total)) return 'paid';
  if (gt(paid, 0)) return 'partially_paid';
  return 'confirmed';
}

/** Phase 1d: تثبيت عملة الفاتورة وقت إنشائها (لا إعادة تقييم لاحقًا). */
async function loadPinnedCurrency(tx: DbExecutor, requested?: string | null, tenantId?: string) {
  const rows = await (tx as DbExecutor).select().from(currencies)
    .where(tenantId ? or(eq(currencies.organizationId, tenantId), isNull(currencies.organizationId)) : undefined);
  const norm = (c?: string | null) => String(c || '').trim().toUpperCase();
  const baseRow = rows.find((r) => r.isDefault) || rows.find((r) => norm(r.code) === DEFAULT_CURRENCY_CODE);
  const base = baseRow ? norm(baseRow.code) : DEFAULT_CURRENCY_CODE;
  const code = norm(requested) || base;
  const row = rows.find((r) => norm(r.code) === code);
  if (!row) throw new SalesError(`عملة غير موجودة: ${code}`);
  if (!row.isActive) throw new SalesError(`عملة غير نشطة: ${code}`);
  const rate = String((row as { rate?: unknown }).rate ?? '1');
  if (!Number.isFinite(Number(rate)) || Number(rate) <= 0) throw new SalesError(`سعر صرف غير صالح: ${code}`);
  return { currencyCode: code, baseCurrencyCode: base, exchangeRate: code === base ? '1' : rate };
}

export async function createSale(tx: DbExecutor, params: CreateSaleParams, options: { tenantOrganizationId?: string } = {}) {
  const tenantId = options.tenantOrganizationId;
  const owned = (owner: string | null) => !owner || owner === tenantId;
  const sectionMatches = (section: string | null) => !section || section === params.section;
  const amount = (value: unknown, required = false) => value == null || value === '' ? !required : /^\d{1,10}(?:\.\d{1,4})?$/.test(String(value));
  if (tenantId) {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuid.test(params.customerId || '') || !Array.isArray(params.items) || params.items.length !== 1 || !uuid.test(params.items[0]?.productId || '')) throw new SalesError('البيع التجريبي يتطلب عميلًا وبند منتج واحد');
    if (params.shiftId) throw new SalesError('البيع في وردية غير متاح في تجربة العزل');
    const item = params.items[0];
    if (!amount(item.quantity, true) || !amount(item.unitPrice) || !amount(item.discountAmount) ||
        !amount(params.discountAmount) || !amount(params.discountPercentage) || !amount(params.taxAmount) || !amount(params.taxPercentage) || !amount(params.paidAmount) ||
        Number(params.discountPercentage || 0) > 100 || Number(params.taxPercentage || 0) > 100 ||
        (params.dueDate && Number.isNaN(Date.parse(params.dueDate))) ||
        (params.payments && (!Array.isArray(params.payments) || params.payments.length > 10 || params.payments.some(p => !p || !amount(p.amount, true))))) throw new SalesError('قيم البيع غير صالحة');
    if (params.currencyCode) {
      const [currency] = await tx.select().from(currencies).where(eq(currencies.code, params.currencyCode.trim().toUpperCase())).limit(1);
      if (!currency || !currency.isActive || !owned(currency.organizationId)) throw new SalesError('العملة غير متاحة');
    }
  }
  if (!params.customerId) throw new SalesError('العميل مطلوب');
  if (!params.items || params.items.length === 0) throw new SalesError('يجب إضافة منتج واحد على الأقل');

  const [customer] = await (tx as DbExecutor)
    .select()
    .from(customers)
    .where(eq(customers.id, params.customerId))
    .for('update')
    .limit(1);
  if (!customer || (tenantId && (!customer.isActive || !owned(customer.organizationId) || !sectionMatches(customer.section)))) throw new SalesError('العميل غير موجود', { status: 404 });

  const now = new Date();
  const invoiceId = uuidv4();
  // عملة الفاتورة تُثبّت قبل التسعير: المبالغ المُدخلة بعملة الفاتورة،
  // والمخزَّن والمرحَّل ورصيد العميل بالعملة الأساسية (مرآة استلام المشتريات).
  const currencyPin = await loadPinnedCurrency(tx, params.currencyCode, tenantId);
  const exchangeRate = dec(currencyPin.exchangeRate);
  if (currencyPin.currencyCode !== currencyPin.baseCurrencyCode && !gt(exchangeRate, 0)) {
    throw new SalesError(`سعر صرف غير صالح لعملة الفاتورة: ${currencyPin.currencyCode}`);
  }
  // ---- المرحلة 2: حلّ قائمة الأسعار/نوع السعر قبل تسعير البنود ----
  if (!isValidPriceTypeInput(params.priceType)) {
    throw new SalesError('نوع السعر غير صالح (retail أو wholesale)');
  }
  const requestedPriceType = parsePriceType(params.priceType);
  const candidateLists = await (tx as DbExecutor)
    .select()
    .from(priceLists)
    .where(and(
      or(eq(priceLists.section, params.section), isNull(priceLists.section)),
      tenantId ? or(eq(priceLists.organizationId, tenantId), isNull(priceLists.organizationId)) : undefined,
    ));
  const chosen = choosePriceList(candidateLists, {
    requestedId: params.priceListId ?? null,
    customerListId: customer.priceListId ?? null,
    priceType: requestedPriceType,
    section: params.section,
    at: now,
  });
  if (chosen.error) throw new SalesError(chosen.error);
  // التسعير المحسوب يتغلّب على unitPrice فقط عند طلب صريح أو قائمة سارية فعلًا
  // (قائمة عميل منتهية بلا بديل لا تلغي سعرًا يدويًا متفقًا عليه).
  const pricingRequested = Boolean(params.priceListId || requestedPriceType || chosen.list);
  const chosenListItems = chosen.list
    ? await (tx as DbExecutor)
        .select()
        .from(priceListItems)
        .where(and(
          eq(priceListItems.priceListId, chosen.list.id),
          inArray(priceListItems.productId, params.items.map((i) => i.productId)),
        ))
    : [];

  const prepared: Array<{
    productId: string;
    quantity: Dec;
    unitPrice: Dec;
    priceSource: PriceSource;
    discount: Dec;
    total: Dec;
    cost: Dec;
    costTotal: Dec;
    warehouseId?: string;
    notes?: string;
  }> = [];

  for (const item of params.items) {
    const quantity = dec(item.quantity);
    if (quantity <= 0n) throw new SalesError('كمية البيع يجب أن تكون أكبر من صفر');

    const [product] = await (tx as DbExecutor)
      .select()
      .from(products)
      .where(eq(products.id, item.productId))
      .for('update')
      .limit(1);
    if (!product || (tenantId && (!owned(product.organizationId) || !sectionMatches(product.section)))) throw new SalesError('أحد المنتجات غير موجود', { status: 404 });
    if (!product.isActive) throw new SalesError(`المنتج «${localizedName(product.name)}» غير نشط`);

    // سعر يدوي صريح يُحترم دائمًا مع priceOverride، وبدون أي طلب تسعير
    // (سلوك الواجهات الحالية). عند طلب قائمة/نوع سعر أو قائمة عميل معيّنة
    // يحلّ السعر المحسوب محلّ unitPrice المُرسل حتى لا يبقى سعر الجملة ميتًا.
    const hasExplicitPrice = item.unitPrice !== undefined && item.unitPrice !== null;
    let unitPrice: Dec;
    let priceSource: PriceSource;
    if (hasExplicitPrice && (params.priceOverride || !pricingRequested)) {
      unitPrice = dec(item.unitPrice);
      priceSource = 'explicit';
    } else {
      const resolved = resolveDefaultUnitPriceBase({
        product,
        priceType: chosen.priceType,
        listItems: chosenListItems,
        quantity,
      });
      unitPrice = div(resolved.priceBase, exchangeRate);
      priceSource = resolved.source;
    }
    if (lt(unitPrice, 0)) throw new SalesError('سعر الوحدة لا يمكن أن يكون سالباً');
    const discount = dec(item.discountAmount ?? '0');
    const lineTotal = sub(mul(quantity, unitPrice), discount);
    if (lt(lineTotal, 0)) throw new SalesError('إجمالي البند لا يمكن أن يكون سالباً');

    const available = sub(dec(product.currentQuantity), dec(product.reservedQuantity));
    if (gt(quantity, available)) {
      throw new SalesError(
        `الرصيد المتاح من «${localizedName(product.name)}» غير كافٍ. المتاح: ${toFixed(available, 4)}، المطلوب: ${toFixed(quantity, 4)}`,
        { productId: product.id, available: toFixed(available, 4), required: toFixed(quantity, 4) }
      );
    }

    let warehouseId: string | undefined;
    if (tenantId) {
      // A sale may draw from one authorized warehouse with enough unreserved stock.
      // The product lock is held until commit; warehouse stock is rechecked by moveStock.
      const [stock] = await tx.select({ warehouseId: warehouseStocks.warehouseId }).from(warehouseStocks)
        .innerJoin(warehouses, eq(warehouses.id, warehouseStocks.warehouseId))
        .where(and(eq(warehouseStocks.itemType, 'product'), eq(warehouseStocks.itemId, product.id),
          eq(warehouses.isActive, true), or(eq(warehouses.organizationId, tenantId), isNull(warehouses.organizationId)),
          or(eq(warehouses.section, params.section), isNull(warehouses.section)),
          sql`${warehouseStocks.quantity} - ${warehouseStocks.reservedQuantity} >= ${toFixed(quantity, 4)}`))
        .orderBy(desc(warehouseStocks.quantity), warehouses.id).limit(1);
      if (!stock) throw new SalesError('لا يوجد مستودع مسموح به يملك رصيدًا كافيًا', { status: 409 });
      warehouseId = stock.warehouseId;
    }
    // COGS from moving-average cost, not the last production batch.
    const unitCost = cogsUnitCost(product);
    prepared.push({
      productId: product.id,
      quantity,
      unitPrice,
      priceSource,
      discount,
      total: lineTotal,
      cost: unitCost,
      costTotal: mul(quantity, unitCost),
      warehouseId,
      notes: item.notes,
    });
  }

  const subtotal = prepared.reduce<bigint>((s, i) => s + i.total, 0n);
  const discount = gt(dec(params.discountAmount ?? '0'), 0)
    ? dec(params.discountAmount ?? '0')
    : percentOf(subtotal, dec(params.discountPercentage ?? '0'));
  const taxable = sub(subtotal, discount);
  if (tenantId && lt(taxable, 0)) throw new SalesError('الخصم يتجاوز إجمالي الفاتورة');
  const tax = gt(dec(params.taxAmount ?? '0'), 0)
    ? dec(params.taxAmount ?? '0')
    : percentOf(taxable, dec(params.taxPercentage ?? '0'));
  const total = add(taxable, tax);
  if (lt(total, 0)) throw new SalesError('إجمالي الفاتورة لا يمكن أن يكون سالباً');

  // ---- الدفعات (مفردة أو مختلطة) ----
  const inputPayments = Array.isArray(params.payments) && params.payments.length > 0 ? params.payments : null;
  let requestedPaid: Dec;
  let cashTendered = 0n;
  const tenderRows: Array<{ method: SalePaymentInput['method']; amount: Dec; referenceNumber: string | null }> = [];

  if (inputPayments) {
    requestedPaid = 0n;
    for (const payment of inputPayments) {
      if (!PAYMENT_METHODS.has(payment.method)) {
        throw new SalesError('طريقة دفع غير معروفة');
      }
      const amount = dec(payment.amount ?? '0');
      if (lt(amount, 0)) throw new SalesError('مبلغ الدفعة لا يمكن أن يكون سالباً');
      if (isZero(amount)) continue;
      requestedPaid = add(requestedPaid, amount);
      if (payment.method === 'cash') cashTendered = add(cashTendered, amount);
      tenderRows.push({
        method: payment.method,
        amount,
        referenceNumber: payment.referenceNumber?.trim() || null,
      });
    }
  } else {
    requestedPaid = dec(params.paidAmount ?? '0');
    if (lt(requestedPaid, 0)) throw new SalesError('المبلغ المدفوع لا يمكن أن يكون سالباً');
    if (gt(requestedPaid, 0)) {
      const method = params.paymentMethod || 'cash';
      if (!PAYMENT_METHODS.has(method)) throw new SalesError('طريقة دفع غير معروفة');
      if (method === 'cash') cashTendered = requestedPaid;
      tenderRows.push({ method, amount: requestedPaid, referenceNumber: null });
    }
  }

  const paid = minDec(requestedPaid, total);
  const change = sub(requestedPaid, paid);
  if (gt(change, cashTendered)) {
    throw new SalesError('المبلغ المدفوع يتجاوز الإجمالي بدون نقدي كافٍ للفكة');
  }
  const remaining = sub(total, paid);

  // العميل النقدي النظامي لا يحمل أرصدة آجلة.
  if (remaining > 0n && typeof customer.code === 'string' && customer.code.startsWith('CASH-')) {
    throw new SalesError('البيع الآجل غير مسموح للعميل النقدي. اختر عميلاً آخر أو ادفع كامل المبلغ.');
  }

  // توزيع المدفوع فعلياً على طرق الدفع (دون تجاوز إجمالي الفاتورة).
  const allocations: Array<{ method: SalePaymentInput['method']; amount: Dec; referenceNumber: string | null }> = [];
  let toAllocate = paid;
  for (const row of tenderRows) {
    if (!gt(toAllocate, 0)) break;
    const applied = minDec(row.amount, toAllocate);
    if (gt(applied, 0)) {
      allocations.push({ method: row.method, amount: applied, referenceNumber: row.referenceNumber });
      toAllocate = sub(toAllocate, applied);
    }
  }

  const effectivePaymentMethod: CreateSaleParams['paymentMethod'] | null =
    allocations.length === 1 ? allocations[0].method : allocations.length > 1 ? 'other' : null;

  // من هنا كل المبالغ بالعملة الأساسية: الفاتورة والبنود والعميل والقيود والدفعات.
  const costTotalFx = prepared.reduce<bigint>((s, i) => s + i.costTotal, 0n);
  const base = saleAmountsBase({ subtotal, discount, tax, paid, costTotal: costTotalFx, exchangeRate });
  const changeBase = toBaseCurrency(change, exchangeRate);
  // تحويل توزيع الدفعات مع ضبط فرق التقريب على آخر دفعة حتى يساوي المدفوع بالأساسية.
  let allocatedBase = 0n;
  allocations.forEach((row, index) => {
    row.amount = index === allocations.length - 1
      ? sub(base.paid, allocatedBase)
      : toBaseCurrency(row.amount, exchangeRate);
    allocatedBase = add(allocatedBase, row.amount);
  });

  // ---- التحقق من الوردية ----
  if (params.shiftId) {
    const [shift] = await (tx as DbExecutor)
      .select()
      .from(posShifts)
      .where(eq(posShifts.id, params.shiftId))
      .for('update')
      .limit(1);
    if (!shift) throw new SalesError('الوردية غير موجودة', { status: 404 });
    if (shift.status !== 'open') throw new SalesError('لا يمكن البيع في وردية مغلقة');
    if (shift.section && shift.section !== params.section) {
      throw new SalesError('الوردية المفتوحة تخص قسماً آخر');
    }
  }

  const costTotal = costTotalFx;
  // الربح = الإيراد بعد الخصم قبل الضريبة (بالأساسية) − تكلفة البضاعة المباعة
  const profit = base.profit;

  // ترقيم آمن بدون سباق COUNT(*)+1: نقرأ أكبر رقم ظاهري لهذه السنة (مع قفل ضمن نفس المعاملة)
  const year = now.getFullYear();
  const salePrefix = `INV-${year}-`;
  await (tx as DbExecutor).execute(sql`select pg_advisory_xact_lock(hashtext('doc-number:invoice'))`);
  const numberRows = await (tx as DbExecutor)
    .select({ invoiceNumber: invoices.invoiceNumber })
    .from(invoices)
    .where(sql`${invoices.invoiceNumber} LIKE ${salePrefix + '%'}`);
  const maxSeq = maxFromNumbers(numberRows.map((r) => r.invoiceNumber), 'INV', year);
  const invoiceNumber = invoiceNumberFor(now, maxSeq);

  const [invoice] = await (tx as DbExecutor)
    .insert(invoices)
    .values({
      id: invoiceId,
      organizationId: params.organizationId || null,
      section: params.section,
      invoiceNumber,
      customerId: params.customerId,
      posShiftId: params.shiftId || null,
      invoiceDate: now,
      dueDate: params.dueDate ? new Date(params.dueDate) : null,
      subtotal: toFixed(base.subtotal, 2),
      discountAmount: toFixed(base.discount, 2),
      discountPercentage: toFixed(dec(params.discountPercentage ?? '0'), 2),
      taxAmount: toFixed(base.tax, 2),
      taxPercentage: toFixed(dec(params.taxPercentage ?? '0'), 2),
      total: toFixed(base.total, 2),
      paidAmount: toFixed(base.paid, 2),
      remainingAmount: toFixed(base.remaining, 2),
      status: statusFor(base.total, base.paid),
      costTotal: toFixed(costTotal, 2),
      profit: toFixed(profit, 2),
      paymentMethod: effectivePaymentMethod,
      // Phase 1d: تثبيت عملة الفاتورة وقت إنشائها (NULL للسجلات القديمة — لا تخمين EGP).
      currencyCode: currencyPin.currencyCode,
      baseCurrencyCode: currencyPin.baseCurrencyCode,
      exchangeRate: currencyPin.exchangeRate,
      priceType: chosen.priceType,
      priceListId: chosen.list?.id ?? null,
      notes: params.notes || null,
      createdBy: params.createdBy || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await (tx as DbExecutor).insert(invoiceItems).values(
    prepared.map((item) => ({
      id: uuidv4(),
      invoiceId,
      productId: item.productId,
      quantity: toFixed(item.quantity, 4),
      unitPrice: toFixed(item.unitPrice, 4),
      discountAmount: toFixed(toBaseCurrency(item.discount, exchangeRate), 2),
      total: toFixed(toBaseCurrency(item.total, exchangeRate), 2),
      costAtTime: toFixed(item.cost, 4),
      priceSource: item.priceSource,
      notes: item.notes || null,
    }))
  );

  for (const item of prepared) {
    await moveStock(tx, {
      itemType: 'product',
      itemId: item.productId,
      delta: -item.quantity,
      movementType: 'sale',
      referenceType: 'invoice',
      referenceId: invoiceId,
      warehouseId: item.warehouseId,
      strictWarehouse: Boolean(tenantId),
      organizationId: params.organizationId,
      notes: `فاتورة ${invoiceNumber}`,
    });
  }

  const balanceBefore = dec(customer.balance);
  const balanceAfterInvoice = add(balanceBefore, base.total);
  const balanceAfter = sub(balanceAfterInvoice, base.paid);

  await (tx as DbExecutor)
    .update(customers)
    .set({
      balance: toFixed(balanceAfter, 2),
      totalPurchases: toFixed(add(dec(customer.totalPurchases), base.total), 2),
      totalPayments: toFixed(add(dec(customer.totalPayments), base.paid), 2),
      updatedAt: now,
    })
    .where(eq(customers.id, params.customerId));

  await (tx as DbExecutor).insert(customerAccountMovements).values({
    id: uuidv4(),
    customerId: params.customerId,
    movementType: 'debit',
    amount: toFixed(base.total, 2),
    balanceBefore: toFixed(balanceBefore, 2),
    balanceAfter: toFixed(balanceAfterInvoice, 2),
    referenceType: 'invoice',
    referenceId: invoiceId,
    description: `فاتورة رقم ${invoiceNumber}`,
    createdAt: now,
  });

  // الترحيل المحاسبي للفاتورة (شغال في الوضعين — المفتاح بيخفي الشاشات بس)
  await postEntry(tx, {
    sourceType: 'invoice',
    sourceId: invoiceId,
    description: `فاتورة ${invoiceNumber}`,
    date: now,
    section: params.section ?? null,
    organizationId: params.organizationId || null,
    createdBy: params.createdBy || null,
    lines: [
      { account: 'ar_customers', debit: base.total, partyType: 'customer', partyId: params.customerId },
      { account: 'sales', credit: base.taxable },
      { account: 'tax_payable', credit: base.tax },
      { account: 'cogs', debit: costTotal },
      { account: 'inv_product', credit: costTotal },
    ],
  });

  if (gt(base.paid, 0)) {
    await (tx as DbExecutor).insert(customerAccountMovements).values({
      id: uuidv4(),
      customerId: params.customerId,
      movementType: 'credit',
      amount: toFixed(base.paid, 2),
      balanceBefore: toFixed(balanceAfterInvoice, 2),
      balanceAfter: toFixed(balanceAfter, 2),
      referenceType: 'payment',
      referenceId: invoiceId,
      description: `دفعة على فاتورة ${invoiceNumber}`,
      createdAt: now,
    });

    await (tx as DbExecutor).insert(payments).values(
      allocations.map((row) => ({
        id: uuidv4(),
        organizationId: params.organizationId || null,
        customerId: params.customerId,
        invoiceId,
        amount: toFixed(row.amount, 2),
        paymentMethod: row.method,
        paymentDate: now,
        referenceNumber: row.referenceNumber,
        notes: `دفعة فاتورة ${invoiceNumber}`,
        createdBy: params.createdBy || null,
        createdAt: now,
      }))
    );

    await (tx as DbExecutor).insert(invoicePayments).values(
      allocations.map((row) => ({
        id: uuidv4(),
        organizationId: params.organizationId || null,
        invoiceId,
        method: row.method,
        amount: toFixed(row.amount, 2),
        referenceNumber: row.referenceNumber,
        notes: `دفعة فاتورة ${invoiceNumber}`,
        createdAt: now,
      }))
    );

    await postEntry(tx, {
      sourceType: 'invoice_payment',
      sourceId: invoiceId,
      description: `دفعة فاتورة ${invoiceNumber}`,
      date: now,
      section: params.section ?? null,
      organizationId: params.organizationId || null,
      createdBy: params.createdBy || null,
      lines: [
        ...allocations.map((a) => ({ account: methodAccountKey(a.method), debit: a.amount })),
        { account: 'ar_customers', credit: base.paid, partyType: 'customer' as const, partyId: params.customerId },
      ],
    });
  }

  return {
    invoice,
    change: toFixed(changeBase, 2),
    remaining: toFixed(base.remaining, 2),
    costTotal,
    profit,
    payments: allocations.map((row) => ({
      method: row.method,
      amount: toFixed(row.amount, 2),
    })),
  };
}

export interface CancelInvoiceOptions {
  /**
   * مصير المبلغ المدفوع على الفاتورة عند إلغائها:
   * credit (الافتراضي): يبقى رصيدًا دائنًا للعميل يُخصم من مشترياته القادمة.
   * cash: يُسترد نقدًا — قيد صرف سالب في سجل الدفعات على نفس طريقة دفع الفاتورة.
   */
  refundMethod?: 'cash' | 'credit';
}

/** إلغاء فاتورة: يرجع المخزون ويعكس أثر حساب العميل */
export async function cancelInvoice(tx: DbExecutor, invoiceId: string, opts?: CancelInvoiceOptions) {
  if (opts?.refundMethod !== undefined && opts.refundMethod !== 'cash' && opts.refundMethod !== 'credit') {
    throw new SalesError('طريقة استرداد غير صالحة', { status: 400 });
  }
  const refundMethod = opts?.refundMethod === 'cash' ? 'cash' : 'credit';
  const [invoice] = await (tx as DbExecutor)
    .select()
    .from(invoices)
    .where(eq(invoices.id, invoiceId))
    .for('update')
    .limit(1);
  if (!invoice) throw new SalesError('الفاتورة غير موجودة', { status: 404 });
  if (invoice.status === 'cancelled') return invoice;

  const returns = await (tx as DbExecutor)
    .select({ count: sql<number>`count(*)` })
    .from(salesReturns)
    .where(and(eq(salesReturns.invoiceId, invoiceId), eq(salesReturns.status, 'confirmed')));
  if (Number(returns[0]?.count || 0) > 0) {
    throw new SalesError('لا يمكن إلغاء فاتورة عليها مرتجعات. اعكس المرتجع أولاً.');
  }

  const items = await (tx as DbExecutor)
    .select()
    .from(invoiceItems)
    .where(eq(invoiceItems.invoiceId, invoiceId));

  for (const item of items) {
    await moveStock(tx, {
      itemType: 'product',
      itemId: item.productId,
      delta: dec(item.quantity),
      movementType: 'return',
      referenceType: 'invoice_cancel',
      referenceId: invoiceId,
      notes: `إلغاء فاتورة ${invoice.invoiceNumber}`,
    });
  }

  const [customer] = await (tx as DbExecutor)
    .select()
    .from(customers)
    .where(eq(customers.id, invoice.customerId))
    .for('update')
    .limit(1);

  const now = new Date();

  // عكس قيد الفاتورة وقيد دفعاتها (لو موجودين) — الإلغاء بيرجّع الصافي صفر
  await reverseEntryBySource(
    tx,
    { sourceType: 'invoice_payment', sourceId: invoiceId },
    { sourceType: 'invoice_payment_cancel', description: `إلغاء دفعات فاتورة ${invoice.invoiceNumber}`, date: now }
  );
  await reverseEntryBySource(
    tx,
    { sourceType: 'invoice', sourceId: invoiceId },
    { sourceType: 'invoice_cancel', description: `إلغاء فاتورة ${invoice.invoiceNumber}`, date: now }
  );

  if (customer) {
    const balanceBefore = dec(customer.balance);
    const remaining = dec(invoice.remainingAmount);
    const paidOnInvoice = dec(invoice.paidAmount);
    // اختيار المستخدم عند الإلغاء: credit (الافتراضي) يحوّل المدفوع رصيدًا دائنًا،
    // cash يسترده نقدًا بقيد صرف في سجل الدفعات.
    const keepAsCredit = refundMethod === 'credit' && gt(paidOnInvoice, 0);
    const afterDebtRemoval = sub(balanceBefore, remaining);
    const balanceAfter = keepAsCredit ? sub(afterDebtRemoval, paidOnInvoice) : afterDebtRemoval;

    await (tx as DbExecutor)
      .update(customers)
      .set({
        balance: toFixed(balanceAfter, 2),
        totalPurchases: toFixed(sub(dec(customer.totalPurchases), dec(invoice.total)), 2),
        // عند الاسترداد النقدي يُخصم المدفوع من إجمالي المدفوعات؛ وعند تحويله
        // رصيدًا دائنًا يبقى ضمن الإجمالي لأن المال ما زال محتجزًا لصالح العميل.
        ...(refundMethod === 'cash'
          ? { totalPayments: toFixed(sub(dec(customer.totalPayments), paidOnInvoice), 2) }
          : {}),
        updatedAt: now,
      })
      .where(eq(customers.id, customer.id));

    if (gt(remaining, 0)) {
      await (tx as DbExecutor).insert(customerAccountMovements).values({
        id: uuidv4(),
        customerId: customer.id,
        movementType: 'credit',
        amount: toFixed(remaining, 2),
        balanceBefore: toFixed(balanceBefore, 2),
        balanceAfter: toFixed(afterDebtRemoval, 2),
        referenceType: 'invoice',
        referenceId: invoiceId,
        description: `إلغاء فاتورة ${invoice.invoiceNumber}`,
        createdAt: now,
      });
    }

    if (keepAsCredit) {
      await (tx as DbExecutor).insert(customerAccountMovements).values({
        id: uuidv4(),
        customerId: customer.id,
        movementType: 'credit',
        amount: toFixed(paidOnInvoice, 2),
        balanceBefore: toFixed(afterDebtRemoval, 2),
        balanceAfter: toFixed(balanceAfter, 2),
        referenceType: 'invoice',
        referenceId: invoiceId,
        description: `رصيد دائن من إلغاء فاتورة ${invoice.invoiceNumber}`,
        createdAt: now,
      });
    } else if (gt(paidOnInvoice, 0)) {
      // قيد استرداد نقدي لأي مبلغ مدفوع على الفاتورة الملغاة — بغيابه كان المدفوع
      // يختفي من الدفاتر (خاصة الفاتورة المدفوعة بالكامل: رصيد العميل لا يتغير
      // عند الإلغاء والمال المسترد لا يُوثَّق في أي مكان).
      await (tx as DbExecutor).insert(payments).values({
        id: uuidv4(),
        organizationId: invoice.organizationId || null,
        customerId: invoice.customerId,
        invoiceId: invoice.id,
        amount: toFixed(neg(paidOnInvoice), 2),
        paymentMethod:
          typeof invoice.paymentMethod === 'string' && PAYMENT_METHODS.has(invoice.paymentMethod)
            ? (invoice.paymentMethod as 'cash' | 'bank_transfer' | 'vodafone_cash' | 'instapay' | 'other')
            : 'cash',
        paymentDate: now,
        notes: `استرداد إلغاء فاتورة ${invoice.invoiceNumber}`,
        createdAt: now,
      });
    }
  }

  const [updated] = await (tx as DbExecutor)
    .update(invoices)
    .set({
      status: 'cancelled',
      remainingAmount: '0',
      profit: '0',
      updatedAt: now,
    })
    .where(eq(invoices.id, invoiceId))
    .returning();

  return updated;
}

export interface ReturnItemInput {
  invoiceItemId?: string;
  productId: string;
  quantity: string | number;
}

export interface CreateReturnParams {
  invoiceId: string;
  items: ReturnItemInput[];
  refundAmount?: string | number;
  /** طريقة الاسترداد: cash (الافتراضي — حتى المبلغ المدفوع فعلاً) أو credit (رصيد دائن للعميل). */
  refundMethod?: 'cash' | 'credit';
  reason?: string;
  organizationId?: string | null;
  createdBy?: string | null;
}

export async function createReturn(tx: DbExecutor, params: CreateReturnParams) {
  if (!params.items || params.items.length === 0) throw new SalesError('يجب إضافة بند مرتجع واحد على الأقل');

  const [invoice] = await (tx as DbExecutor)
    .select()
    .from(invoices)
    .where(eq(invoices.id, params.invoiceId))
    .for('update')
    .limit(1);
  if (!invoice) throw new SalesError('الفاتورة غير موجودة', { status: 404 });
  if (invoice.status === 'cancelled') throw new SalesError('لا يمكن إرجاع بنود فاتورة ملغاة');

  const items = await (tx as DbExecutor)
    .select()
    .from(invoiceItems)
    .where(eq(invoiceItems.invoiceId, params.invoiceId));

  const returnedRows = await (tx as DbExecutor)
    .select({
      invoiceItemId: salesReturnItems.invoiceItemId,
      quantity: salesReturnItems.quantity,
    })
    .from(salesReturnItems)
    .innerJoin(salesReturns, eq(salesReturnItems.returnId, salesReturns.id))
    .where(and(eq(salesReturns.invoiceId, params.invoiceId), eq(salesReturns.status, 'confirmed')));

  const returnedByItem = new Map<string, Dec>();
  for (const row of returnedRows) {
    if (!row.invoiceItemId) continue;
    returnedByItem.set(row.invoiceItemId, add(returnedByItem.get(row.invoiceItemId) || 0n, dec(row.quantity)));
  }

  const now = new Date();
  const returnId = uuidv4();
  // قيمة المرتجع تُحسب بعد خصم الفاتورة: كل بند يُقيَّم بنصيبه من الصافي الفعلي،
  // لا بسعره قبل الخصم (وإلا ربح العميل فرق الخصم أو خسره).
  const invoiceSubtotal = dec(invoice.subtotal);
  const invoiceDiscountFactor = gt(invoiceSubtotal, 0)
    ? div(sub(invoiceSubtotal, dec(invoice.discountAmount)), invoiceSubtotal)
    : dec(1);
  const prepared: Array<{
    invoiceItemId: string | null;
    productId: string;
    quantity: Dec;
    unitPrice: Dec;
    total: Dec;
    cost: Dec;
    unitCost: Dec;
  }> = [];

  if (params.refundAmount !== undefined && dec(params.refundAmount) < 0n) {
    throw new SalesError('مبلغ الاسترداد لا يمكن أن يكون سالبًا');
  }
  // تجميع البنود المكررة لنفس بند الفاتورة قبل فحص السقف، وإلا تجاوز
  // مجموعُها المتاحَ رغم أن كل سطر منفردًا يبدو داخل الحد.
  const aggregatedItems = new Map<string, (typeof params.items)[number]>();
  for (const input of params.items) {
    const key = input.invoiceItemId ? `id:${input.invoiceItemId}` : `product:${input.productId}`;
    const prev = aggregatedItems.get(key);
    if (prev) prev.quantity = toFixed(add(dec(prev.quantity), dec(input.quantity)), 6);
    else aggregatedItems.set(key, { ...input });
  }
  for (const input of aggregatedItems.values()) {
    const invoiceItem = input.invoiceItemId
      ? items.find((i) => i.id === input.invoiceItemId)
      : items.find((i) => i.productId === input.productId);
    if (!invoiceItem) throw new SalesError('بند الفاتورة غير موجود');

    const quantity = dec(input.quantity);
    if (quantity <= 0n) throw new SalesError('كمية المرتجع يجب أن تكون أكبر من صفر');

    const alreadyReturned = returnedByItem.get(invoiceItem.id) || 0n;
    const maxReturnable = sub(dec(invoiceItem.quantity), alreadyReturned);
    if (gt(quantity, maxReturnable)) {
      throw new SalesError(
        `كمية المرتجع أكبر من المتاح. المتاح: ${toFixed(maxReturnable, 4)}`,
        { invoiceItemId: invoiceItem.id }
      );
    }

    const unitPrice = dec(invoiceItem.unitPrice);
    const netUnitPrice =
      gt(dec(invoiceItem.quantity), 0)
        ? div(dec(invoiceItem.total), dec(invoiceItem.quantity))
        : unitPrice;
    const proratedUnitPrice = mul(netUnitPrice, invoiceDiscountFactor);
    prepared.push({
      invoiceItemId: invoiceItem.id,
      productId: invoiceItem.productId,
      quantity,
      unitPrice: proratedUnitPrice,
      total: mul(quantity, proratedUnitPrice),
      cost: mul(quantity, dec(invoiceItem.costAtTime)),
      unitCost: dec(invoiceItem.costAtTime),
    });
  }

  const netTotal = prepared.reduce<bigint>((s, i) => s + i.total, 0n);
  const costTotal = prepared.reduce<bigint>((s, i) => s + i.cost, 0n);
  // Reverse the return's share of invoice tax; customer is credited gross.
  const invoiceTaxable = sub(dec(invoice.subtotal), dec(invoice.discountAmount));
  const taxShare = returnTaxShare(netTotal, dec(invoice.taxAmount), invoiceTaxable);
  const total = add(netTotal, taxShare);
  const remaining = dec(invoice.remainingAmount);
  const creditApplied = minDec(total, remaining);
  // ما يتجاوز المديونية المتبقية يعود للعميل: نقدًا (الافتراضي — بسقف المدفوع فعلاً
  // ناقص ما استُرد سابقًا) أو رصيدًا دائنًا على حسابه حسب اختيار الكاشير.
  const owedToCustomer = sub(total, creditApplied);
  const refundMethod: 'cash' | 'credit' = params.refundMethod === 'credit' ? 'credit' : 'cash';
  const prevRefundRows = await (tx as DbExecutor)
    .select({ refundAmount: salesReturns.refundAmount })
    .from(salesReturns)
    .where(and(eq(salesReturns.invoiceId, params.invoiceId), eq(salesReturns.status, 'confirmed')));
  const alreadyRefunded = prevRefundRows.reduce<bigint>((s, r) => add(s, dec(r.refundAmount)), 0n);
  const paidCap = sub(dec(invoice.paidAmount), alreadyRefunded);
  const refundableCap = gt(paidCap, 0) ? paidCap : dec(0);
  const requestedCap = params.refundAmount !== undefined ? dec(params.refundAmount) : refundableCap;
  const refund =
    refundMethod === 'cash' ? minDec(owedToCustomer, minDec(refundableCap, requestedCap)) : dec(0);
  const customerCredit = refundMethod === 'credit' ? owedToCustomer : dec(0);
  const newRemaining = sub(remaining, creditApplied);
  const newProfit = add(sub(dec(invoice.profit), netTotal), costTotal);

  const year = now.getFullYear();
  const returnPrefix = `RET-${year}-`;
  await (tx as DbExecutor).execute(sql`select pg_advisory_xact_lock(hashtext('doc-number:return'))`);
  const retRows = await (tx as DbExecutor)
    .select({ returnNumber: salesReturns.returnNumber })
    .from(salesReturns)
    .where(sql`${salesReturns.returnNumber} LIKE ${returnPrefix + '%'}`);
  const maxRetSeq = maxFromNumbers(retRows.map((r) => r.returnNumber), 'RET', year);
  const returnNumber = seqNumberFor('RET', now, maxRetSeq);

  const [created] = await (tx as DbExecutor)
    .insert(salesReturns)
    .values({
      id: returnId,
      organizationId: params.organizationId || invoice.organizationId || null,
      section: invoice.section,
      returnNumber,
      invoiceId: invoice.id,
      customerId: invoice.customerId,
      returnDate: now,
      subtotal: toFixed(netTotal, 2),
      taxAmount: toFixed(taxShare, 2),
      total: toFixed(total, 2),
      refundAmount: toFixed(refund, 2),
      reason: params.reason || null,
      status: 'confirmed',
      createdBy: params.createdBy || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await (tx as DbExecutor).insert(salesReturnItems).values(
    prepared.map((item) => ({
      id: uuidv4(),
      returnId,
      invoiceItemId: item.invoiceItemId,
      productId: item.productId,
      quantity: toFixed(item.quantity, 4),
      unitPrice: toFixed(item.unitPrice, 4),
      total: toFixed(item.total, 2),
      costAtTime: toFixed(item.unitCost, 4),
    }))
  );

  for (const item of prepared) {
    await moveStock(tx, {
      itemType: 'product',
      itemId: item.productId,
      delta: item.quantity,
      movementType: 'return',
      referenceType: 'sales_return',
      referenceId: returnId,
      organizationId: params.organizationId,
      notes: `مرتجع ${returnNumber} — فاتورة ${invoice.invoiceNumber}`,
    });
  }

  // قيد المرتجع: مردودات مدين، العميل دائن بالباقي، الصندوق دائن بالاسترداد، والمخزون يرجع
  await postEntry(tx, {
    sourceType: 'sales_return',
    sourceId: returnId,
    description: `مرتجع ${returnNumber}`,
    date: now,
    section: invoice.section ?? null,
    organizationId: params.organizationId || null,
    createdBy: params.createdBy || null,
    lines: [
      { account: 'sales_returns', debit: netTotal },
      { account: 'tax_payable', debit: taxShare },
      { account: 'ar_customers', credit: sub(total, refund), partyType: 'customer', partyId: invoice.customerId },
      { account: 'cash', credit: refund },
      { account: 'inv_product', debit: costTotal },
      { account: 'cogs', credit: costTotal },
    ],
  });

  const [customer] = await (tx as DbExecutor)
    .select()
    .from(customers)
    .where(eq(customers.id, invoice.customerId))
    .for('update')
    .limit(1);

  if (customer) {
    const balanceBefore = dec(customer.balance);
    const balanceAfterCredit = sub(balanceBefore, creditApplied);
    const balanceAfter = sub(balanceAfterCredit, customerCredit);
    const newTotalPurchases = sub(dec(customer.totalPurchases), total);
    const newTotalPayments = sub(dec(customer.totalPayments), refund);

    await (tx as DbExecutor)
      .update(customers)
      .set({
        balance: toFixed(balanceAfter, 2),
        totalPurchases: toFixed(newTotalPurchases, 2),
        totalPayments: toFixed(newTotalPayments, 2),
        updatedAt: now,
      })
      .where(eq(customers.id, customer.id));

    if (gt(creditApplied, 0)) {
      await (tx as DbExecutor).insert(customerAccountMovements).values({
        id: uuidv4(),
        customerId: customer.id,
        movementType: 'credit',
        amount: toFixed(creditApplied, 2),
        balanceBefore: toFixed(balanceBefore, 2),
        balanceAfter: toFixed(balanceAfterCredit, 2),
        referenceType: 'return',
        referenceId: returnId,
        description: `مرتجع ${returnNumber} — فاتورة ${invoice.invoiceNumber}`,
        createdAt: now,
      });
    }

    if (gt(customerCredit, 0)) {
      await (tx as DbExecutor).insert(customerAccountMovements).values({
        id: uuidv4(),
        customerId: customer.id,
        movementType: 'credit',
        amount: toFixed(customerCredit, 2),
        balanceBefore: toFixed(balanceAfterCredit, 2),
        balanceAfter: toFixed(balanceAfter, 2),
        referenceType: 'return_credit',
        referenceId: returnId,
        description: `رصيد دائن مرتجع ${returnNumber} — فاتورة ${invoice.invoiceNumber}`,
        createdAt: now,
      });
    }

    if (gt(refund, 0)) {
      await (tx as DbExecutor).insert(payments).values({
        id: uuidv4(),
        organizationId: params.organizationId || invoice.organizationId || null,
        customerId: customer.id,
        invoiceId: invoice.id,
        amount: toFixed(neg(refund), 2),
        paymentMethod: 'cash',
        paymentDate: now,
        notes: `استرداد نقدي مرتجع ${returnNumber} — فاتورة ${invoice.invoiceNumber}`,
        createdBy: params.createdBy || null,
        createdAt: now,
      });
    }
  }

  const newReturnAmount = add(dec(invoice.returnAmount), total);
  const [updatedInvoice] = await (tx as DbExecutor)
    .update(invoices)
    .set({
      remainingAmount: toFixed(newRemaining, 2),
      returnAmount: toFixed(newReturnAmount, 2),
      profit: toFixed(newProfit, 2),
      status: isZero(newRemaining) ? (gte(dec(invoice.paidAmount), sub(dec(invoice.total), newReturnAmount)) ? 'paid' : 'partially_paid') : invoice.status,
      updatedAt: now,
    })
    .where(eq(invoices.id, invoice.id))
    .returning();

  return { returnRecord: created, total, refund, creditApplied, customerCredit, refundMethod, costTotal, invoice: updatedInvoice };
}

function localizedName(name: unknown): string {
  if (!name) return 'منتج';
  if (typeof name === 'string') return name;
  const n = name as { ar?: string; en?: string };
  return n.ar || n.en || 'منتج';
}

export { InventoryError };
