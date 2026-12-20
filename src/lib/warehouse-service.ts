/**
 * خدمة المستودعات — المصدر الوحيد لكل عمليات المستودع:
 * - تعريف المستودعات (warehouses)
 * - أرصدة الأصناف داخل كل مستودع (warehouse_stocks)
 * - التحويل بين المستودعات (stock_transfers) دون تغيير الإجمالي العام
 * - الجرد وترحيله مع مواءمة الرصيد العام عبر moveStock (stocktakes)
 */
import { and, eq, desc, asc, sql, inArray, or, isNull } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { v4 as uuidv4 } from 'uuid';
import {
  warehouses,
  warehouseStocks,
  stockTransfers,
  stockTransferLines,
  stocktakes,
  stocktakeLines,
  inventoryMovements,
  rawMaterials,
  products,
  packagingItems,
  units,
} from '@/db/schema';
import { dec, add, sub, toFixed, gt, lt, isZero, type Dec } from './decimal';
import type { DbClient, DbExecutor } from './server-db';
import { moveStock } from './inventory-service';
import { recordAudit } from './audit-service';

export type WarehouseItemType = 'raw_material' | 'product' | 'packaging';

const ITEM_LABELS: Record<WarehouseItemType, string> = {
  raw_material: 'المادة الخام',
  product: 'المنتج',
  packaging: 'صنف التعبئة',
};

export class WarehouseError extends Error {
  status = 400;
  constructor(message: string) {
    super(message);
    this.name = 'WarehouseError';
  }
}

function localizedName(value: unknown): string {
  if (!value) return 'بدون اسم';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    const n = value as { ar?: string; en?: string };
    return n.ar || n.en || 'بدون اسم';
  }
  return 'بدون اسم';
}

function normalizeItemType(value: unknown): WarehouseItemType {
  if (value === 'product' || value === 'packaging' || value === 'raw_material') return value;
  throw new WarehouseError('نوع الصنف غير معروف (raw_material / product / packaging)');
}

/* ============================================================
   قفل وتهيئة رصيد المستودع
   ============================================================ */

async function readWarehouseStock(
  tx: DbExecutor,
  warehouseId: string,
  itemType: WarehouseItemType,
  itemId: string
) {
  const rows = await (tx as DbExecutor)
    .select()
    .from(warehouseStocks)
    .where(
      and(
        eq(warehouseStocks.warehouseId, warehouseId),
        eq(warehouseStocks.itemType, itemType),
        eq(warehouseStocks.itemId, itemId)
      )
    )
    .for('update')
    .limit(1);
  return rows[0];
}

/** يقفل صف رصيد المستودع (ينشئه بقيمة صفر لو غير موجود) */
export async function lockWarehouseStock(
  tx: DbExecutor,
  warehouseId: string,
  itemType: WarehouseItemType,
  itemId: string
): Promise<{ current: Dec; reserved: Dec }> {
  let row = await readWarehouseStock(tx, warehouseId, itemType, itemId);
  if (!row) {
    await (tx as DbExecutor)
      .insert(warehouseStocks)
      .values({
        id: uuidv4(),
        warehouseId,
        itemType,
        itemId,
        quantity: '0',
        reservedQuantity: '0',
        minStock: '0',
      })
      .onConflictDoNothing();
    row = await readWarehouseStock(tx, warehouseId, itemType, itemId);
  }
  if (!row) throw new WarehouseError('تعذر تهيئة رصيد المستودع لهذا الصنف');
  return { current: dec(row.quantity), reserved: dec(row.reservedQuantity) };
}

async function setWarehouseQuantity(
  tx: DbExecutor,
  warehouseId: string,
  itemType: WarehouseItemType,
  itemId: string,
  quantity: Dec
) {
  await (tx as DbExecutor)
    .update(warehouseStocks)
    .set({ quantity: toFixed(quantity, 4), updatedAt: new Date() })
    .where(
      and(
        eq(warehouseStocks.warehouseId, warehouseId),
        eq(warehouseStocks.itemType, itemType),
        eq(warehouseStocks.itemId, itemId)
      )
    );
}

/* ============================================================
   تعريف المستودعات
   ============================================================ */

