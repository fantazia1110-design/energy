/**
 * خدمة اللوتات (هجرة 023) — كتابة/صرف/حجز اللوتات داخل معاملة المستدعي.
 *
 * طبقة تفصيل فوق الرصيد المجمع: لا تغيّر current_quantity ولا
 * warehouse_stocks أبداً (ذلك عمل inventory-service)، بل توزّع نفس الكمية
 * على لوتات بتواريخ صلاحية وتسجّل كل تخصيص في stock_lot_allocations.
 * غياب اللوتات (رصيد قديم) ليس خطأ هنا: الصرف يرجع shortage والقرار
 * للمستدعي (متساهل افتراضياً في inventory-service، صارم عند strictLots).
 */
import { and, asc, eq, gt as gtSql, inArray, isNull, or, sql, type SQL } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import {
  packagingItems,
  products,
  rawMaterials,
  stockLotAllocations,
  stockLots,
  warehouses,
} from '@/db/schema';
import {
  add,
  dec,
  div,
  gt,
  minDec,
  mul,
  roundTo,
  sub,
  toFixed,
  type Dec,
} from './decimal';
import {
  allocateFefo,
  computeExpiryDate,
  daysUntilExpiry,
  expiryAlertLevel,
  normalizeLotNumber,
  summarizeExpiryAlerts,
  toDateOnly,
  validateLotInput,
  type FefoAllocation,
  type LotInput,
  type LotItemType,
} from './lot-fefo';
import type { DbExecutor } from './server-db';

export class LotError extends Error {
  status = 400;
  constructor(message: string) {
    super(message);
    this.name = 'LotError';
  }
}

export type LotRow = typeof stockLots.$inferSelect;

const ITEM_TABLES = {
  raw_material: rawMaterials,
  product: products,
  packaging: packagingItems,
} as const;

/** كميات اللوتات 4 خانات مثل أرصدة المخزون تماماً. */
const q4 = (value: Dec): Dec => roundTo(value, 4);

async function itemSectionAndShelfLife(
  tx: DbExecutor,
  itemType: LotItemType,
  itemId: string,
): Promise<{ section: string | null; shelfLifeDays: number | null }> {
  const table = ITEM_TABLES[itemType];
  const rows = await (tx as DbExecutor)
    .select()
    .from(table)
    .where(eq(table.id, itemId))
    .limit(1);
  const row = rows[0] as Record<string, unknown> | undefined;
  return {
    section: typeof row?.section === 'string' ? row.section : null,
    shelfLifeDays:
      typeof row?.shelfLifeDays === 'number' ? row.shelfLifeDays : null,
  };
}

export interface InboundLotParams {
  itemType: LotItemType;
  itemId: string;
  quantity: Dec | string | number;
  warehouseId?: string | null;
  unitId?: string | null;
  organizationId?: string | null;
  movementId?: string | null;
  referenceType?: string | null;
  referenceId?: string | null;
  createdBy?: string | null;
  lot: LotInput;
}

/**
 * ينشئ لوتاً وارداً أو يدمج في لوت قائم بنفس (الصنف، المستودع، رقم اللوت،
 * الصلاحية) — استلام نفس دفعة المورد على مرتين لوت واحد لا لوتان.
 * الصلاحية الغائبة تُشتق من تاريخ التصنيع + shelf_life_days للصنف إن وجدا.
 * يرجع معرف اللوت، أو null إن لم تحمل الحركة بيانات لوت أصلاً.
 */
