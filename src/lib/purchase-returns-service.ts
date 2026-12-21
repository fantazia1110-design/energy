/**
 * مرتجعات المشتريات — إرجاع بنود إذن استلام مرحَّل إلى المورد.
 * يعكس في معاملة واحدة: المخزون (بنفس تكلفة الاستلام الأصلية ومتوسطها)،
 * رصيد المورد أو استردادًا نقديًا، كمية الاستلام على أمر الشراء، وقيدًا
 * محاسبيًا متوازنًا. لا إعادة تسعير بسعر اليوم ولا رصيد مورد سالب صامت.
 */
import { and, desc, eq, or, isNull, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import {
  goodsReceipts,
  goodsReceiptLines,
  packagingItems,
  products,
  purchaseOrderLines,
  purchaseOrders,
  purchaseReturnLines,
  purchaseReturns,
  rawMaterials,
  supplierAccountMovements,
  suppliers,
  units,
} from '@/db/schema';
import { add, dec, div, gt, gte, sub, toFixed, type Dec } from './decimal';
import { moveStock } from './inventory-service';
import { postEntry } from './accounting-service';
import { PurchaseError, type PurchaseItemType } from './purchasing-service';
import {
  avgCostAfterReturn,
  maxReturnableQuantity,
  receiptLineReturnAmounts,
  settlePurchaseReturn,
  type PurchaseReturnRefundMethod,
} from './purchase-return-core';
import { maxFromNumbers, seqNumberFor } from './seq-number';
import { convertQuantity, toUnitMap, UnitConversionError } from './units-server';
import type { DbClient, DbExecutor } from './server-db';

export interface PurchaseReturnLineInput {
  receiptLineId: string;
  quantity: string | number;
  notes?: string | null;
}

export interface CreatePurchaseReturnParams {
  receiptId: string;
  lines: PurchaseReturnLineInput[];
  /** balance (افتراضي للاستلام الآجل) | cash (افتراضي للنقدي) */
  refundMethod?: PurchaseReturnRefundMethod;
  landedRecovered?: boolean;
  returnDate?: string | null;
  reason?: string | null;
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
}

const round2 = (v: Dec): Dec => dec(toFixed(v, 2));

async function loadItemRow(tx: DbExecutor, itemType: PurchaseItemType, itemId: string) {
  const table = itemType === 'raw_material' ? rawMaterials : itemType === 'packaging' ? packagingItems : products;
  const [row] = await tx.select().from(table).where(eq(table.id, itemId)).limit(1);
  return row ?? null;
}

export async function createPurchaseReturn(
  tx: DbExecutor,
  params: CreatePurchaseReturnParams,
  options: { strictWarehouse?: boolean } = {}
) {
  if (!params.receiptId) throw new PurchaseError('إذن الاستلام مطلوب');
  if (!Array.isArray(params.lines) || params.lines.length === 0) {
    throw new PurchaseError('يجب إضافة بند مرتجع واحد على الأقل');
  }
  if (params.refundMethod !== undefined && !['balance', 'cash'].includes(params.refundMethod)) {
    throw new PurchaseError('طريقة التسوية غير صالحة (balance أو cash)');
  }

  const [receipt] = await tx
    .select()
    .from(goodsReceipts)
    .where(eq(goodsReceipts.id, params.receiptId))
    .for('update')
    .limit(1);
  if (!receipt) throw new PurchaseError('إذن الاستلام غير موجود', { status: 404 });
  if (params.organizationId && receipt.organizationId && receipt.organizationId !== params.organizationId) {
    throw new PurchaseError('إذن الاستلام غير موجود', { status: 404 });
  }
  if (receipt.status !== 'posted') throw new PurchaseError('لا يمكن إرجاع بنود إذن استلام غير مرحَّل');

  const [supplier] = await tx
    .select()
    .from(suppliers)
    .where(eq(suppliers.id, receipt.supplierId))
    .for('update')
    .limit(1);
  if (!supplier) throw new PurchaseError('المورد غير موجود', { status: 404 });

  const receiptLines = await tx
    .select()
    .from(goodsReceiptLines)
    .where(eq(goodsReceiptLines.receiptId, receipt.id));
  if (receiptLines.length === 0) throw new PurchaseError('إذن الاستلام بلا بنود');
  const receiptLineById = new Map(receiptLines.map((l) => [l.id, l]));

  // مرتجعات سابقة مرحَّلة على نفس البنود — سقف الإرجاع تراكمي.
  const priorRows = await tx
    .select({
      receiptLineId: purchaseReturnLines.receiptLineId,
      quantity: purchaseReturnLines.quantity,
    })
    .from(purchaseReturnLines)
    .innerJoin(purchaseReturns, eq(purchaseReturnLines.returnId, purchaseReturns.id))
    .where(and(eq(purchaseReturns.receiptId, receipt.id), eq(purchaseReturns.status, 'posted')));
  const alreadyReturned = new Map<string, Dec>();
  for (const row of priorRows) {
    alreadyReturned.set(
      row.receiptLineId,
      add(alreadyReturned.get(row.receiptLineId) ?? dec(0), dec(row.quantity))
    );
  }

  // تجميع البنود المكررة قبل فحص السقف، وإلا تجاوز مجموعها المتاح.
  const aggregated = new Map<string, PurchaseReturnLineInput>();
  for (const line of params.lines) {
    if (!line?.receiptLineId) throw new PurchaseError('بند المرتجع يجب أن يرتبط ببند إذن استلام');
    const prev = aggregated.get(line.receiptLineId);
    if (prev) prev.quantity = toFixed(add(dec(prev.quantity), dec(line.quantity)), 6);
    else aggregated.set(line.receiptLineId, { ...line });
  }

  const unitRows = await tx.select().from(units);
  const unitMap = toUnitMap(unitRows.map((u) => ({
    id: u.id, symbol: u.symbol, type: u.type, conversionFactor: u.conversionFactor, isBase: u.isBase,
  })));
  const basePieceUnitId = unitRows.find((u) => u.type === 'piece' && u.isBase)?.id
    ?? unitRows.find((u) => u.type === 'piece')?.id ?? null;

  const receiptInventoryTotal = receiptLines.reduce<Dec>((s, l) => add(s, dec(l.lineTotal)), dec(0));
  const receiptLandedTotal = add(dec(receipt.shippingAmount), dec(receipt.customsAmount));
  const receiptTaxTotal = dec(receipt.taxAmount);

  const prepared: Array<{
    receiptLine: (typeof receiptLines)[number];
    itemType: PurchaseItemType;
    quantity: Dec;
    stockQuantity: Dec;
    stockUnitId: string | null;
    inventory: Dec;
    tax: Dec;
    landed: Dec;
    netGoods: Dec;
    payable: Dec;
    notes: string | null;
  }> = [];

  for (const input of aggregated.values()) {
    const receiptLine = receiptLineById.get(input.receiptLineId);
    if (!receiptLine) throw new PurchaseError('بند إذن الاستلام غير موجود في هذا الإذن');
    const quantity = dec(input.quantity);
    if (!gt(quantity, 0)) throw new PurchaseError('كمية المرتجع يجب أن تكون أكبر من صفر');
    const maxReturnable = maxReturnableQuantity(
      receiptLine.quantity,
      alreadyReturned.get(receiptLine.id) ?? dec(0)
    );
    if (gt(quantity, maxReturnable)) {
      throw new PurchaseError(
        `كمية المرتجع أكبر من المتاح. المتاح: ${toFixed(maxReturnable, 4)}`,
        { receiptLineId: receiptLine.id }
      );
    }
    const itemType = receiptLine.itemType as PurchaseItemType;
    const item = await loadItemRow(tx, itemType, receiptLine.itemId);
    if (!item) throw new PurchaseError('صنف بند الاستلام غير موجود');

    // نفس تحويل وحدة الشراء إلى وحدة التخزين الذي حدث عند الاستلام.
    const stockUnitId = (item as { unitId?: string | null }).unitId ?? basePieceUnitId;
    let stockQuantity = quantity;
    if (receiptLine.unitId && stockUnitId && receiptLine.unitId !== stockUnitId) {
      try {
        stockQuantity = convertQuantity(quantity, receiptLine.unitId, stockUnitId, unitMap,
          (item as { density?: string | null }).density, { requireDensity: true });
      } catch (error) {
        if (error instanceof UnitConversionError) throw new PurchaseError(error.message);
        throw error;
      }
    }

    const amounts = receiptLineReturnAmounts({
      receiptLineQuantity: receiptLine.quantity,
      receiptLineInventoryValue: receiptLine.lineTotal,
      receiptInventoryTotal,
      receiptTaxTotal,
      receiptLandedTotal,
      returnQuantity: quantity,
    });
    // تقريب البند أولًا واشتقاق الصافي/المستحق منه، فيتوازن القيد بالقرش
    // وتطابق إجماليات الرأس مجموع البنود المحفوظة.
    const inventory = round2(amounts.inventory);
    const tax = round2(amounts.tax);
    const landed = round2(amounts.landed);
    prepared.push({
      receiptLine,
      itemType,
      quantity,
      stockQuantity,
      stockUnitId,
      inventory,
      tax,
      landed,
      netGoods: sub(inventory, landed),
      payable: sub(add(inventory, tax), landed),
      notes: input.notes?.trim() || null,
    });
  }

  const subtotal = prepared.reduce<Dec>((s, l) => add(s, l.netGoods), dec(0));
  const taxTotal = prepared.reduce<Dec>((s, l) => add(s, l.tax), dec(0));
  const landedTotal = prepared.reduce<Dec>((s, l) => add(s, l.landed), dec(0));
  const inventoryTotal = prepared.reduce<Dec>((s, l) => add(s, l.inventory), dec(0));
  const payableTotal = prepared.reduce<Dec>((s, l) => add(s, l.payable), dec(0));

  const refundMethod: PurchaseReturnRefundMethod =
    params.refundMethod ?? (receipt.isCredit ? 'balance' : 'cash');
  const settlement = settlePurchaseReturn({
    payable: payableTotal,
    landed: landedTotal,
    landedRecovered: Boolean(params.landedRecovered),
    refundMethod,
    supplierBalance: supplier.balance ?? '0',
  });

  const now = new Date();
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('doc-number:purchase-return'))`);
  const numberRows = await tx
    .select({ returnNumber: purchaseReturns.returnNumber })
    .from(purchaseReturns)
    .where(sql`${purchaseReturns.returnNumber} LIKE ${`PR-${now.getFullYear()}-%`}`);
  const returnNumber = seqNumberFor('PR', now, maxFromNumbers(numberRows.map((r) => r.returnNumber), 'PR', now.getFullYear()));
  const returnId = uuidv4();

  const [created] = await tx
    .insert(purchaseReturns)
    .values({
      id: returnId,
      organizationId: params.organizationId || receipt.organizationId || null,
      section: receipt.section,
      returnNumber,
      receiptId: receipt.id,
      supplierId: receipt.supplierId,
      returnDate: params.returnDate ? new Date(params.returnDate) : now,
      status: 'posted',
      refundMethod,
      landedRecovered: Boolean(params.landedRecovered),
      subtotal: toFixed(subtotal, 2),
      taxAmount: toFixed(taxTotal, 2),
      landedAmount: toFixed(landedTotal, 2),
      inventoryAmount: toFixed(inventoryTotal, 2),
      total: toFixed(payableTotal, 2),
      balanceApplied: toFixed(settlement.balanceApplied, 2),
      refundAmount: toFixed(settlement.cashRefund, 2),
      currencyCode: receipt.currencyCode,
      baseCurrencyCode: receipt.baseCurrencyCode,
      exchangeRate: receipt.exchangeRate,
      warehouseId: receipt.warehouseId,
      reason: params.reason?.trim() || null,
      notes: params.notes?.trim() || null,
      createdBy: params.createdBy || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await tx.insert(purchaseReturnLines).values(
    prepared.map((l) => ({
      id: uuidv4(),
      returnId,
      receiptLineId: l.receiptLine.id,
      itemType: l.itemType,
      itemId: l.receiptLine.itemId,
      unitId: l.receiptLine.unitId,
      quantity: toFixed(l.quantity, 4),
      stockQuantity: toFixed(l.stockQuantity, 4),
      unitPrice: l.receiptLine.unitPrice,
      lineTotal: toFixed(l.inventory, 2),
      payableAmount: toFixed(l.payable, 2),
      taxAmount: toFixed(l.tax, 2),
      batchNumber: l.receiptLine.batchNumber,
      notes: l.notes,
      createdAt: now,
    }))
  );

  // إخراج المخزون وعكس متوسط التكلفة بنفس تكلفة وحدة الاستلام الأصلية.
  for (const line of prepared) {
    const item = await loadItemRow(tx, line.itemType, line.receiptLine.itemId);
    const currentQty = item ? dec(item.currentQuantity) : dec(0);
    const currentAvg = item ? dec((item as { avgCost?: string }).avgCost ?? '0') : dec(0);
    await moveStock(tx, {
      itemType: line.itemType,
      itemId: line.receiptLine.itemId,
      delta: sub(dec(0), line.stockQuantity),
      movementType: 'return',
      referenceType: 'purchase_return',
      referenceId: returnId,
      unitId: line.stockUnitId,
      warehouseId: receipt.warehouseId,
      strictWarehouse: options.strictWarehouse,
      organizationId: params.organizationId || receipt.organizationId || null,
      createdBy: params.createdBy || null,
      notes: `مرتجع مشتريات ${returnNumber} — إذن ${receipt.grnNumber}`,
    });
    const returnUnitCost = gt(line.stockQuantity, 0) ? div(line.inventory, line.stockQuantity) : dec(0);
    const newAvg = avgCostAfterReturn({
      currentQuantity: currentQty,
      currentAvg,
      returnStockQuantity: line.stockQuantity,
      returnUnitCost,
    });
    const table = line.itemType === 'raw_material' ? rawMaterials
      : line.itemType === 'packaging' ? packagingItems : products;
    await tx.update(table).set({ avgCost: toFixed(newAvg, 6), updatedAt: now })
      .where(eq(table.id, line.receiptLine.itemId));
  }

  // عكس كمية الاستلام على بنود أمر الشراء وإعادة حساب حالته.
  const affectedPoIds = new Set<string>();
  for (const line of prepared) {
    if (!line.receiptLine.poLineId) continue;
    const [poLine] = await tx
      .select()
      .from(purchaseOrderLines)
      .where(eq(purchaseOrderLines.id, line.receiptLine.poLineId))
      .for('update')
      .limit(1);
    if (!poLine) continue;
    const receivedAfter = sub(dec(poLine.receivedQuantity), line.quantity);
    await tx.update(purchaseOrderLines)
      .set({ receivedQuantity: toFixed(gt(receivedAfter, 0) ? receivedAfter : dec(0), 4) })
      .where(eq(purchaseOrderLines.id, poLine.id));
    affectedPoIds.add(poLine.poId);
  }
  for (const poId of affectedPoIds) {
    const poLines = await tx.select().from(purchaseOrderLines).where(eq(purchaseOrderLines.poId, poId));
    const fullyReceived = poLines.every((l) => gte(dec(l.receivedQuantity), dec(l.quantity)));
    const anyReceived = poLines.some((l) => gt(dec(l.receivedQuantity), 0));
    await tx.update(purchaseOrders)
      .set({ status: fullyReceived ? 'received' : anyReceived ? 'partial' : 'approved', updatedAt: now })
      .where(eq(purchaseOrders.id, poId));
  }

  // رصيد المورد: يُخصم منه المطبَّق فقط، والفائض استرداد نقدي في القيد.
  if (gt(settlement.balanceApplied, 0)) {
    const balanceBefore = dec(supplier.balance);
    const balanceAfter = sub(balanceBefore, settlement.balanceApplied);
    await tx.update(suppliers)
      .set({ balance: toFixed(balanceAfter, 2), updatedAt: now })
      .where(eq(suppliers.id, supplier.id));
    await tx.insert(supplierAccountMovements).values({
      id: uuidv4(),
      supplierId: supplier.id,
      movementType: 'debit',
      amount: toFixed(settlement.balanceApplied, 2),
      balanceBefore: toFixed(balanceBefore, 2),
      balanceAfter: toFixed(balanceAfter, 2),
      referenceType: 'purchase_return',
      referenceId: returnId,
      description: `مرتجع مشتريات ${returnNumber} — إذن ${receipt.grnNumber}`,
      createdAt: now,
    });
  }

  // القيد: مورد/نقدي/مصروف landed مدين — مخزون وضريبة دائن.
  const byType = new Map<string, Dec>();
  for (const l of prepared) {
    const key = l.itemType === 'raw_material' ? 'inv_raw' : l.itemType === 'packaging' ? 'inv_packaging' : 'inv_product';
    byType.set(key, add(byType.get(key) ?? dec(0), l.inventory));
  }
  await postEntry(tx, {
    sourceType: 'purchase_return',
    sourceId: returnId,
    description: `مرتجع مشتريات ${returnNumber} — إذن ${receipt.grnNumber}`,
    date: now,
    section: receipt.section,
    organizationId: params.organizationId || receipt.organizationId || null,
    createdBy: params.createdBy || null,
    lines: [
      { account: 'ap_suppliers', debit: settlement.balanceApplied, partyType: 'supplier', partyId: supplier.id },
      { account: 'cash', debit: settlement.cashRefund },
      { account: 'expense_misc', debit: settlement.landedExpense },
      ...[...byType].map(([account, v]) => ({ account, credit: v })),
      { account: 'tax_payable', credit: taxTotal },
    ],
  });

  return {
    purchaseReturn: created,
    balanceApplied: toFixed(settlement.balanceApplied, 2),
    refundAmount: toFixed(settlement.cashRefund, 2),
  };
}

export async function listPurchaseReturns(
  dbClient: DbClient,
  filters: { supplierId?: string | null; receiptId?: string | null; section?: string | null; limit?: number; organizationId?: string } = {}
) {
  const conditions = [];
  if (filters.organizationId) {
    conditions.push(or(eq(purchaseReturns.organizationId, filters.organizationId), isNull(purchaseReturns.organizationId))!);
  }
  if (filters.supplierId) conditions.push(eq(purchaseReturns.supplierId, filters.supplierId));
  if (filters.receiptId) conditions.push(eq(purchaseReturns.receiptId, filters.receiptId));
  if (filters.section) conditions.push(eq(purchaseReturns.section, filters.section));
  return dbClient
    .select()
    .from(purchaseReturns)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(purchaseReturns.createdAt))
    .limit(Math.min(500, filters.limit || 100));
}

export async function getPurchaseReturn(dbClient: DbClient, id: string, organizationId?: string) {
  const [row] = await dbClient
    .select()
    .from(purchaseReturns)
    .where(and(
      eq(purchaseReturns.id, id),
      organizationId
        ? or(eq(purchaseReturns.organizationId, organizationId), isNull(purchaseReturns.organizationId))
        : undefined
    ))
    .limit(1);
  if (!row) return null;
  const lines = await dbClient
    .select()
    .from(purchaseReturnLines)
    .where(eq(purchaseReturnLines.returnId, id));
  return { ...row, lines };
}