export interface WarehouseInput {
  organizationId?: string | null;
  code?: string | null;
  name: { ar: string; en?: string };
  type?: string;
  section?: string | null;
  address?: string | null;
  manager?: string | null;
  phone?: string | null;
  notes?: string | null;
  isDefault?: boolean;
}

export async function createWarehouse(dbClient: DbClient, input: WarehouseInput, options: { tenantOrganizationId?: string } = {}) {
  if (!input.name?.ar?.trim()) throw new WarehouseError('اسم المستودع مطلوب');
  return dbClient.transaction(async (tx) => {
    if (input.isDefault) {
      if (options.tenantOrganizationId) await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`warehouse-default:${options.tenantOrganizationId}`}, 0))`);
      await tx.update(warehouses).set({ isDefault: false }).where(and(eq(warehouses.isDefault, true),
        options.tenantOrganizationId ? eq(warehouses.organizationId, options.tenantOrganizationId) : undefined));
    }
    const [row] = await tx
      .insert(warehouses)
      .values({
        id: uuidv4(),
        organizationId: input.organizationId || null,
        code: input.code?.trim() || `WH-${Date.now()}`,
        name: { ar: input.name.ar.trim(), en: input.name.en },
        type: input.type || 'main',
        section: input.section || null,
        address: input.address || null,
        manager: input.manager || null,
        phone: input.phone || null,
        notes: input.notes || null,
        isDefault: Boolean(input.isDefault),
        isActive: true,
      })
      .returning();
    if (!options.tenantOrganizationId) await recordAudit(tx, {
      organizationId: input.organizationId || null,
      action: 'create',
      entityType: 'warehouse',
      entityId: row.id,
      newData: { code: row.code, name: input.name.ar.trim() },
    });
    return row;
  });
}

export async function updateWarehouse(
  dbClient: DbClient,
  id: string,
  input: Partial<WarehouseInput> & { isActive?: boolean }
) {
  return dbClient.transaction(async (tx) => {
    const existing = await tx.select().from(warehouses).where(eq(warehouses.id, id)).limit(1);
    if (!existing[0]) throw new WarehouseError('المستودع غير موجود');
    if (input.isDefault) {
      await tx.update(warehouses).set({ isDefault: false }).where(eq(warehouses.isDefault, true));
    }
    const patch: Record<string, unknown> = { updatedAt: new Date() };
    if (input.code !== undefined) patch.code = input.code?.trim() || null;
    if (input.name !== undefined) patch.name = { ar: input.name.ar.trim(), en: input.name.en };
    if (input.type !== undefined) patch.type = input.type;
    if (input.section !== undefined) patch.section = input.section || null;
    if (input.address !== undefined) patch.address = input.address || null;
    if (input.manager !== undefined) patch.manager = input.manager || null;
    if (input.phone !== undefined) patch.phone = input.phone || null;
    if (input.notes !== undefined) patch.notes = input.notes || null;
    if (input.isDefault !== undefined) patch.isDefault = Boolean(input.isDefault);
    if (input.isActive !== undefined) patch.isActive = Boolean(input.isActive);
    const [row] = await tx.update(warehouses).set(patch).where(eq(warehouses.id, id)).returning();
    await recordAudit(tx, {
      action: 'update',
      entityType: 'warehouse',
      entityId: id,
      newData: { isActive: row.isActive, isDefault: row.isDefault },
    });
    return row;
  });
}

export async function listWarehouses(
  dbClient: DbClient,
  filters: { section?: string | null; search?: string | null; includeInactive?: boolean; organizationId?: string } = {}
) {
  const conditions = [];
  if (filters.organizationId) conditions.push(or(eq(warehouses.organizationId, filters.organizationId), isNull(warehouses.organizationId))!);
  if (!filters.includeInactive) conditions.push(eq(warehouses.isActive, true));
  // مستودعات القسم + المستودعات العامة (بلا قسم: الرئيسي والخامات) — حتى لا تختفي من قوائم الاختيار داخل الأقسام.
  if (filters.section) conditions.push(sql`(${warehouses.section} = ${filters.section} or ${warehouses.section} is null)`);
  if (filters.search) {
    conditions.push(sql`(${warehouses.name}->>'ar' ilike ${`%${filters.search}%`} or ${warehouses.name}->>'en' ilike ${`%${filters.search}%`} or ${warehouses.code} ilike ${`%${filters.search}%`})`);
  }
  const rows = await dbClient
    .select()
    .from(warehouses)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(warehouses.isDefault), asc(warehouses.createdAt));

  const stats = await warehouseStatsMap(dbClient, filters.organizationId);
  return rows.map((w) => ({
    ...w,
    name: localizedName(w.name),
    stats: stats.get(w.id) ?? { itemsCount: 0, totalQuantity: '0', totalValue: '0' },
  }));
}

/** يحسب لكل مستودع: عدد الأصناف، إجمالي الكميات، وإجمالي القيمة */
async function warehouseStatsMap(dbClient: DbClient, organizationId?: string) {
  const [stocks, rms, prs, pkgs] = await Promise.all([
    dbClient
      .select({
        warehouseId: warehouseStocks.warehouseId,
        itemType: warehouseStocks.itemType,
        itemId: warehouseStocks.itemId,
        quantity: warehouseStocks.quantity,
      })
      .from(warehouseStocks),
    dbClient.select({ id: rawMaterials.id, price: rawMaterials.currentPrice }).from(rawMaterials)
      .where(organizationId ? or(eq(rawMaterials.organizationId, organizationId), isNull(rawMaterials.organizationId)) : undefined),
    dbClient
      .select({ id: products.id, cost: products.productionCost, purchase: products.purchasePrice })
      .from(products).where(organizationId ? or(eq(products.organizationId, organizationId), isNull(products.organizationId)) : undefined),
    dbClient.select({ id: packagingItems.id, price: packagingItems.currentPrice }).from(packagingItems)
      .where(organizationId ? or(eq(packagingItems.organizationId, organizationId), isNull(packagingItems.organizationId)) : undefined),
  ]);

  const rmPrice = new Map(rms.map((r) => [r.id, dec(r.price)]));
  const prPrice = new Map(
    prs.map((p) => [p.id, gt(dec(p.cost), 0) ? dec(p.cost) : dec(p.purchase)])
  );
  const pkgPrice = new Map(pkgs.map((p) => [p.id, dec(p.price)]));

  const result = new Map<string, { itemsCount: number; totalQuantity: Dec; totalValue: Dec }>();
  for (const s of stocks) {
    const itemType = s.itemType as WarehouseItemType;
    if (organizationId && !(itemType === 'raw_material' ? rmPrice.has(s.itemId) : itemType === 'product' ? prPrice.has(s.itemId) : itemType === 'packaging' && pkgPrice.has(s.itemId))) continue;
    const qty = dec(s.quantity);
    let price: Dec = 0n;
    if (itemType === 'raw_material') price = rmPrice.get(s.itemId) ?? 0n;
    else if (itemType === 'product') price = prPrice.get(s.itemId) ?? 0n;
    else if (itemType === 'packaging') price = pkgPrice.get(s.itemId) ?? 0n;
    const entry = result.get(s.warehouseId) ?? { itemsCount: 0, totalQuantity: 0n, totalValue: 0n };
    entry.itemsCount += 1;
    entry.totalQuantity = add(entry.totalQuantity, qty);
    entry.totalValue = add(entry.totalValue, sqlMul(qty, price));
    result.set(s.warehouseId, entry);
  }
  const out = new Map<
    string,
    { itemsCount: number; totalQuantity: string; totalValue: string }
  >();
  for (const [id, v] of result.entries()) {
    out.set(id, {
      itemsCount: v.itemsCount,
      totalQuantity: toFixed(v.totalQuantity, 4),
      totalValue: toFixed(v.totalValue, 2),
    });
  }
  return out;
}

function sqlMul(a: Dec, b: Dec): Dec {
  // a * b مع قيمة عشرية مضروبة في 10^6 — نرجعها لمقياس 10^6
  const FACTOR = 10n ** 6n;
  return (a * b) / FACTOR;
}

/* ============================================================
   أرصدة مستودع معيّن
   ============================================================ */

export interface WarehouseStockLine {
  id: string;
  itemType: WarehouseItemType;
  itemId: string;
  name: string;
  code: string;
  unit: string;
  quantity: string;
  reservedQuantity: string;
  available: string;
  minStock: string;
  location: string | null;
}

export async function getWarehouseStock(
  dbClient: DbClient,
  warehouseId: string,
  organizationId?: string,
): Promise<WarehouseStockLine[]> {
  const baseWhere = eq(warehouseStocks.warehouseId, warehouseId);

  const rawRows = await dbClient
    .select({
      id: warehouseStocks.id,
      itemType: warehouseStocks.itemType,
      itemId: warehouseStocks.itemId,
      quantity: warehouseStocks.quantity,
      reservedQuantity: warehouseStocks.reservedQuantity,
      minStock: warehouseStocks.minStock,
      location: warehouseStocks.location,
      name: rawMaterials.name,
      code: rawMaterials.code,
      unit: units.symbol,
    })
    .from(warehouseStocks)
    .innerJoin(rawMaterials, and(eq(warehouseStocks.itemId, rawMaterials.id), organizationId ? or(eq(rawMaterials.organizationId, organizationId), isNull(rawMaterials.organizationId)) : undefined))
    .leftJoin(units, and(eq(rawMaterials.unitId, units.id), organizationId ? or(eq(units.organizationId, organizationId), isNull(units.organizationId)) : undefined))
    .where(and(baseWhere, eq(warehouseStocks.itemType, 'raw_material')));

  const productRows = await dbClient
    .select({
      id: warehouseStocks.id,
      itemType: warehouseStocks.itemType,
      itemId: warehouseStocks.itemId,
      quantity: warehouseStocks.quantity,
      reservedQuantity: warehouseStocks.reservedQuantity,
      minStock: warehouseStocks.minStock,
      location: warehouseStocks.location,
      name: products.name,
      code: products.code,
      unit: units.symbol,
    })
    .from(warehouseStocks)
    .innerJoin(products, and(eq(warehouseStocks.itemId, products.id), organizationId ? or(eq(products.organizationId, organizationId), isNull(products.organizationId)) : undefined))
    .leftJoin(units, and(eq(products.unitId, units.id), organizationId ? or(eq(units.organizationId, organizationId), isNull(units.organizationId)) : undefined))
    .where(and(baseWhere, eq(warehouseStocks.itemType, 'product')));

  const packagingRows = await dbClient
    .select({
      id: warehouseStocks.id,
      itemType: warehouseStocks.itemType,
      itemId: warehouseStocks.itemId,
      quantity: warehouseStocks.quantity,
      reservedQuantity: warehouseStocks.reservedQuantity,
      minStock: warehouseStocks.minStock,
      location: warehouseStocks.location,
      name: packagingItems.name,
      code: packagingItems.code,
      unit: units.symbol,
    })
    .from(warehouseStocks)
    .innerJoin(packagingItems, and(eq(warehouseStocks.itemId, packagingItems.id), organizationId ? or(eq(packagingItems.organizationId, organizationId), isNull(packagingItems.organizationId)) : undefined))
    .leftJoin(units, and(eq(packagingItems.capacityUnitId, units.id), organizationId ? or(eq(units.organizationId, organizationId), isNull(units.organizationId)) : undefined))
    .where(and(baseWhere, eq(warehouseStocks.itemType, 'packaging')));

  const map = (rows: typeof rawRows): WarehouseStockLine[] =>
    rows.map((r) => ({
      id: r.id,
      itemType: r.itemType as WarehouseItemType,
      itemId: r.itemId,
      name: localizedName(r.name),
      code: r.code ?? '',
      unit: r.unit ?? '',
      quantity: toFixed(dec(r.quantity), 4),
      reservedQuantity: toFixed(dec(r.reservedQuantity), 4),
      available: toFixed(sub(dec(r.quantity), dec(r.reservedQuantity)), 4),
      minStock: toFixed(dec(r.minStock), 4),
      location: r.location,
    }));

  return [...map(rawRows), ...map(productRows), ...map(packagingRows)].sort((a, b) =>
    a.name.localeCompare(b.name, 'ar')
  );
}

/* ============================================================
   التحويل بين المستودعات
   ============================================================ */

export interface TransferLineInput {
  itemType: string;
  itemId: string;
  quantity: string | number;
  unitId?: string | null;
  notes?: string;
}

export interface TransferInput {
  fromWarehouseId: string;
  toWarehouseId: string;
  lines: TransferLineInput[];
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
  section?: string | null;
  transferNumber?: string;
}

export async function transferStock(dbClient: DbClient, input: TransferInput) {
  if (!input.fromWarehouseId || !input.toWarehouseId) {
    throw new WarehouseError('يجب تحديد المستودع المصدر والمستودع الهدف');
  }
  if (input.fromWarehouseId === input.toWarehouseId) {
    throw new WarehouseError('لا يمكن التحويل إلى نفس المستودع');
  }
  const lines = (input.lines || []).filter((l) => l && l.itemId && gt(dec(l.quantity), 0));
  if (lines.length === 0) {
    throw new WarehouseError('يجب إضافة صنف واحد على الأقل بكمية أكبر من صفر');
  }

  return dbClient.transaction(async (tx) => {
    const transferId = uuidv4();
    const number = input.transferNumber || `TR-${Date.now()}-${uuidv4().slice(0, 8)}`;
    await tx.insert(stockTransfers).values({
      id: transferId,
      organizationId: input.organizationId || null,
      transferNumber: number,
      section: input.section || null,
      fromWarehouseId: input.fromWarehouseId,
      toWarehouseId: input.toWarehouseId,
      status: 'completed',
      notes: input.notes || null,
      createdBy: input.createdBy || null,
      transferredAt: new Date(),
    });

    for (const raw of lines) {
      const itemType = normalizeItemType(raw.itemType);
      const qty = dec(raw.quantity);

      const src = await lockWarehouseStock(tx, input.fromWarehouseId, itemType, raw.itemId);
      const available = sub(src.current, src.reserved);
      if (gt(qty, available)) {
        throw new WarehouseError(
          `الكمية غير كافية في المستودع المصدر. المتاح من ${ITEM_LABELS[itemType]}: ${toFixed(available, 4)}`
        );
      }
      const afterSrc = sub(src.current, qty);
      await setWarehouseQuantity(tx, input.fromWarehouseId, itemType, raw.itemId, afterSrc);
      await tx.insert(inventoryMovements).values({
        id: uuidv4(),
        organizationId: input.organizationId || null,
        itemType,
        itemId: raw.itemId,
        movementType: 'transfer',
        quantity: toFixed(qty, 4),
        unitId: raw.unitId || null,
        quantityBefore: toFixed(src.current, 4),
        quantityAfter: toFixed(afterSrc, 4),
        referenceType: 'stock_transfer',
        referenceId: transferId,
        warehouseId: input.fromWarehouseId,
        notes: `تحويل صادر إلى مستودع آخر (${number})`,
        createdBy: input.createdBy || null,
      });

      const dst = await lockWarehouseStock(tx, input.toWarehouseId, itemType, raw.itemId);
      const afterDst = add(dst.current, qty);
      await setWarehouseQuantity(tx, input.toWarehouseId, itemType, raw.itemId, afterDst);
      await tx.insert(inventoryMovements).values({
        id: uuidv4(),
        organizationId: input.organizationId || null,
        itemType,
        itemId: raw.itemId,
        movementType: 'transfer',
        quantity: toFixed(qty, 4),
        unitId: raw.unitId || null,
        quantityBefore: toFixed(dst.current, 4),
        quantityAfter: toFixed(afterDst, 4),
        referenceType: 'stock_transfer',
        referenceId: transferId,
        warehouseId: input.toWarehouseId,
        notes: `تحويل وارد من مستودع آخر (${number})`,
        createdBy: input.createdBy || null,
      });

      await tx.insert(stockTransferLines).values({
        id: uuidv4(),
        transferId,
        itemType,
        itemId: raw.itemId,
        quantity: toFixed(qty, 4),
        unitId: raw.unitId || null,
        notes: raw.notes || null,
      });
    }

    await recordAudit(tx, {
      userId: input.createdBy || null,
      organizationId: input.organizationId || null,
      action: 'transfer',
      entityType: 'stock_transfer',
      entityId: transferId,
      newData: {
        transferNumber: number,
        fromWarehouseId: input.fromWarehouseId,
        toWarehouseId: input.toWarehouseId,
        linesCount: lines.length,
      },
    });

    return { id: transferId, transferNumber: number, linesCount: lines.length };
  });
}

/**
 * توزيع الرصيد العام الحالي كرصيد افتتاحي على مستودع، دون تغيير الإجمالي العام.
 * يوزّع فقط الجزء غير الموزّع بعد على أي مستودع (global - مجموع أرصدة كل المستودعات)،
 * فالعملية آمنة ومتكررة (idempotent) ولا تسبب ازدواجاً.
 */
export async function seedWarehouseStock(dbClient: DbClient, warehouseId: string) {
  return dbClient.transaction(async (tx) => {
    const wh = await tx.select().from(warehouses).where(eq(warehouses.id, warehouseId)).limit(1);
    if (!wh[0]) throw new WarehouseError('المستودع غير موجود');

    const rawRows = await tx
      .select({ id: rawMaterials.id, qty: rawMaterials.currentQuantity })
      .from(rawMaterials)
      .where(sql`${rawMaterials.currentQuantity} > 0`);
    const prodRows = await tx
      .select({ id: products.id, qty: products.currentQuantity })
      .from(products)
      .where(sql`${products.currentQuantity} > 0`);
    const pkgRows = await tx
      .select({ id: packagingItems.id, qty: packagingItems.currentQuantity })
      .from(packagingItems)
      .where(sql`${packagingItems.currentQuantity} > 0`);

    const items: { itemType: WarehouseItemType; itemId: string; qty: Dec }[] = [
      ...rawRows.map((r) => ({ itemType: 'raw_material' as const, itemId: r.id, qty: dec(r.qty) })),
      ...prodRows.map((r) => ({ itemType: 'product' as const, itemId: r.id, qty: dec(r.qty) })),
      ...pkgRows.map((r) => ({ itemType: 'packaging' as const, itemId: r.id, qty: dec(r.qty) })),
    ];

    const assignedRows = await tx
      .select({
        itemType: warehouseStocks.itemType,
        itemId: warehouseStocks.itemId,
        qty: warehouseStocks.quantity,
      })
      .from(warehouseStocks);
    const assignedMap = new Map<string, Dec>();
    for (const a of assignedRows) {
      const k = `${a.itemType}:${a.itemId}`;
      assignedMap.set(k, add(assignedMap.get(k) ?? 0n, dec(a.qty)));
    }

    let assignedCount = 0;
    let totalAssigned: Dec = 0n;
    for (const it of items) {
      const k = `${it.itemType}:${it.itemId}`;
      const already = assignedMap.get(k) ?? 0n;
      const unassigned = sub(it.qty, already);
      if (!gt(unassigned, 0)) continue;
      const ws = await lockWarehouseStock(tx, warehouseId, it.itemType, it.itemId);
      await setWarehouseQuantity(tx, warehouseId, it.itemType, it.itemId, add(ws.current, unassigned));
      assignedCount += 1;
      totalAssigned = add(totalAssigned, unassigned);
    }

    await recordAudit(tx, {
      action: 'update',
      entityType: 'warehouse_stock',
      entityId: warehouseId,
      newData: { seed: true, assignedCount, totalAssigned: toFixed(totalAssigned, 4) },
    });

    return { assignedCount, totalAssigned: toFixed(totalAssigned, 4) };
  });
}

export async function listTransfers(
  dbClient: DbClient,
  filters: { warehouseId?: string | null; limit?: number; offset?: number } = {}
) {
  const fromWh = alias(warehouses, 'from_wh');
  const toWh = alias(warehouses, 'to_wh');
  const conditions = [];
  if (filters.warehouseId) {
    conditions.push(
      sql`(${stockTransfers.fromWarehouseId} = ${filters.warehouseId} or ${stockTransfers.toWarehouseId} = ${filters.warehouseId})`
    );
  }
  const limit = Math.min(500, Math.max(1, filters.limit ?? 500));
  const offset = Math.max(0, filters.offset ?? 0);

  const rows = await dbClient
    .select({
      id: stockTransfers.id,
      transferNumber: stockTransfers.transferNumber,
      status: stockTransfers.status,
      notes: stockTransfers.notes,
      transferredAt: stockTransfers.transferredAt,
      fromWarehouseId: stockTransfers.fromWarehouseId,
      toWarehouseId: stockTransfers.toWarehouseId,
      fromName: fromWh.name,
      toName: toWh.name,
      linesCount: sql<number>`(select count(*)::int from ${stockTransferLines} where ${stockTransferLines.transferId} = ${stockTransfers.id})`,
    })
    .from(stockTransfers)
    .leftJoin(fromWh, eq(stockTransfers.fromWarehouseId, fromWh.id))
    .leftJoin(toWh, eq(stockTransfers.toWarehouseId, toWh.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(stockTransfers.createdAt))
    .limit(limit)
    .offset(offset);

  return rows.map((r) => ({
    ...r,
    fromName: localizedName(r.fromName),
    toName: localizedName(r.toName),
  }));
}

export async function getTransferLines(dbClient: DbClient, transferIds: string[]) {
  if (transferIds.length === 0) return [];
  const rows = await dbClient
    .select()
    .from(stockTransferLines)
    .where(inArray(stockTransferLines.transferId, transferIds));
  return rows;
}

/* ============================================================
   الجرد
   ============================================================ */

export interface StocktakeLineInput {
  itemType: string;
  itemId: string;
  countedQuantity: string | number;
  unitId?: string | null;
  notes?: string;
}

export interface StocktakeInput {
  warehouseId: string;
  lines?: StocktakeLineInput[];
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
  section?: string | null;
  stocktakeNumber?: string;
}

export async function createStocktake(dbClient: DbClient, input: StocktakeInput) {
  if (!input.warehouseId) throw new WarehouseError('يجب تحديد المستودع');
  return dbClient.transaction(async (tx) => {
    const stocktakeId = uuidv4();
    let lines = input.lines;

    if (!lines || lines.length === 0) {
      const existing = await tx
        .select({
          itemType: warehouseStocks.itemType,
          itemId: warehouseStocks.itemId,
          quantity: warehouseStocks.quantity,
        })
        .from(warehouseStocks)
        .where(eq(warehouseStocks.warehouseId, input.warehouseId));
      if (existing.length === 0) {
        throw new WarehouseError('لا توجد أصناف في هذا المستودع لبدء جرد');
      }
      lines = existing.map((r) => ({
        itemType: r.itemType,
        itemId: r.itemId,
        countedQuantity: r.quantity,
      }));
    }

    const number = input.stocktakeNumber || `ST-${Date.now()}-${uuidv4().slice(0, 8)}`;
    await tx.insert(stocktakes).values({
      id: stocktakeId,
      organizationId: input.organizationId || null,
      stocktakeNumber: number,
      section: input.section || null,
      warehouseId: input.warehouseId,
      status: 'counting',
      countDate: new Date(),
      notes: input.notes || null,
      createdBy: input.createdBy || null,
    });

    for (const line of lines) {
      const itemType = normalizeItemType(line.itemType);
      const counted = dec(line.countedQuantity);
      if (lt(counted, 0)) throw new WarehouseError('الكمية المجرودة لا يمكن أن تكون سالبة');
      const src = await lockWarehouseStock(tx, input.warehouseId, itemType, line.itemId);
      const system = src.current;
      const diff = sub(counted, system);
      await tx.insert(stocktakeLines).values({
        id: uuidv4(),
        stocktakeId,
        itemType,
        itemId: line.itemId,
        systemQuantity: toFixed(system, 4),
        countedQuantity: toFixed(counted, 4),
        difference: toFixed(diff, 4),
        unitId: line.unitId || null,
        notes: line.notes || null,
      });
    }

    await recordAudit(tx, {
      userId: input.createdBy || null,
      organizationId: input.organizationId || null,
      action: 'create',
      entityType: 'stocktake',
      entityId: stocktakeId,
      newData: { stocktakeNumber: number, warehouseId: input.warehouseId, linesCount: lines.length },
    });

    return { id: stocktakeId, stocktakeNumber: number, linesCount: lines.length };
  });
}

export async function postStocktake(dbClient: DbClient, stocktakeId: string) {
  return dbClient.transaction(async (tx) => {
    const head = await tx
      .select()
      .from(stocktakes)
      .where(eq(stocktakes.id, stocktakeId))
      .for('update')
      .limit(1);
    const st = head[0];
    if (!st) throw new WarehouseError('الجرد غير موجود');
    if (st.status === 'posted') throw new WarehouseError('تم ترحيل هذا الجرد مسبقاً');
    if (st.status === 'cancelled') throw new WarehouseError('هذا الجرد ملغى');

    const lines = await tx
      .select()
      .from(stocktakeLines)
      .where(eq(stocktakeLines.stocktakeId, stocktakeId));

    let adjusted = 0;
    for (const line of lines) {
      const itemType = normalizeItemType(line.itemType);
      const ws = await lockWarehouseStock(tx, st.warehouseId, itemType, line.itemId);
      const system = ws.current;
      const counted = dec(line.countedQuantity);
      const diff = sub(counted, system);

      // مسار واحد فقط: moveStock يحدّث الرصيد العام ورصيد المستودع معًا.
      // (ضبط كمية المستودع هنا ثم moveStock كان يضيف الفرق مرتين.)
      if (!isZero(diff)) {
        // مواءمة الرصيد العام بفرق الجرد — moveStock يقفل الصنف ويرفض السالب
        await moveStock(tx, {
          itemType,
          itemId: line.itemId,
          delta: diff,
          movementType: 'adjustment',
          referenceType: 'stocktake',
          referenceId: stocktakeId,
          warehouseId: st.warehouseId,
          organizationId: st.organizationId,
          notes: `تسوية جرد ${st.stocktakeNumber}`,
        });
        adjusted += 1;
      }

      await tx
        .update(stocktakeLines)
        .set({ systemQuantity: toFixed(system, 4), difference: toFixed(diff, 4) })
        .where(eq(stocktakeLines.id, line.id));
    }

    await tx
      .update(stocktakes)
      .set({ status: 'posted', updatedAt: new Date() })
      .where(eq(stocktakes.id, stocktakeId));

    await recordAudit(tx, {
      userId: st.createdBy || null,
      organizationId: st.organizationId || null,
      action: 'post',
      entityType: 'stocktake',
      entityId: stocktakeId,
      newData: { stocktakeNumber: st.stocktakeNumber, adjusted },
    });

    return { id: stocktakeId, adjusted };
  });
}

export async function listStocktakes(
  dbClient: DbClient,
  filters: { warehouseId?: string | null; limit?: number; offset?: number } = {}
) {
  const conditions = [];
  if (filters.warehouseId) conditions.push(eq(stocktakes.warehouseId, filters.warehouseId));
  const limit = Math.min(500, Math.max(1, filters.limit ?? 500));
  const offset = Math.max(0, filters.offset ?? 0);

  const rows = await dbClient
    .select({
      id: stocktakes.id,
      stocktakeNumber: stocktakes.stocktakeNumber,
      status: stocktakes.status,
      countDate: stocktakes.countDate,
      notes: stocktakes.notes,
      warehouseId: stocktakes.warehouseId,
      warehouseName: warehouses.name,
      linesCount: sql<number>`(select count(*)::int from ${stocktakeLines} where ${stocktakeLines.stocktakeId} = ${stocktakes.id})`,
    })
    .from(stocktakes)
    .leftJoin(warehouses, eq(stocktakes.warehouseId, warehouses.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(stocktakes.createdAt))
    .limit(limit)
    .offset(offset);

  return rows.map((r) => ({ ...r, warehouseName: localizedName(r.warehouseName) }));
}

export async function getStocktakeLines(dbClient: DbClient, stocktakeId: string) {
  return dbClient.select().from(stocktakeLines).where(eq(stocktakeLines.stocktakeId, stocktakeId));
}

export async function getWarehouseById(dbClient: DbClient, id: string, organizationId?: string) {
  const rows = await dbClient.select().from(warehouses).where(and(eq(warehouses.id, id),
    organizationId ? or(eq(warehouses.organizationId, organizationId), isNull(warehouses.organizationId)) : undefined)).limit(1);
  if (!rows[0]) throw new WarehouseError('المستودع غير موجود');
  return { ...rows[0], name: localizedName(rows[0].name) };
}


export async function countTransfers(dbClient: DbClient, filters: { warehouseId?: string | null } = {}) {
  const rows = await dbClient.select({ total: sql<number>`count(*)::int` }).from(stockTransfers)
    .where(filters.warehouseId ? sql`(${stockTransfers.fromWarehouseId} = ${filters.warehouseId} or ${stockTransfers.toWarehouseId} = ${filters.warehouseId})` : undefined);
  return Number(rows[0]?.total ?? 0);
}

export async function countStocktakes(dbClient: DbClient, filters: { warehouseId?: string | null } = {}) {
  const rows = await dbClient.select({ total: sql<number>`count(*)::int` }).from(stocktakes)
    .where(filters.warehouseId ? eq(stocktakes.warehouseId, filters.warehouseId) : undefined);
  return Number(rows[0]?.total ?? 0);
}