export async function recordInboundLot(
  tx: DbExecutor,
  params: InboundLotParams,
): Promise<string | null> {
  const quantity = q4(dec(params.quantity));
  if (!gt(quantity, 0)) return null;
  const invalid = validateLotInput(params.lot);
  if (invalid) throw new LotError(invalid);

  const meta = await itemSectionAndShelfLife(tx, params.itemType, params.itemId);
  const manufactureDate = toDateOnly(params.lot.manufactureDate);
  const expiryDate =
    toDateOnly(params.lot.expiryDate) ??
    computeExpiryDate(manufactureDate, meta.shelfLifeDays);
  let lotNumber = normalizeLotNumber(params.lot.lotNumber);
  if (!lotNumber && !expiryDate && !manufactureDate) return null;
  if (!lotNumber) {
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    lotNumber = `LOT-${stamp}-${uuidv4().slice(0, 8).toUpperCase()}`;
  }
  const warehouseId = params.warehouseId?.trim() || null;
  const unitCost = dec(params.lot.unitCost ?? '0');
  const now = new Date();

  const [existing] = await (tx as DbExecutor)
    .select()
    .from(stockLots)
    .where(
      and(
        eq(stockLots.itemType, params.itemType),
        eq(stockLots.itemId, params.itemId),
        eq(stockLots.lotNumber, lotNumber),
        warehouseId
          ? eq(stockLots.warehouseId, warehouseId)
          : isNull(stockLots.warehouseId),
        expiryDate
          ? eq(stockLots.expiryDate, expiryDate)
          : isNull(stockLots.expiryDate),
        inArray(stockLots.status, ['active', 'depleted']),
      ),
    )
    .for('update')
    .limit(1);

  let lotId: string;
  if (existing) {
    lotId = existing.id;
    const beforeQty = dec(existing.quantity);
    const afterQty = add(beforeQty, quantity);
    const beforeCost = dec(existing.unitCost);
    // تكلفة اللوت المدمج: متوسط مرجّح بالكمية إن عُرفت التكلفتان.
    const mergedCost =
      gt(unitCost, 0) && gt(beforeQty, 0) && gt(beforeCost, 0)
        ? div(add(mul(beforeQty, beforeCost), mul(quantity, unitCost)), afterQty)
        : gt(unitCost, 0)
          ? unitCost
          : beforeCost;
    await (tx as DbExecutor)
      .update(stockLots)
      .set({
        quantity: toFixed(afterQty, 4),
        initialQuantity: toFixed(add(dec(existing.initialQuantity), quantity), 4),
        unitCost: toFixed(mergedCost, 6),
        manufactureDate: existing.manufactureDate ?? manufactureDate,
        supplierId: existing.supplierId ?? params.lot.supplierId ?? null,
        status: 'active',
        updatedAt: now,
      })
      .where(eq(stockLots.id, lotId));
  } else {
    lotId = uuidv4();
    await (tx as DbExecutor).insert(stockLots).values({
      id: lotId,
      organizationId: params.organizationId || null,
      section: params.lot.section || meta.section,
      itemType: params.itemType,
      itemId: params.itemId,
      lotNumber,
      warehouseId,
      quantity: toFixed(quantity, 4),
      reservedQuantity: '0',
      initialQuantity: toFixed(quantity, 4),
      unitId: params.unitId || null,
      unitCost: toFixed(unitCost, 6),
      manufactureDate,
      expiryDate,
      receivedAt: now,
      supplierId: params.lot.supplierId || null,
      sourceType: params.lot.sourceType || params.referenceType || null,
      sourceId: params.lot.sourceId || params.referenceId || null,
      status: 'active',
      notes: params.lot.notes || null,
      createdBy: params.createdBy || null,
      createdAt: now,
      updatedAt: now,
    });
  }

  await (tx as DbExecutor).insert(stockLotAllocations).values({
    id: uuidv4(),
    organizationId: params.organizationId || null,
    lotId,
    itemType: params.itemType,
    itemId: params.itemId,
    warehouseId,
    quantity: toFixed(quantity, 4),
    direction: 'in',
    movementId: params.movementId || null,
    referenceType: params.referenceType || params.lot.sourceType || null,
    referenceId: params.referenceId || params.lot.sourceId || null,
    unitCost: gt(unitCost, 0) ? toFixed(unitCost, 6) : null,
    createdBy: params.createdBy || null,
    createdAt: now,
  });
  return lotId;
}

/** يقفل لوتات صنف نشطة فيها رصيد، بترتيب FEFO (صلاحية ↑، بلا صلاحية آخراً). */
async function lockActiveLots(
  tx: DbExecutor,
  itemType: LotItemType,
  itemId: string,
  warehouseId?: string | null,
): Promise<LotRow[]> {
  const conditions: SQL[] = [
    eq(stockLots.itemType, itemType),
    eq(stockLots.itemId, itemId),
    eq(stockLots.status, 'active'),
    gtSql(stockLots.quantity, '0'),
  ];
  if (warehouseId) {
    // لوت بلا مستودع (وضع قديم) يُحتسب لأي مستودع بدل تجميده للأبد.
    conditions.push(
      or(eq(stockLots.warehouseId, warehouseId), isNull(stockLots.warehouseId))!,
    );
  }
  return (tx as DbExecutor)
    .select()
    .from(stockLots)
    .where(and(...conditions))
    .orderBy(
      sql`${stockLots.expiryDate} ASC NULLS LAST`,
      asc(stockLots.receivedAt),
      asc(stockLots.createdAt),
      asc(stockLots.id),
    )
    .for('update');
}

