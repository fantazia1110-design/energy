/**
 * خدمة المخزون المركزية — كل زيادة/نقص/حجز يجب أن يمر من هنا.
 * - تقفل صف الصنف داخل المعاملة (SELECT ... FOR UPDATE)
 * - تمنع الرصيد السالب
 * - تسجّل حركة مخزون لكل تغيير
 */
import { eq, and, desc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import {
  rawMaterials,
  products,
  packagingItems,
  inventoryMovements,
  stockReservations,
  warehouses,
  warehouseStocks,
} from '@/db/schema';
import { add, dec, sub, neg, toFixed, gt, lt, isZero, absDec, type Dec } from './decimal';
import type { DbExecutor } from './server-db';
import { allocateWarehouseOutbound } from './costing-integrity';
import {
  consumeLotsFefo,
  consumeReservedLots,
  recordInboundLot,
  releaseLotReservations,
  reserveLotsFefo,
  type LotConsumptionResult,
} from './lot-service';
import { hasLotData, validateLotInput, type LotInput } from './lot-fefo';

export type InventoryItemType = 'raw_material' | 'product' | 'packaging';

export class InventoryError extends Error {
  status = 400;
  constructor(message: string) {
    super(message);
    this.name = 'InventoryError';
  }
}

export interface StockSnapshot {
  id: string;
  name: string;
  current: Dec;
  reserved: Dec;
  unitId: string | null;
  price: Dec;
}

const TABLES = {
  raw_material: rawMaterials,
  product: products,
  packaging: packagingItems,
} as const;

/**
 * مزامنة رصيد المستودعات — صارمة دائمًا:
 * - أي خطأ يفشل المعاملة كلها (لا ابتلاع، لا قصّ صامت عند الصفر).
 * - الصرف بلا مستودع محدد يُوزَّع على أرصدة المستودعات (الأكبر أولًا)؛
 *   لو مجموع المتاح لا يغطي الكمية تفشل الحركة بدل انفصال الرصيدين بصمت.
 * - الإضافة بلا مستودع تذهب لمستودع الصنف/الافتراضي/الرئيسي الوحيد؛
 *   لو توجد مستودعات نشطة ولا يمكن الحسم تفشل الحركة.
 * - الاستثناء الوحيد: لا مستودعات نشطة أصلًا (وضع قديم) أو صرف صنف لا
 *   أرصدة مستودعات له بعد (رصيد سابق للمستودعات) ⇒ لا مزامنة، والانفصال
 *   القائم ينكمش مع الصرف. في وضع العزل (strict) حتى هذا يفشل.
 * يرجع المستودع الفعلي للحركة ليُسجَّل عليها.
 */
async function syncWarehouseStockForMovement(
  tx: DbExecutor,
  params: {
    itemType: InventoryItemType;
    itemId: string;
    delta: Dec;
    warehouseId?: string | null;
    organizationId?: string | null;
    strict?: boolean;
    /** استهلاك محجوز: الحجز نفسه يُستهلك، فالمتاح = الكمية لا الكمية−المحجوز */
    consumeReserved?: boolean;
  }
): Promise<{ warehouseId: string | null; allocations: Array<{ warehouseId: string; take: Dec }> }> {
  if (isZero(params.delta)) return { warehouseId: params.warehouseId?.trim() || null, allocations: [] };
  const explicitWhId = params.warehouseId?.trim() || null;

  const lockRows = (warehouseId?: string) =>
    (tx as DbExecutor)
      .select()
      .from(warehouseStocks)
      .where(
        warehouseId
          ? and(eq(warehouseStocks.warehouseId, warehouseId), eq(warehouseStocks.itemType, params.itemType), eq(warehouseStocks.itemId, params.itemId))
          : and(eq(warehouseStocks.itemType, params.itemType), eq(warehouseStocks.itemId, params.itemId))
      )
      .orderBy(desc(warehouseStocks.quantity))
      .for('update');

  const applyDelta = async (row: typeof warehouseStocks.$inferSelect, delta: Dec) => {
    const nextQty = add(dec(row.quantity), delta);
    if (nextQty < 0n) throw new InventoryError('رصيد المستودع غير كافٍ لهذه الحركة');
    const reserved = dec(row.reservedQuantity);
    const nextReserved = params.consumeReserved && delta < 0n
      ? sub(reserved, absDec(delta) < reserved ? absDec(delta) : reserved)
      : reserved;
    await (tx as DbExecutor)
      .update(warehouseStocks)
      .set({ quantity: toFixed(nextQty, 4), reservedQuantity: toFixed(nextReserved, 4), updatedAt: new Date() })
      .where(eq(warehouseStocks.id, row.id));
  };

  if (params.delta > 0n) {
    let targetWhId = explicitWhId;
    if (!targetWhId) {
      const table = TABLES[params.itemType];
      const rows = await (tx as DbExecutor).select().from(table).where(eq(table.id, params.itemId)).limit(1);
      const home = (rows[0] as Record<string, unknown> | undefined)?.warehouseId;
      if (typeof home === 'string' && home) targetWhId = home;
    }
    if (!targetWhId && params.organizationId) {
      const defRows = await (tx as DbExecutor)
        .select({ id: warehouses.id })
        .from(warehouses)
        .where(and(eq(warehouses.organizationId, params.organizationId), eq(warehouses.isDefault, true), eq(warehouses.isActive, true)))
        .limit(2);
      if (defRows.length === 1) targetWhId = defRows[0].id;
    }
    if (!targetWhId) {
      const mains = await (tx as DbExecutor)
        .select({ id: warehouses.id })
        .from(warehouses)
        .where(and(eq(warehouses.isActive, true), eq(warehouses.type, 'main')))
        .limit(2);
      if (mains.length === 1) targetWhId = mains[0].id;
      else if (mains.length > 1) throw new InventoryError('حدّد المستودع لهذه الحركة — توجد أكثر من مستودع رئيسي');
    }
    if (!targetWhId) {
      const anyActive = await (tx as DbExecutor)
        .select({ id: warehouses.id })
        .from(warehouses)
        .where(eq(warehouses.isActive, true))
        .limit(1);
      if (anyActive.length > 0 || params.strict) {
        throw new InventoryError('المستودع مطلوب لحركة المخزون');
      }
      return { warehouseId: null, allocations: [] };
    }
    const [row] = await lockRows(targetWhId);
    if (row) await applyDelta(row, params.delta);
    else {
      await (tx as DbExecutor).insert(warehouseStocks).values({
        id: uuidv4(),
        warehouseId: targetWhId,
        itemType: params.itemType,
        itemId: params.itemId,
        quantity: toFixed(params.delta, 4),
        reservedQuantity: '0',
        minStock: '0',
      });
    }
    return { warehouseId: targetWhId, allocations: [{ warehouseId: targetWhId, take: params.delta }] };
  }

  // صرف: مستودع محدد أو توزيع على كل الأرصدة
  const rows = await lockRows(explicitWhId ?? undefined);
  if (rows.length === 0) {
    if (explicitWhId || params.strict) throw new InventoryError('رصيد المستودع غير كافٍ لهذه الحركة');
    return { warehouseId: null, allocations: [] };
  }
  const allocations = allocateWarehouseOutbound(
    rows.map((r) => ({ warehouseId: r.warehouseId, quantity: dec(r.quantity), reservedQuantity: dec(r.reservedQuantity) })),
    absDec(params.delta),
    { ignoreReserved: params.consumeReserved },
  );
  if (!allocations) throw new InventoryError('رصيد المستودعات المتاح غير كافٍ لهذه الحركة');
  for (const allocation of allocations) {
    const row = rows.find((r) => r.warehouseId === allocation.warehouseId)!;
    await applyDelta(row, neg(allocation.take));
  }
  return { warehouseId: allocations[0]?.warehouseId ?? explicitWhId, allocations };
}


function itemLabel(type: InventoryItemType): string {
  if (type === 'raw_material') return 'المادة الخام';
  if (type === 'product') return 'المنتج';
  return 'صنف التعبئة';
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

/** يقرأ الصنف مع قفل الصف داخل المعاملة */
export async function lockStockItem(
  tx: DbExecutor,
  itemType: InventoryItemType,
  itemId: string
): Promise<StockSnapshot> {
  const table = TABLES[itemType];
  if (!table) throw new InventoryError('نوع الصنف غير معروف');

  const rows = await (tx as DbExecutor)
    .select()
    .from(table)
    .where(eq(table.id, itemId))
    .for('update')
    .limit(1);

  const row = rows[0] as Record<string, unknown> | undefined;
  if (!row) {
    throw new InventoryError(`${itemLabel(itemType)} غير موجود في المخزون`);
  }

  return {
    id: String(row.id),
    name: localizedName(row.name),
    current: dec(row.currentQuantity as string),
    reserved: dec(row.reservedQuantity as string),
    unitId: (row.unitId as string) || (row.packageUnitId as string) || null,
    price: dec(
      (row.currentPrice as string) ??
        (row.productionCost as string) ??
        (row.purchasePrice as string) ??
        '0'
    ),
  };
}

export function availableQuantity(snapshot: StockSnapshot): Dec {
  return sub(snapshot.current, snapshot.reserved);
}

async function writeStock(
  tx: DbExecutor,
  itemType: InventoryItemType,
  itemId: string,
  current: Dec,
  reserved?: Dec
) {
  const table = TABLES[itemType];
  const patch: Record<string, string> = { currentQuantity: toFixed(current, 4) };
  if (reserved !== undefined) patch.reservedQuantity = toFixed(reserved, 4);
  await (tx as DbExecutor)
    .update(table)
    .set(patch)
    .where(eq(table.id, itemId));
}

export interface MoveStockParams {
  itemType: InventoryItemType;
  itemId: string;
  /** كمية موجبة للزيادة أو سالبة للنقص */
  delta: Dec | string | number;
  movementType:
    | 'purchase'
    | 'manual_add'
    | 'production_consumption'
    | 'production_output'
    | 'sale'
    | 'return'
    | 'damaged'
    | 'expired'
    | 'adjustment'
    | 'transfer';
  referenceType?: string;
  referenceId?: string;
  unitId?: string | null;
  /** المستودع الذي حدثت فيه الحركة (اختياري) */
  warehouseId?: string | null;
  /** Fail the transaction if warehouse synchronization fails. */
  strictWarehouse?: boolean;
  notes?: string;
  organizationId?: string | null;
  createdBy?: string | null;
  /**
   * بيانات لوت الحركة الواردة (رقم دفعة/صلاحية/تصنيع) — عند وجودها يُنشأ
   * أو يُدمج صف في stock_lots (هجرة 023). بلا بيانات لا لوت، كما كان.
   */
  lot?: LotInput | null;
  /**
   * صرف اللوتات FEFO عند الخروج: افتراضياً يعمل متى وُجدت لوتات (ولا أثر
   * له قبلها)، و'none' يوقفه صراحةً (تحويلات تُدار لوتاتها خارجياً مثلاً).
   */
  lotAllocation?: 'fefo' | 'none';
  /**
   * صارم: يفشل الخروج إن لم تغطِّ اللوتات الصالحة الكمية كلها. افتراضياً
   * متساهل — الباقي رصيد قديم غير متتبَّع بلوتات فلا ينكسر بيع/تصنيع قائم.
   */
  strictLots?: boolean;
  /** السماح بصرف لوتات منتهية (افتراضياً لحركتي expired/damaged فقط) */
  allowExpiredLots?: boolean;
}

export interface MoveStockResult extends StockSnapshot {
  lotId: string | null;
  lotAllocations: LotConsumptionResult['allocations'];
  /** كمية خرجت بلا تغطية لوتات (رصيد غير متتبَّع) — صفر عند التغطية الكاملة */
  lotShortage: Dec;
}

/** يغيّر رصيد صنف ويسجّل الحركة — يرفض النقص الذي يجعل الرصيد سالباً */
export async function moveStock(tx: DbExecutor, params: MoveStockParams): Promise<MoveStockResult> {
  const snapshot = await lockStockItem(tx, params.itemType, params.itemId);
  const delta = dec(params.delta);
  if (isZero(delta)) return { ...snapshot, lotId: null, lotAllocations: [], lotShortage: 0n };
  if (delta > 0n && hasLotData(params.lot)) {
    const invalid = validateLotInput(params.lot!);
    if (invalid) throw new InventoryError(invalid);
  }

  const after = add(snapshot.current, delta);
  if (lt(after, 0)) {
    throw new InventoryError(
      `الرصيد غير كافٍ في «${snapshot.name}». المتاح: ${toFixed(snapshot.current, 4)}، المطلوب نقصه: ${toFixed(absDec(delta), 4)}`
    );
  }

  await writeStock(tx, params.itemType, params.itemId, after);

  const warehouseSync = await syncWarehouseStockForMovement(tx, {
    itemType: params.itemType,
    itemId: params.itemId,
    delta,
    warehouseId: params.warehouseId,
    organizationId: params.organizationId,
    strict: params.strictWarehouse,
  });
  const resolvedWarehouseId = warehouseSync.warehouseId;
  const movementId = uuidv4();

  await (tx as DbExecutor).insert(inventoryMovements).values({
    id: movementId,
    organizationId: params.organizationId || null,
    itemType: params.itemType,
    itemId: params.itemId,
    movementType: params.movementType,
    quantity: toFixed(absDec(delta), 4),
    unitId: params.unitId || snapshot.unitId || null,
    quantityBefore: toFixed(snapshot.current, 4),
    quantityAfter: toFixed(after, 4),
    referenceType: params.referenceType || null,
    referenceId: params.referenceId || null,
    warehouseId: resolvedWarehouseId,
    notes: params.notes || null,
    createdBy: params.createdBy || null,
  });

  // طبقة اللوتات (023): دخول ببيانات لوت ينشئ/يدمج لوتاً، وخروج يصرف FEFO
  // من كل مستودع صُرفت منه الكمية فعلاً. بلا لوتات لا يتغير أي سلوك قائم.
  let lotId: string | null = null;
  let lotAllocations: LotConsumptionResult['allocations'] = [];
  let lotShortage: Dec = 0n;
  if (delta > 0n && hasLotData(params.lot)) {
    lotId = await recordInboundLot(tx, {
      itemType: params.itemType,
      itemId: params.itemId,
      quantity: delta,
      warehouseId: resolvedWarehouseId,
      unitId: params.unitId || snapshot.unitId || null,
      organizationId: params.organizationId,
      movementId,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      createdBy: params.createdBy,
      lot: params.lot!,
    });
  } else if (delta < 0n && params.lotAllocation !== 'none') {
    const allowExpired =
      params.allowExpiredLots ??
      (params.movementType === 'expired' || params.movementType === 'damaged');
    const slices = warehouseSync.allocations.length > 0
      ? warehouseSync.allocations
      : [{ warehouseId: resolvedWarehouseId as string, take: absDec(delta) }];
    let allocatedTotal: Dec = 0n;
    for (const slice of slices) {
      const result = await consumeLotsFefo(tx, {
        itemType: params.itemType,
        itemId: params.itemId,
        quantity: slice.take,
        warehouseId: slice.warehouseId || null,
        organizationId: params.organizationId,
        movementId,
        referenceType: params.referenceType,
        referenceId: params.referenceId,
        createdBy: params.createdBy,
        allowExpired,
        notes: params.notes,
      });
      lotAllocations = [...lotAllocations, ...result.allocations];
      allocatedTotal = add(allocatedTotal, result.allocated);
    }
    lotShortage = sub(absDec(delta), allocatedTotal);
    if (params.strictLots && gt(lotShortage, 0)) {
      throw new InventoryError(
        `لوتات «${snapshot.name}» الصالحة لا تغطي الكمية المطلوبة FEFO. غير المغطى: ${toFixed(lotShortage, 4)}`
      );
    }
    if (lotAllocations.length === 1) lotId = lotAllocations[0].lotId;
  }
  if (lotId) {
    await (tx as DbExecutor)
      .update(inventoryMovements)
      .set({ lotId })
      .where(eq(inventoryMovements.id, movementId));
  }

  return { ...snapshot, current: after, lotId, lotAllocations, lotShortage };
}

export interface ReserveStockParams {
  itemType: InventoryItemType;
  itemId: string;
  quantity: Dec | string | number;
  referenceType: string;
  referenceId: string;
  organizationId?: string | null;
  /** مستودع الحجز/الاستهلاك للوتات (اختياري — بلا تحديد كل المستودعات) */
  warehouseId?: string | null;
  lotAllocation?: 'fefo' | 'none';
  strictLots?: boolean;
  allowExpiredLots?: boolean;
}

/** يحجز كمية دون إنقاص الرصيد الفعلي — تظهر في reservedQuantity */
export async function reserveStock(tx: DbExecutor, params: ReserveStockParams) {
  const qty = dec(params.quantity);
  if (qty <= 0n) throw new InventoryError('كمية الحجز يجب أن تكون أكبر من صفر');

  const snapshot = await lockStockItem(tx, params.itemType, params.itemId);
  const available = availableQuantity(snapshot);
  if (gt(qty, available)) {
    throw new InventoryError(
      `الرصيد المتاح من «${snapshot.name}» غير كافٍ. المتاح: ${toFixed(available, 4)}، المطلوب: ${toFixed(qty, 4)}`
    );
  }

  const reservedAfter = add(snapshot.reserved, qty);
  await writeStock(tx, params.itemType, params.itemId, snapshot.current, reservedAfter);

  await (tx as DbExecutor).insert(stockReservations).values({
    id: uuidv4(),
    organizationId: params.organizationId || null,
    itemType: params.itemType,
    itemId: params.itemId,
    quantity: toFixed(qty, 4),
    referenceType: params.referenceType,
    referenceId: params.referenceId,
    status: 'active',
  });

  // حجز لوتات FEFO بالتوازي (023) — متساهل افتراضياً كصرف اللوتات.
  let lotShortage: Dec = 0n;
  if (params.lotAllocation !== 'none') {
    const lotResult = await reserveLotsFefo(tx, {
      itemType: params.itemType,
      itemId: params.itemId,
      quantity: qty,
      warehouseId: params.warehouseId,
      organizationId: params.organizationId,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      allowExpired: params.allowExpiredLots,
    });
    lotShortage = lotResult.shortage;
    if (params.strictLots && gt(lotShortage, 0)) {
      throw new InventoryError(
        `لوتات «${snapshot.name}» الصالحة لا تغطي كمية الحجز FEFO. غير المغطى: ${toFixed(lotShortage, 4)}`
      );
    }
  }

  return { snapshot, reservedAfter, lotShortage };
}

/** يستهلك كمية محجوزة: ينقص الفعلي والمحجوز معاً ويسجّل الحركة */
export async function consumeReservedStock(
  tx: DbExecutor,
  params: ReserveStockParams & { movementType: MoveStockParams['movementType']; notes?: string }
) {
  const qty = dec(params.quantity);
  const snapshot = await lockStockItem(tx, params.itemType, params.itemId);
  if (gt(qty, snapshot.current)) {
    throw new InventoryError(
      `الرصيد الفعلي من «${snapshot.name}» غير كافٍ للاستهلاك. المتاح: ${toFixed(snapshot.current, 4)}`
    );
  }

  const reservedAfter = sub(snapshot.reserved, qty);
  const currentAfter = sub(snapshot.current, qty);

  await writeStock(tx, params.itemType, params.itemId, currentAfter, lt(reservedAfter, 0) ? 0n : reservedAfter);

  // استهلاك المحجوز يزامن المستودع أيضًا (كان لا يزامن أصلًا فينفصل الرصيدان)
  const warehouseSync = await syncWarehouseStockForMovement(tx, {
    itemType: params.itemType,
    itemId: params.itemId,
    delta: neg(qty),
    warehouseId: params.warehouseId,
    organizationId: params.organizationId,
    consumeReserved: true,
  });
  const resolvedWarehouseId = warehouseSync.warehouseId;
  const movementId = uuidv4();

  await (tx as DbExecutor).insert(inventoryMovements).values({
    id: movementId,
    organizationId: params.organizationId || null,
    itemType: params.itemType,
    itemId: params.itemId,
    movementType: params.movementType,
    quantity: toFixed(qty, 4),
    unitId: snapshot.unitId,
    quantityBefore: toFixed(snapshot.current, 4),
    quantityAfter: toFixed(currentAfter, 4),
    referenceType: params.referenceType,
    referenceId: params.referenceId,
    warehouseId: resolvedWarehouseId,
    notes: params.notes || null,
  });

  // استهلاك لوتات الحجز نفسه أولاً ثم FEFO للباقي (023) — متساهل افتراضياً.
  let lotShortage: Dec = 0n;
  let lotAllocations: LotConsumptionResult['allocations'] = [];
  if (params.lotAllocation !== 'none') {
    const lotResult = await consumeReservedLots(tx, {
      itemType: params.itemType,
      itemId: params.itemId,
      quantity: qty,
      warehouseId: params.warehouseId || resolvedWarehouseId,
      organizationId: params.organizationId,
      movementId,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      allowExpired: params.allowExpiredLots,
      notes: params.notes,
    });
    lotShortage = lotResult.shortage;
    lotAllocations = lotResult.allocations;
    if (params.strictLots && gt(lotShortage, 0)) {
      throw new InventoryError(
        `لوتات «${snapshot.name}» الصالحة لا تغطي كمية الاستهلاك FEFO. غير المغطى: ${toFixed(lotShortage, 4)}`
      );
    }
    if (lotAllocations.length === 1) {
      await (tx as DbExecutor)
        .update(inventoryMovements)
        .set({ lotId: lotAllocations[0].lotId })
        .where(eq(inventoryMovements.id, movementId));
    }
  }

  await (tx as DbExecutor)
    .update(stockReservations)
    .set({ status: 'consumed', consumedAt: new Date() })
    .where(
      and(
        eq(stockReservations.referenceType, params.referenceType),
        eq(stockReservations.referenceId, params.referenceId),
        eq(stockReservations.itemType, params.itemType),
        eq(stockReservations.itemId, params.itemId),
        eq(stockReservations.status, 'active')
      )
    );

  return { ...snapshot, current: currentAfter, reserved: reservedAfter, lotShortage, lotAllocations };
}

/** يحرر كل حجوزات مرجع معيّن (إلغاء أمر تصنيع مثلاً) */
export async function releaseReservations(
  tx: DbExecutor,
  referenceType: string,
  referenceId: string
) {
  const rows = await (tx as DbExecutor)
    .select()
    .from(stockReservations)
    .where(
      and(
        eq(stockReservations.referenceType, referenceType),
        eq(stockReservations.referenceId, referenceId),
        eq(stockReservations.status, 'active')
      )
    );

  for (const row of rows) {
    const itemType = row.itemType as InventoryItemType;
    const snapshot = await lockStockItem(tx, itemType, row.itemId);
    const reservedAfter = sub(snapshot.reserved, dec(row.quantity));
    await writeStock(tx, itemType, row.itemId, snapshot.current, lt(reservedAfter, 0) ? 0n : reservedAfter);
    await (tx as DbExecutor)
      .update(stockReservations)
      .set({ status: 'released', releasedAt: new Date() })
      .where(eq(stockReservations.id, row.id));
  }

  // تحرير حجوزات اللوتات لنفس المرجع (023) — بلا لوتات لا أثر.
  await releaseLotReservations(tx, referenceType, referenceId);

  return rows.length;
}

/** يتحقق من توفر كمية دون تغيير أي شيء */
export async function checkAvailability(
  tx: DbExecutor,
  itemType: InventoryItemType,
  itemId: string,
  required: Dec | string | number
): Promise<{ snapshot: StockSnapshot; available: Dec; sufficient: boolean }> {
  const snapshot = await lockStockItem(tx, itemType, itemId);
  const available = availableQuantity(snapshot);
  return { snapshot, available, sufficient: !gt(required, available) };
}