export interface LotConsumptionResult {
  allocations: FefoAllocation[];
  allocated: Dec;
  shortage: Dec;
  expiredAvailable: Dec;
  /** تكلفة الكمية المخصّصة بتكلفة لوتاتها (للتتبع، لا تغيّر متوسط التكلفة) */
  allocatedCost: Dec;
}

interface ConsumeParams {
  itemType: LotItemType;
  itemId: string;
  quantity: Dec | string | number;
  warehouseId?: string | null;
  organizationId?: string | null;
  movementId?: string | null;
  referenceType?: string | null;
  referenceId?: string | null;
  createdBy?: string | null;
  allowExpired?: boolean;
  at?: Date;
  notes?: string | null;
}

async function applyOutboundAllocations(
  tx: DbExecutor,
  lots: LotRow[],
  allocations: FefoAllocation[],
  params: ConsumeParams,
  opts: { releaseReserved: boolean },
): Promise<{ allocated: Dec; allocatedCost: Dec }> {
  const byId = new Map(lots.map((lot) => [lot.id, lot]));
  const now = new Date();
  let allocated = 0n;
  let allocatedCost = 0n;
  for (const allocation of allocations) {
    const lot = byId.get(allocation.lotId);
    if (!lot) continue;
    const take = q4(allocation.take);
    if (!gt(take, 0)) continue;
    const nextQty = sub(dec(lot.quantity), take);
    const reserved = dec(lot.reservedQuantity);
    const nextReserved = opts.releaseReserved
      ? sub(reserved, minDec(reserved, take))
      : reserved;
    await (tx as DbExecutor)
      .update(stockLots)
      .set({
        quantity: toFixed(gt(nextQty, 0) ? nextQty : 0n, 4),
        reservedQuantity: toFixed(gt(nextReserved, 0) ? nextReserved : 0n, 4),
        status: gt(nextQty, 0) ? lot.status : 'depleted',
        updatedAt: now,
      })
      .where(eq(stockLots.id, lot.id));
    await (tx as DbExecutor).insert(stockLotAllocations).values({
      id: uuidv4(),
      organizationId: params.organizationId || lot.organizationId || null,
      lotId: lot.id,
      itemType: params.itemType,
      itemId: params.itemId,
      warehouseId: lot.warehouseId,
      quantity: toFixed(take, 4),
      direction: 'out',
      movementId: params.movementId || null,
      referenceType: params.referenceType || null,
      referenceId: params.referenceId || null,
      unitCost: lot.unitCost,
      notes: params.notes || null,
      createdBy: params.createdBy || null,
      createdAt: now,
    });
    allocated = add(allocated, take);
    allocatedCost = add(allocatedCost, mul(take, dec(lot.unitCost)));
  }
  return { allocated, allocatedCost };
}

/**
 * صرف FEFO: يخصّص من أقرب اللوتات انتهاءً (المنتهي مستبعد ما لم
 * allowExpired). لا يرمي عند نقص تغطية اللوتات — يرجع shortage.
 */
export async function consumeLotsFefo(
  tx: DbExecutor,
  params: ConsumeParams,
): Promise<LotConsumptionResult> {
  const wanted = q4(dec(params.quantity));
  if (!gt(wanted, 0)) {
    return { allocations: [], allocated: 0n, shortage: 0n, expiredAvailable: 0n, allocatedCost: 0n };
  }
  const lots = await lockActiveLots(tx, params.itemType, params.itemId, params.warehouseId);
  if (lots.length === 0) {
    return { allocations: [], allocated: 0n, shortage: wanted, expiredAvailable: 0n, allocatedCost: 0n };
  }
  const plan = allocateFefo(lots, wanted, {
    at: params.at,
    allowExpired: params.allowExpired,
    warehouseId: params.warehouseId,
  });
  const { allocated, allocatedCost } = await applyOutboundAllocations(
    tx,
    lots,
    plan.allocations,
    params,
    { releaseReserved: false },
  );
  return {
    allocations: plan.allocations,
    allocated,
    shortage: sub(wanted, allocated),
    expiredAvailable: plan.expiredAvailable,
    allocatedCost,
  };
}

/** حجز FEFO: يرفع reserved_quantity على أقرب اللوتات انتهاءً. */
export async function reserveLotsFefo(
  tx: DbExecutor,
  params: ConsumeParams & { referenceType: string; referenceId: string },
): Promise<LotConsumptionResult> {
  const wanted = q4(dec(params.quantity));
  if (!gt(wanted, 0)) {
    return { allocations: [], allocated: 0n, shortage: 0n, expiredAvailable: 0n, allocatedCost: 0n };
  }
  const lots = await lockActiveLots(tx, params.itemType, params.itemId, params.warehouseId);
  const plan = allocateFefo(lots, wanted, {
    at: params.at,
    allowExpired: params.allowExpired,
    warehouseId: params.warehouseId,
  });
  const byId = new Map(lots.map((lot) => [lot.id, lot]));
  const now = new Date();
  let allocated = 0n;
  for (const allocation of plan.allocations) {
    const lot = byId.get(allocation.lotId);
    if (!lot) continue;
    const take = q4(allocation.take);
    if (!gt(take, 0)) continue;
    await (tx as DbExecutor)
      .update(stockLots)
      .set({
        reservedQuantity: toFixed(add(dec(lot.reservedQuantity), take), 4),
        updatedAt: now,
      })
      .where(eq(stockLots.id, lot.id));
    await (tx as DbExecutor).insert(stockLotAllocations).values({
      id: uuidv4(),
      organizationId: params.organizationId || lot.organizationId || null,
      lotId: lot.id,
      itemType: params.itemType,
      itemId: params.itemId,
      warehouseId: lot.warehouseId,
      quantity: toFixed(take, 4),
      direction: 'reserve',
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      unitCost: lot.unitCost,
      createdBy: params.createdBy || null,
      createdAt: now,
    });
    allocated = add(allocated, take);
  }
  return {
    allocations: plan.allocations,
    allocated,
    shortage: sub(wanted, allocated),
    expiredAvailable: plan.expiredAvailable,
    allocatedCost: 0n,
  };
}

/** صافي المحجوز لكل لوت لمرجع معيّن (حجز − تحرير − صرف من الحجز لاحقاً). */
async function netReservedByLot(
  tx: DbExecutor,
  referenceType: string,
  referenceId: string,
): Promise<Map<string, Dec>> {
  const rows = await (tx as DbExecutor)
    .select()
    .from(stockLotAllocations)
    .where(
      and(
        eq(stockLotAllocations.referenceType, referenceType),
        eq(stockLotAllocations.referenceId, referenceId),
        inArray(stockLotAllocations.direction, ['reserve', 'release']),
      ),
    );
  const net = new Map<string, Dec>();
  for (const row of rows) {
    const signed = row.direction === 'reserve' ? dec(row.quantity) : sub(0n, dec(row.quantity));
    net.set(row.lotId, add(net.get(row.lotId) ?? 0n, signed));
  }
  for (const [lotId, qty] of net) {
    if (!gt(qty, 0)) net.delete(lotId);
  }
  return net;
}

/** تحرير كل حجوزات لوتات مرجع (إلغاء أمر تصنيع مثلاً). يرجع الكمية المحرّرة. */
export async function releaseLotReservations(
  tx: DbExecutor,
  referenceType: string,
  referenceId: string,
  organizationId?: string | null,
): Promise<Dec> {
  const net = await netReservedByLot(tx, referenceType, referenceId);
  if (net.size === 0) return 0n;
  const lots = await (tx as DbExecutor)
    .select()
    .from(stockLots)
    .where(inArray(stockLots.id, [...net.keys()]))
    .for('update');
  const now = new Date();
  let released = 0n;
  for (const lot of lots) {
    const amount = minDec(net.get(lot.id) ?? 0n, dec(lot.reservedQuantity));
    if (!gt(amount, 0)) continue;
    await (tx as DbExecutor)
      .update(stockLots)
      .set({
        reservedQuantity: toFixed(sub(dec(lot.reservedQuantity), amount), 4),
        updatedAt: now,
      })
      .where(eq(stockLots.id, lot.id));
    await (tx as DbExecutor).insert(stockLotAllocations).values({
      id: uuidv4(),
      organizationId: organizationId || lot.organizationId || null,
      lotId: lot.id,
      itemType: lot.itemType,
      itemId: lot.itemId,
      warehouseId: lot.warehouseId,
      quantity: toFixed(amount, 4),
      direction: 'release',
      referenceType,
      referenceId,
      createdAt: now,
    });
    released = add(released, amount);
  }
  return released;
}

/**
 * استهلاك كمية محجوزة: أولاً من اللوتات المحجوزة لهذا المرجع بعينه
 * (تنقص الكمية والمحجوز معاً)، ثم الباقي FEFO من المتاح غير المحجوز.
 * نقص تغطية اللوتات يرجع shortage ولا يرمي (رصيد قديم غير متتبَّع).
 */
export async function consumeReservedLots(
  tx: DbExecutor,
  params: ConsumeParams & { referenceType: string; referenceId: string },
): Promise<LotConsumptionResult> {
  const wanted = q4(dec(params.quantity));
  if (!gt(wanted, 0)) {
    return { allocations: [], allocated: 0n, shortage: 0n, expiredAvailable: 0n, allocatedCost: 0n };
  }
  const net = await netReservedByLot(tx, params.referenceType, params.referenceId);
  let allocated = 0n;
  let allocatedCost = 0n;
  const allocations: FefoAllocation[] = [];

  if (net.size > 0) {
    const reservedLots = await (tx as DbExecutor)
      .select()
      .from(stockLots)
      .where(inArray(stockLots.id, [...net.keys()]))
      .for('update');
    // نفس ترتيب FEFO داخل لوتات الحجز
    const ordered = [...reservedLots].sort((a, b) => {
      const ea = a.expiryDate ?? '9999-12-31';
      const eb = b.expiryDate ?? '9999-12-31';
      return ea === eb ? a.id.localeCompare(b.id) : ea < eb ? -1 : 1;
    });
    for (const lot of ordered) {
      if (!gt(sub(wanted, allocated), 0)) break;
      const take = minDec(
        minDec(net.get(lot.id) ?? 0n, dec(lot.quantity)),
        sub(wanted, allocated),
      );
      if (!gt(take, 0)) continue;
      const applied = await applyOutboundAllocations(
        tx,
        [lot],
        [{
          lotId: lot.id,
          lotNumber: lot.lotNumber,
          warehouseId: lot.warehouseId,
          expiryDate: lot.expiryDate,
          expired: false,
          take,
        }],
        params,
        { releaseReserved: true },
      );
      // إغلاق الحجز في الدفتر حتى لا يُحرَّر مرة ثانية عند الإلغاء
      await (tx as DbExecutor).insert(stockLotAllocations).values({
        id: uuidv4(),
        organizationId: params.organizationId || lot.organizationId || null,
        lotId: lot.id,
        itemType: lot.itemType,
        itemId: lot.itemId,
        warehouseId: lot.warehouseId,
        quantity: toFixed(applied.allocated, 4),
        direction: 'release',
        referenceType: params.referenceType,
        referenceId: params.referenceId,
        notes: 'استهلاك الحجز',
        createdAt: new Date(),
      });
      allocations.push({
        lotId: lot.id,
        lotNumber: lot.lotNumber,
        warehouseId: lot.warehouseId,
        expiryDate: lot.expiryDate,
        expired: false,
        take: applied.allocated,
      });
      allocated = add(allocated, applied.allocated);
      allocatedCost = add(allocatedCost, applied.allocatedCost);
    }
  }

  const remaining = sub(wanted, allocated);
  let expiredAvailable = 0n;
  if (gt(remaining, 0)) {
    const rest = await consumeLotsFefo(tx, { ...params, quantity: remaining });
    allocations.push(...rest.allocations);
    allocated = add(allocated, rest.allocated);
    allocatedCost = add(allocatedCost, rest.allocatedCost);
    expiredAvailable = rest.expiredAvailable;
  }
  return {
    allocations,
    allocated,
    shortage: sub(wanted, allocated),
    expiredAvailable,
    allocatedCost,
  };
}

export interface ListLotsFilters {
  itemType?: LotItemType | null;
  itemId?: string | null;
  warehouseId?: string | null;
  section?: string | null;
  status?: string | null;
  organizationId?: string | null;
  /** فقط لوتات تنتهي خلال N يوم (تشمل المنتهية) */
  expiringWithinDays?: number | null;
  expiredOnly?: boolean;
  includeDepleted?: boolean;
  warnDays?: number;
  limit?: number;
  page?: number;
  at?: Date;
}

/** قائمة اللوتات + تنبيهات الصلاحية — مصدر API /api/inventory/lots. */
export async function listLotsWithAlerts(database: DbExecutor, filters: ListLotsFilters) {
  const at = filters.at ?? new Date();
  const warnDays = filters.warnDays ?? 30;
  const conditions: SQL[] = [];
  if (filters.organizationId) {
    conditions.push(eq(stockLots.organizationId, filters.organizationId));
  }
  if (filters.itemType) conditions.push(eq(stockLots.itemType, filters.itemType));
  if (filters.itemId) conditions.push(eq(stockLots.itemId, filters.itemId));
  if (filters.warehouseId) conditions.push(eq(stockLots.warehouseId, filters.warehouseId));
  if (filters.section) {
    // لوت بلا قسم (عبوات مشتركة/صنف مشترك) يظهر في القسم، ولوت قديم بلا
    // قسم لصنف من قسم آخر لا يظهر — القسم يُشتق من الصنف عند غيابه.
    const sec = filters.section;
    conditions.push(or(
      eq(stockLots.section, sec),
      and(isNull(stockLots.section), or(
        eq(stockLots.itemType, 'packaging'),
        and(eq(stockLots.itemType, 'raw_material'), or(isNull(rawMaterials.section), eq(rawMaterials.section, sec))),
        and(eq(stockLots.itemType, 'product'), or(isNull(products.section), eq(products.section, sec))),
      )),
    )!);
  }
  if (filters.status) conditions.push(eq(stockLots.status, filters.status));
  else if (!filters.includeDepleted) conditions.push(eq(stockLots.status, 'active'));
  if (!filters.includeDepleted) conditions.push(gtSql(stockLots.quantity, '0'));
  const today = toDateOnly(at)!;
  if (filters.expiredOnly) {
    conditions.push(sql`${stockLots.expiryDate} IS NOT NULL AND ${stockLots.expiryDate} < ${today}::date`);
  } else if (filters.expiringWithinDays !== null && filters.expiringWithinDays !== undefined) {
    const until = new Date(at.getTime() + filters.expiringWithinDays * 86_400_000)
      .toISOString()
      .slice(0, 10);
    conditions.push(sql`${stockLots.expiryDate} IS NOT NULL AND ${stockLots.expiryDate} <= ${until}::date`);
  }

  const rows = await (database as DbExecutor)
    .select({
      lot: stockLots,
      warehouseName: warehouses.name,
      rawMaterialName: rawMaterials.name,
      productName: products.name,
      packagingName: packagingItems.name,
    })
    .from(stockLots)
    .leftJoin(warehouses, eq(stockLots.warehouseId, warehouses.id))
    .leftJoin(
      rawMaterials,
      and(eq(stockLots.itemType, 'raw_material'), eq(stockLots.itemId, rawMaterials.id)),
    )
    .leftJoin(
      products,
      and(eq(stockLots.itemType, 'product'), eq(stockLots.itemId, products.id)),
    )
    .leftJoin(
      packagingItems,
      and(eq(stockLots.itemType, 'packaging'), eq(stockLots.itemId, packagingItems.id)),
    )
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(
      sql`${stockLots.expiryDate} ASC NULLS LAST`,
      asc(stockLots.receivedAt),
      asc(stockLots.id),
    );

  const summary = summarizeExpiryAlerts(rows.map((r) => r.lot), at, warnDays);
  const limit = Math.min(Math.max(filters.limit ?? 500, 1), 500);
  const page = Math.max(filters.page ?? 1, 1);
  const pageRows = rows.slice((page - 1) * limit, page * limit);

  return {
    data: pageRows.map((row) => ({
      ...row.lot,
      itemName: row.rawMaterialName ?? row.productName ?? row.packagingName ?? null,
      warehouseName: row.warehouseName ?? null,
      availableQuantity: toFixed(
        sub(dec(row.lot.quantity), dec(row.lot.reservedQuantity)),
        4,
      ),
      daysUntilExpiry: daysUntilExpiry(row.lot, at),
      alertLevel: expiryAlertLevel(row.lot, at, warnDays),
    })),
    summary: {
      expired: { lots: summary.expired.lots, quantity: toFixed(summary.expired.quantity, 4) },
      critical: { lots: summary.critical.lots, quantity: toFixed(summary.critical.quantity, 4) },
      warning: { lots: summary.warning.lots, quantity: toFixed(summary.warning.quantity, 4) },
      noExpiry: { lots: summary.noExpiry.lots, quantity: toFixed(summary.noExpiry.quantity, 4) },
      warnDays,
    },
    pagination: {
      page,
      limit,
      total: rows.length,
      totalPages: Math.max(1, Math.ceil(rows.length / limit)),
    },
  };
}
