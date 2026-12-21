import { isContainerPackagingType } from '@/lib/packaging-types';
/**
 * خدمة التصنيع — تفكيك التركيبة، فحص النواقص، الحجز، الاستهلاك، وإخراج المنتج.
 * كل العمليات داخل معاملة واحدة (transaction) ولا تُنفَّذ مرتين.
 */
import { OPERATING_COST_FIELDS, type OperatingCosts } from './production-costs';
import { eq, and, inArray, desc, sql } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import {
  productionBatches,
  inventoryMovements,
  stockReservations,
  productionConsumption,
  productionPackagingConsumption,
  products,
  formulas,
  formulaVersions,
  formulaIngredients,
  rawMaterials,
  productPackaging,
  packagingItems,
  units,
  warehouseStocks,
  warehouses,
} from '@/db/schema';
import { add, dec, div, mul, sub, toFixed, toNumber, gt, gte, isZero, type Dec } from './decimal';
import { convertQuantity, toUnitMap, UnitConversionError } from './units-server';
import { policyBoolIfSet } from './control-policy-server';
import { firstImage, formatDimensions } from './product-media';
import {
  consumeReservedStock,
  moveStock,
  releaseReservations,
  reserveStock,
  InventoryError,
} from './inventory-service';
import type { DbExecutor } from './server-db';
import { settings } from '@/db/schema';
import { or, isNull } from 'drizzle-orm';
import {
  mergeSelectedPackaging,
  consumptionQuantity,
  productAvgAfterOutput,
  cogsUnitCost,
} from './costing-integrity';
import {
  bulkYield,
  canAdvanceWipStage,
  canCompleteFromStatus,
  consumptionVariance,
  isWipStage,
  normalizeCoaNumber,
  normalizeQualityResult,
  parseActualConsumption,
  qualityGate,
  resumeStatusForWipStage,
  statusForWipStage,
  summarizeVariance,
  wipStageForStatus,
  type ActualConsumptionInput,
  type QualityResult,
  type WipStage,
} from './production-wip';

export type { ActualConsumptionInput, QualityResult, WipStage };

export class ProductionError extends Error {
  status = 400;
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'ProductionError';
    this.details = details;
    // بعض الاستدعاءات تمرّر { status: 404 } كتفاصيل — نرفع الحالة الصحيحة للاستجابة.
    if (details && typeof details === 'object' && 'status' in details) {
      const status = Number((details as { status?: unknown }).status);
      if (Number.isInteger(status) && status >= 400 && status <= 599) this.status = status;
    }
  }
}

/** Manufacturing must update both the item total and the chosen warehouse, or roll back. */
async function moveProductionStock(tx:DbExecutor,params:Parameters<typeof moveStock>[1]) {
  if(!params.warehouseId)throw new ProductionError('حدد مخزن استهلاك الخامات ومخزن استلام المنتج قبل التنفيذ');
  const where=and(eq(warehouseStocks.warehouseId,params.warehouseId),eq(warehouseStocks.itemType,params.itemType),eq(warehouseStocks.itemId,params.itemId));
  const [before]=await tx.select().from(warehouseStocks).where(where).for('update').limit(1);
  const expected=add(dec(before?.quantity),dec(params.delta));
  if(expected<0n)throw new ProductionError('رصيد الصنف في مخزن التصنيع المختار غير كافٍ؛ انقل الكمية إلى المخزن أولًا');
  const moved=await moveStock(tx,params);
  const [after]=await tx.select().from(warehouseStocks).where(where).limit(1);
  if(!after || dec(after.quantity)!==dec(toFixed(expected,4)))throw new ProductionError('تعذر مطابقة حركة المخزن؛ تم التراجع عن عملية التصنيع بالكامل');
  return moved;
}

export interface RequirementLine {
  kind: 'raw_material' | 'packaging';
  percentage?: string;
  id: string;
  name: string;
  pricingGrams?: Dec;
  requiredQty: Dec;
  stockUnitId: string | null;
  /** رمز وحدة المخزون (كجم/لتر/...) لعرضها في الواجهة */
  stockUnitSymbol?: string;
  unitPrice: Dec;
  cost: Dec;
  available: Dec;
  sufficient: boolean;
  optional: boolean;
  /** الكمية المطلوبة بوحدة التركيبة (قبل التحويل) */
  sourceQty: Dec;
  sourceUnitId: string | null;
  /** الفائض = المتاح − المطلوب (صفر إذا كان الصنف ناقصًا) */
  surplusQty: Dec;
  /** رصيد الصنف في كل مستودع — الربط بالمخزن */
  warehouseStocks: Array<{ warehouseId: string; warehouseName: string; quantity: Dec }>;
  /** كود الصنف — يظهر في تقرير النواقص المطبوع */
  code: string | null;
  /** صورة الصنف (المنتج/العبوة) */
  image: string | null;
  /** حجم العبوة ووحدتها (للتعبئة فقط) */
  capacity: Dec;
  capacityUnitSymbol: string;
  /** مادة العبوة وأبعادها */
  material: string | null;
  dimensions: string | null;
}

export interface ComputedPlan {
  productId: string;
  productName: string;
  productImage: string | null;
  formulaId: string;
  formulaVersionId: string;
  formulaName: string;
  remainder?: {quantity:string;unit:string};
  pieceSpec?: {size:string;unitId:string;symbol:string};
  requestedProduction?: {quantity:string; unitId:string; symbol:string};
  pricingUnitGrams?: string;
  plannedQuantity: Dec;
  batchQuantity: Dec;
  baseBatchSize: Dec;
  scale: Dec;
  requirements: RequirementLine[];
  shortages: RequirementLine[];
  rawMaterialsCost: Dec;
  packagingCost: Dec;
  totalCost: Dec;
  unit: string;
  /** أصناف التعبئة المستثناة من هذه الدفعة (أزالها المستخدم) */
  selectedPackagingId?: string | null;
  /** نسبة هالك المعمل المطبقة على خامات الخطة (%) */
  labWastagePercent?: string;
    packagingWarehouseId?: string | null;
  excludedPackagingIds: string[];
  /** تفاصيل العبوات المستثناة — لعرضها وإعادة إرجاعها */
  excludedPackaging: RequirementLine[];
  /** عبوات محجوزة لهذه الدفعة فقط (تُحجز ولا تُستهلك) */
  reservedPackagingIds: string[];
  /** تفاصيل العبوات المحجوزة */
  reservedPackaging: RequirementLine[];
}

export interface BatchPlan extends ComputedPlan {
  batchId: string;
  batchNumber: string;
}

/** حالة المخزون المشتقة من الخطة: جاهز للتصنيع أو ناقص مواد. */
export function derivePlanStatus(plan: Pick<ComputedPlan, 'shortages'>): 'ready' | 'shortage' {
  return plan.shortages.length > 0 ? 'shortage' : 'ready';
}

function localized(name: unknown): string {
  if (!name) return 'بدون اسم';
  if (typeof name === 'string') return name;
  const n = name as { ar?: string; en?: string };
  return n.ar || n.en || 'بدون اسم';
}

async function loadUnits(tx: DbExecutor) {
  const rows = await (tx as DbExecutor).select().from(units);
  return toUnitMap(
    rows.map((u) => ({
      id: u.id,
      symbol: u.symbol,
      type: u.type,
      conversionFactor: u.conversionFactor,
      isBase: u.isBase,
    }))
  );
}

/**
 * يحسب كمية الدفعة بوحدة التركيبة الأساسية.
 * - إذا كان المنتج له حجم عبوة: الكمية المخططة = عدد العبوات، فتُضرب في حجم العبوة.
 * - وإلا: الكمية المخططة بوحدة التركيبة مباشرة.
 */
function computeBatchQuantity(params: {
  planned: Dec;
  packageSize: Dec;
  packageUnitId: string | null;
  formulaUnitId: string | null;
  units: ReturnType<typeof toUnitMap>;
  productDensity?: string | null;
  requireDensity?: boolean;
}): Dec {
  const { planned, packageSize, packageUnitId, formulaUnitId, units, productDensity } = params;
  if (gt(packageSize, 0) && packageUnitId && formulaUnitId) {
    const totalInPackageUnit = mul(planned, packageSize);
    return convertQuantity(totalInPackageUnit, packageUnitId, formulaUnitId, units, productDensity, {
      requireDensity: params.requireDensity !== false,
    });
  }
  return planned;
}

/**
 * يحسب خطة الإنتاج (تفكيك BOM + فحص التوفر + التكلفة) لمنتج وكمية،
 * دون الحاجة إلى أمر تصنيع محفوظ. تُستخدم للمعاينة الفورية قبل الإنشاء،
 * وكذلك لحساب خطة أمر قائم عبر `buildBatchPlan`.
 */
export async function computeProductionPlan(
  tx: DbExecutor,
  params: {
    productId: string;
    plannedQuantity: Dec | string | number;
    quantityUnitId?: string | null;
    pieceSize?: string | null;
    pieceUnitId?: string | null;
    formulaVersionId?: string | null;
    /** أصناف التعبئة المستثناة من هذه الدفعة — يختارها المستخدم ليحذف عبوة */
    selectedPackagingId?: string | null;
    packagingWarehouseId?: string | null;
    excludedPackagingIds?: string[] | null;
    /** عبوات محجوزة لهذه الدفعة فقط — تُحجز عند البدء ولا تُستهلك */
    reservedPackagingIds?: string[] | null;
    /** false عند إكمال الدفعة: الاستهلاك = الجيد + الهالك الفعلي، بلا هالك معمل مخطط فوقه */
    applyLabWastage?: boolean;
  }
): Promise<ComputedPlan> {
  if(params.packagingWarehouseId){
    const [warehouse]=await (tx as DbExecutor).select({id:warehouses.id,isActive:warehouses.isActive}).from(warehouses).where(eq(warehouses.id,params.packagingWarehouseId)).limit(1);
    if(!warehouse?.isActive)throw new ProductionError('مستودع استهلاك العبوات غير موجود أو غير مفعّل');
  }
  const excludedPackagingIds = Array.from(
    new Set((params.excludedPackagingIds ?? []).map((v) => String(v)).filter(Boolean))
  );
  const reservedPackagingIds = Array.from(
    new Set((params.reservedPackagingIds ?? []).map((v) => String(v)).filter(Boolean))
  ).filter((v) => !excludedPackagingIds.includes(v));
  const [product] = await (tx as DbExecutor)
    .select()
    .from(products)
    .where(eq(products.id, params.productId))
    .limit(1);
  if (!product) throw new ProductionError('المنتج غير موجود');

  if (!product.formulaId) {
    throw new ProductionError('هذا المنتج غير مرتبط بتركيبة. اربط المنتج بتركيبة قبل التصنيع.');
  }

  const [formula] = await (tx as DbExecutor)
    .select()
    .from(formulas)
    .where(eq(formulas.id, product.formulaId))
    .limit(1);
  if (!formula) throw new ProductionError('التركيبة المرتبطة بالمنتج غير موجودة');

  const versionId = params.formulaVersionId || product.formulaVersionId || null;
  let version: typeof formulaVersions.$inferSelect | undefined;
  if (versionId) {
    [version] = await (tx as DbExecutor)
      .select()
      .from(formulaVersions)
      .where(and(eq(formulaVersions.id, versionId), eq(formulaVersions.formulaId, formula.id)))
      .limit(1);
    // نسخة محددة صراحةً لكنها لا تتبع تركيبة المنتج — خطأ واضح بدل الرجوع الصامت.
    if (!version && params.formulaVersionId) {
      throw new ProductionError('نسخة التركيبة المختارة لا تتبع تركيبة هذا المنتج');
    }
  }
  if (!version) {
    [version] = await (tx as DbExecutor)
      .select()
      .from(formulaVersions)
      .where(eq(formulaVersions.formulaId, formula.id))
      .orderBy(desc(formulaVersions.version))
      .limit(1);
  }
  if (!version) throw new ProductionError('لا يوجد إصدار محفوظ للتركيبة');

  const unitMap = await loadUnits(tx);
  /* currency_units.requireDensityForConversion: افتراضي المحرك إلزام الكثافة
     (لو المستخدم قفله ⇒ التحويل بين الوزن والحجم يكمل بكثافة الماء بدل الرفض) */
  const requireDensity = (await policyBoolIfSet('currency_units', 'requireDensityForConversion', tx)) !== false;
  /* عبوات التعبئة تُحسب بالقطعة — السعة (مل/جم) سِمة للعبوة لا وحدة قياس الرصيد */
  const pieceUnit =
    unitMap.values().find((u) => u.type === 'piece' && u.isBase) ||
    Array.from(unitMap.values()).find((u) => u.type === 'piece');
  const pieceUnitId = pieceUnit?.id ?? null;
  const hasPieceSpec=params.pieceSize !== undefined && params.pieceSize !== null;
  const pieceSize=hasPieceSpec ? dec(params.pieceSize) : dec(product.packageSize);
  const sizeUnitId=hasPieceSpec ? params.pieceUnitId : product.packageUnitId;
  if(hasPieceSpec && (pieceSize<=0n || !sizeUnitId || !['weight','volume'].includes(unitMap.get(sizeUnitId)?.type ?? ''))) throw new ProductionError('حدد وزن/حجم القطعة ووحدتها');
  let planned = dec(params.plannedQuantity);
  if (planned <= 0n) throw new ProductionError('الكمية المخططة يجب أن تكون أكبر من صفر');

  const baseBatchSize = dec(version.baseBatchSize);
  if (baseBatchSize <= 0n) throw new ProductionError('حجم دفعة التركيبة غير صالح');

  const formulaUnitId = version.batchUnitId || formula.batchUnitId;
  let requestedProduction: ComputedPlan['requestedProduction'];
  let batchQuantity: Dec;
  let remainder: ComputedPlan['remainder'];
  if (params.quantityUnitId) {
    const selectedUnit=unitMap.get(params.quantityUnitId);
    if (!selectedUnit || !['weight','volume'].includes(selectedUnit.type)) throw new ProductionError('اختر وحدة وزن أو حجم صالحة');
    if (!formulaUnitId) throw new ProductionError('حدد وحدة دفعة التركيبة أولًا');
    requestedProduction={quantity:toFixed(planned,6),unitId:params.quantityUnitId,symbol:selectedUnit.symbol};
    batchQuantity=convertQuantity(planned,params.quantityUnitId,formulaUnitId,unitMap,product.density,{requireDensity:true});
    if (gt(pieceSize,0) && sizeUnitId) {
      // Count pieces from the requested amount directly, not a rounded trip through the formula unit.
      const inPackageUnit=convertQuantity(planned,params.quantityUnitId,sizeUnitId,unitMap,product.density,{requireDensity:true});
      planned=hasPieceSpec ? (inPackageUnit/pieceSize)*dec(1) : div(inPackageUnit,pieceSize);
      if(hasPieceSpec) remainder={quantity:toFixed(sub(inPackageUnit,mul(planned,pieceSize)),6),unit:unitMap.get(sizeUnitId)?.symbol || ''};
      if(planned<=0n) throw new ProductionError('حجم الطلبية لا يكفي قطعة كاملة');
    } else { throw new ProductionError('حدد وزن/حجم القطعة لحساب عدد المنتجات'); }
  } else {
    batchQuantity = computeBatchQuantity({planned,packageSize:pieceSize,packageUnitId:sizeUnitId ?? null,formulaUnitId,units:unitMap,productDensity:product.density,requireDensity});
  }
  const scale = div(batchQuantity, baseBatchSize);

  const ingredientRows = await (tx as DbExecutor)
    .select()
    .from(formulaIngredients)
    .where(eq(formulaIngredients.formulaVersionId, version.id));

  const materialIds = Array.from(new Set(ingredientRows.map((r) => r.rawMaterialId)));
  const materialRows = materialIds.length
    ? await (tx as DbExecutor).select().from(rawMaterials).where(inArray(rawMaterials.id, materialIds))
    : [];
  const materialMap = new Map(materialRows.map((m) => [m.id, m]));

  // Lab wastage % (formula-pricing snapshot) inflates planned raw-material
  // requirements so quoted cost and production plan agree. Completion passes
  // applyLabWastage:false and consumes actual+wastage instead (no double count).
  let labWastagePercent = dec(0);
  if (params.applyLabWastage !== false) {
    const snapRows = await (tx as DbExecutor)
      .select({ value: settings.value, organizationId: settings.organizationId })
      .from(settings)
      .where(and(eq(settings.key, `formula-pricing:${formula.id}`),
        product.organizationId
          ? or(eq(settings.organizationId, product.organizationId), isNull(settings.organizationId))
          : isNull(settings.organizationId)));
    const snap = (snapRows.find((r) => r.organizationId === product.organizationId) ?? snapRows[0])?.value as
      | { pricing?: { wastagePercent?: unknown }; wastagePercent?: unknown }
      | undefined;
    const pct = dec(String(snap?.pricing?.wastagePercent ?? snap?.wastagePercent ?? '0'));
    if (gt(pct, 0) && pct <= dec(100)) labWastagePercent = pct;
  }
  const labWasteFactor = add(dec(1), div(labWastagePercent, dec(100)));

  const requirements: RequirementLine[] = [];
  /** العبوات المستبعدة — تُحسب تفاصيلها لعرضها وإعادة إرجاعها */
  const excludedPackaging: RequirementLine[] = [];
  /** العبوات المحجوزة لهذه الدفعة فقط — تُحجز ولا تُستهلك */
  const reservedPackaging: RequirementLine[] = [];

  for (const ing of ingredientRows) {
    const material = materialMap.get(ing.rawMaterialId);
    if (!material) continue;

    const sourceQty = mul(mul(dec(ing.quantity), scale), labWasteFactor);
    const stockUnitId = material.unitId || ing.unitId;
    let requiredQty = sourceQty;
    try {
      requiredQty = convertQuantity(
        sourceQty,
        ing.unitId || stockUnitId,
        stockUnitId,
        unitMap,
        material.density,
        { requireDensity }
      );
    } catch (error) {
      if (error instanceof UnitConversionError) {
        throw new ProductionError(
          `تعذر تحويل وحدة «${localized(material.name)}»: ${error.message}`,
          { itemId: material.id }
        );
      }
      throw error;
    }

    const available = sub(dec(material.currentQuantity), dec(material.reservedQuantity));
    // G3: التكلفة بمتوسط التكلفة المرجّح إن توفر، وإلا سعر السوق — يوحد أساس التكلفة مع GRN.
    const avgCost = dec((material as { avgCost?: string | null }).avgCost ?? '0');
    const unitPrice = gt(avgCost, 0n) ? avgCost : dec(material.currentPrice);
    const cost = mul(requiredQty, unitPrice);
    // Pricing summary needs true mass, never assume a litre weighs a kilogram.
    let pricingGrams:Dec|undefined;
    const weightUnit=Array.from(unitMap.values()).find(unit=>unit.type==='weight');
    if(stockUnitId&&weightUnit){
      try{pricingGrams=mul(mul(convertQuantity(requiredQty,stockUnitId,weightUnit.id,unitMap,material.density,{requireDensity:true}),dec(weightUnit.conversionFactor||'1')),dec(1000));}
      catch(error){if(!(error instanceof UnitConversionError))throw error;}
    }

    requirements.push({
      pricingGrams,
      kind: 'raw_material',
      id: material.id,
      name: localized(material.name),
      requiredQty,
      stockUnitId,
      stockUnitSymbol: stockUnitId ? unitMap.get(stockUnitId)?.symbol || '' : '',
      unitPrice,
      cost,
      available,
      sufficient: !gt(requiredQty, available),
      optional: Boolean(ing.isOptional),
      percentage: String(ing.percentage),
      sourceQty,
      sourceUnitId: ing.unitId || stockUnitId,
      surplusQty: gt(available, requiredQty) ? sub(available, requiredQty) : 0n,
      warehouseStocks: [],
      code: material.code ?? null,
      image: firstImage((material as { images?: string[] | null }).images),
      capacity: 0n,
      capacityUnitSymbol: '',
      material: null,
      dimensions: null,
    });
  }

  // التعبئة المرتبطة بالمنتج (مع استثناء ما حذفه المستخدم)
  let packagingRows: {packagingItemId:string;quantity:string}[] = await (tx as DbExecutor)
    .select()
    .from(productPackaging)
    .where(eq(productPackaging.productId, product.id));

  if(params.selectedPackagingId){
    const [selectedPackage]=await (tx as DbExecutor).select().from(packagingItems).where(eq(packagingItems.id,params.selectedPackagingId));
    if(!selectedPackage || !selectedPackage.isActive || !isContainerPackagingType(selectedPackage.type))throw new ProductionError('العبوة المختارة غير موجودة أو غير نشطة');
    // Selected container joins the full packaging BOM; it never replaces it
    // (cap/pump/label/carton linked to the product are still consumed+costed).
    packagingRows=mergeSelectedPackaging(packagingRows, selectedPackage.id);
  }

  if (packagingRows.length > 0) {
    const pkgIds = packagingRows.map((p) => p.packagingItemId);
    const pkgItems = await (tx as DbExecutor)
      .select()
      .from(packagingItems)
      .where(inArray(packagingItems.id, pkgIds));
    const pkgMap = new Map(pkgItems.map((p) => [p.id, p]));

    for (const link of packagingRows) {
      const item = pkgMap.get(link.packagingItemId);
      if (!item) continue;
      const packageRequirement=mul(planned,dec(link.quantity));
      const wholePiece=dec(1);
      // Packaging stock is counted in indivisible pieces, not volume fractions.
      const requiredQty=packageRequirement>0n ? ((packageRequirement+wholePiece-1n)/wholePiece)*wholePiece : packageRequirement;
      const available = sub(dec(item.currentQuantity), dec(item.reservedQuantity));
      const avgCost = dec((item as { avgCost?: string | null }).avgCost ?? '0');
      const unitPrice = gt(avgCost, 0n) ? avgCost : dec(item.currentPrice);
      const pkgUnitId = item.capacityUnitId;
      const line: RequirementLine = {
        kind: 'packaging',
        id: item.id,
        name: localized(item.name),
        requiredQty,
        stockUnitId: pieceUnitId,
        stockUnitSymbol: pieceUnit?.symbol || '',
        unitPrice,
        cost: mul(requiredQty, unitPrice),
        available,
        sufficient: !gt(requiredQty, available),
        optional: false,
        sourceQty: requiredQty,
        sourceUnitId: pieceUnitId,
        surplusQty: gt(available, requiredQty) ? sub(available, requiredQty) : 0n,
        warehouseStocks: [],
        code: item.code ?? null,
        image: firstImage((item as { images?: string[] | null }).images),
        capacity: dec(item.capacity),
        capacityUnitSymbol: pkgUnitId ? unitMap.get(pkgUnitId)?.symbol || '' : '',
        material: item.material ?? null,
        dimensions: formatDimensions((item as { dimensions?: unknown }).dimensions) || null,
      };
      /* ثلاث حالات للعبوة: مستخدمة · محجوزة لهذه الدفعة · مستبعدة */
      if (excludedPackagingIds.includes(link.packagingItemId)) excludedPackaging.push(line);
      else if (reservedPackagingIds.includes(link.packagingItemId)) reservedPackaging.push(line);
      else requirements.push(line);
    }
  }

  /* الربط بالمخزن: رصيد كل صنف في كل مستودع */
  const requiredItemIds = Array.from(new Set(requirements.map((r) => r.id)));
  if (requiredItemIds.length > 0) {
    const stockRows = await (tx as DbExecutor)
      .select({
        itemId: warehouseStocks.itemId,
        quantity: warehouseStocks.quantity,
        warehouseId: warehouseStocks.warehouseId,
        warehouseName: warehouses.name,
      })
      .from(warehouseStocks)
      .leftJoin(warehouses, eq(warehouseStocks.warehouseId, warehouses.id))
      .where(inArray(warehouseStocks.itemId, requiredItemIds));

    const byItem = new Map<string, Array<{ warehouseId: string; warehouseName: string; quantity: Dec }>>();
    for (const row of stockRows) {
      const list = byItem.get(row.itemId) || [];
      list.push({
        warehouseId: row.warehouseId,
        warehouseName: localized(row.warehouseName),
        quantity: dec(row.quantity),
      });
      byItem.set(row.itemId, list);
    }
    for (const line of requirements) {
      line.warehouseStocks = (byItem.get(line.id) || []).sort((a, b) =>
        b.quantity > a.quantity ? 1 : b.quantity < a.quantity ? -1 : 0
      );
      if(line.kind==='packaging'&&params.packagingWarehouseId){
        const stock=line.warehouseStocks.find(row=>row.warehouseId===params.packagingWarehouseId)?.quantity ?? 0n;
        line.available=stock<line.available?stock:line.available;
        line.sufficient=gte(line.available,line.requiredQty);
        line.surplusQty=gt(line.available,line.requiredQty)?sub(line.available,line.requiredQty):0n;
      }
    }
  }

  const rawMaterialsCost = requirements
    .filter((r) => r.kind === 'raw_material')
    .reduce<bigint>((s, r) => s + r.cost, 0n);
  const packagingCost = requirements
    .filter((r) => r.kind === 'packaging')
    .reduce<bigint>((s, r) => s + r.cost, 0n);
  const shortages = requirements.filter((r) => !r.optional && !r.sufficient);

  const formulaUnit = version.batchUnitId || formula.batchUnitId;
  const unitSymbol = formulaUnit ? unitMap.get(formulaUnit)?.symbol || '' : '';

  return {
    productId: product.id,
    productName: localized(product.name),
    productImage: firstImage((product as { images?: string[] | null }).images),
    formulaId: formula.id,
    formulaVersionId: version.id,
    formulaName: localized(formula.name),
    remainder,
    pieceSpec:hasPieceSpec && sizeUnitId ? {size:toFixed(pieceSize,6),unitId:sizeUnitId,symbol:unitMap.get(sizeUnitId)?.symbol || ''} : undefined,
    requestedProduction,
    plannedQuantity: planned,
    batchQuantity,
    baseBatchSize,
    scale,
    requirements,
    shortages,
    rawMaterialsCost,
    packagingCost,
    totalCost: add(rawMaterialsCost, packagingCost),
    unit: unitSymbol,
    pricingUnitGrams:sizeUnitId&&unitMap.get(sizeUnitId)?.type==='weight' ? toFixed(mul(dec(unitMap.get(sizeUnitId)?.conversionFactor||'1'),dec(1000)),9) : sizeUnitId&&unitMap.get(sizeUnitId)?.type==='volume'&&dec(product.density)>0n ? toFixed(mul(mul(dec(unitMap.get(sizeUnitId)?.conversionFactor||'1'),dec(product.density)),dec(1000)),9) : '0',
    selectedPackagingId:params.selectedPackagingId || null,
    labWastagePercent:toFixed(labWastagePercent,4),
    packagingWarehouseId:params.packagingWarehouseId || null,
    excludedPackagingIds,
    excludedPackaging,
    reservedPackagingIds,
    reservedPackaging,
  };
}

export async function buildBatchPlan(
  tx: DbExecutor,
  batchId: string,
  overrideQuantity?: Dec | string | number,
  options?: { applyLabWastage?: boolean }
): Promise<BatchPlan> {
  const [batch] = await (tx as DbExecutor)
    .select()
    .from(productionBatches)
    .where(eq(productionBatches.id, batchId))
    .limit(1);
  if (!batch) throw new ProductionError('أمر التصنيع غير موجود', { status: 404 });

  /* العبوات المستثناة والمحجوزة محفوظة مع الأمر — تُطبَّق في كل إعادة حساب للخطة */
  const snapshot = (batch.formulaSnapshot ?? null) as {
    selectedPackagingId?: string | null;
    packagingWarehouseId?: string | null;
    excludedPackagingIds?: unknown;
    reservedPackagingIds?: unknown;
    pieceSpec?: ComputedPlan['pieceSpec'];
  } | null;
  const excludedPackagingIds = Array.isArray(snapshot?.excludedPackagingIds)
    ? (snapshot.excludedPackagingIds as unknown[]).map((v) => String(v)).filter(Boolean)
    : [];
  const reservedPackagingIds = Array.isArray(snapshot?.reservedPackagingIds)
    ? (snapshot.reservedPackagingIds as unknown[]).map((v) => String(v)).filter(Boolean)
    : [];

  const plan = await computeProductionPlan(tx, {
    productId: batch.productId,
    plannedQuantity: overrideQuantity ?? batch.plannedQuantity,
    pieceSize:snapshot?.pieceSpec?.size,
    pieceUnitId:snapshot?.pieceSpec?.unitId,
    formulaVersionId: batch.formulaVersionId,
    selectedPackagingId:snapshot?.selectedPackagingId,
    packagingWarehouseId:snapshot?.packagingWarehouseId,
    excludedPackagingIds,
    reservedPackagingIds,
    applyLabWastage: options?.applyLabWastage,
  });

  return { ...plan, ...((batch.formulaSnapshot as Record<string,unknown> | null)?.requestedProduction ? {requestedProduction:(batch.formulaSnapshot as unknown as {requestedProduction:NonNullable<ComputedPlan['requestedProduction']>}).requestedProduction}:{}), batchId: batch.id, batchNumber: batch.batchNumber };
}

/** معاينة خطة الإنتاج قبل إنشاء أمر التصنيع — لا تحفظ أي بيانات. */
export async function previewBatchPlan(
  tx: DbExecutor,
  params: {
    productId: string;
    plannedQuantity: Dec | string | number;
    quantityUnitId?: string | null;
    pieceSize?: string | null;
    pieceUnitId?: string | null;
    formulaVersionId?: string | null;
    selectedPackagingId?: string | null;
    packagingWarehouseId?: string | null;
    excludedPackagingIds?: string[] | null;
    /** عبوات محجوزة لهذه الدفعة فقط — تُحجز ولا تُستهلك */
    reservedPackagingIds?: string[] | null;
  }
): Promise<ComputedPlan> {
  return computeProductionPlan(tx, params);
}

export function serializePlan(plan: ComputedPlan) {
  return {
    remainder:plan.remainder,
    pieceSpec:plan.pieceSpec,
    requestedProduction: plan.requestedProduction,
    pricingUnitGrams:plan.pricingUnitGrams,
    formulaId: plan.formulaId,
    formulaVersionId: plan.formulaVersionId,
    formulaName: plan.formulaName,
    productId: plan.productId,
    productName: plan.productName,
    baseBatchSize: toFixed(plan.baseBatchSize, 6),
    batchQuantity: toFixed(plan.batchQuantity, 6),
    scale: toFixed(plan.scale, 6),
    unit: plan.unit,
    /** العبوات المستثناة — تُحفظ مع الأمر فتُطبَّق في كل إعادة حساب */
    selectedPackagingId:plan.selectedPackagingId,
    labWastagePercent:plan.labWastagePercent ?? '0',
    packagingWarehouseId:plan.packagingWarehouseId,
    excludedPackagingIds: plan.excludedPackagingIds,
    /** العبوات المحجوزة — تُحفظ مع الأمر فتُطبَّق في كل إعادة حساب */
    reservedPackagingIds: plan.reservedPackagingIds,
    computedAt: new Date().toISOString(),
    requirements: plan.requirements.map((r) => ({
      kind: r.kind,
      id: r.id,
      name: r.name,
      pricingGrams:r.pricingGrams===undefined?null:toFixed(r.pricingGrams,6),
      requiredQty: toFixed(r.requiredQty, 6),
      available: toFixed(r.available, 6),
      surplusQty: toFixed(r.surplusQty, 6),
      unitPrice: toFixed(r.unitPrice, 6),
      cost: toFixed(r.cost, 6),
      optional: r.optional,
      sufficient: r.sufficient,
      unit: r.stockUnitSymbol || '',
      code: r.code,
      image: r.image,
      capacity: toFixed(r.capacity, 4),
      capacityUnit: r.capacityUnitSymbol,
      material: r.material,
      dimensions: r.dimensions,
      warehouseStocks: r.warehouseStocks.map((w) => ({
        warehouseId: w.warehouseId,
        warehouseName: w.warehouseName,
        quantity: toFixed(w.quantity, 4),
      })),
    })),
  };
}

/** يحوّل خطة الإنتاج إلى استجابة API كاملة (للمعاينة وعرض النواقص). */
export function serializePlanResponse(plan: ComputedPlan) {
  return {
    productId: plan.productId,
    productName: plan.productName,
    productImage: plan.productImage,
    remainder:plan.remainder,
    pieceSpec:plan.pieceSpec,
    requestedProduction: plan.requestedProduction,
    pricingUnitGrams:plan.pricingUnitGrams,
    formulaId: plan.formulaId,
    formulaVersionId: plan.formulaVersionId,
    formulaName: plan.formulaName,
    plannedQuantity: toFixed(plan.plannedQuantity, 4),
    batchQuantity: toFixed(plan.batchQuantity, 6),
    baseBatchSize: toFixed(plan.baseBatchSize, 6),
    scale: toFixed(plan.scale, 6),
    unit: plan.unit,
    status: derivePlanStatus(plan),
    rawMaterialsCost: toFixed(plan.rawMaterialsCost, 4),
    packagingCost: toFixed(plan.packagingCost, 4),
    totalCost: toFixed(plan.totalCost, 4),
    selectedPackagingId:plan.selectedPackagingId,
    packagingWarehouseId:plan.packagingWarehouseId,
    excludedPackagingIds: plan.excludedPackagingIds,
    reservedPackagingIds: plan.reservedPackagingIds,
    /** العبوات المستبعدة — تظهر في الواجهة بخيار الإرجاع */
    excludedPackaging: plan.excludedPackaging.map((r) => ({
      kind: r.kind,
      id: r.id,
      name: r.name,
      code: r.code,
      image: r.image,
      percentage: r.percentage,
      pricingGrams:r.pricingGrams===undefined?null:toFixed(r.pricingGrams,6),
      requiredQty: toFixed(r.requiredQty, 6),
      available: toFixed(r.available, 6),
      surplusQty: toFixed(r.surplusQty, 6),
      unitPrice: toFixed(r.unitPrice, 6),
      cost: toFixed(r.cost, 6),
      sufficient: r.sufficient,
      optional: r.optional,
      unit: r.stockUnitSymbol || '',
      capacity: toFixed(r.capacity, 4),
      capacityUnit: r.capacityUnitSymbol,
      material: r.material,
      dimensions: r.dimensions,
      warehouseStocks: r.warehouseStocks.map((w) => ({
        warehouseId: w.warehouseId,
        warehouseName: w.warehouseName,
        quantity: toFixed(w.quantity, 4),
      })),
    })),
    /** العبوات المحجوزة لهذه الدفعة — تظهر في الواجهة */
    reservedPackaging: plan.reservedPackaging.map((r) => ({
      kind: r.kind,
      id: r.id,
      name: r.name,
      code: r.code,
      image: r.image,
      percentage: r.percentage,
      pricingGrams:r.pricingGrams===undefined?null:toFixed(r.pricingGrams,6),
      requiredQty: toFixed(r.requiredQty, 6),
      available: toFixed(r.available, 6),
      surplusQty: toFixed(r.surplusQty, 6),
      unitPrice: toFixed(r.unitPrice, 6),
      cost: toFixed(r.cost, 6),
      sufficient: r.sufficient,
      optional: r.optional,
      unit: r.stockUnitSymbol || '',
      capacity: toFixed(r.capacity, 4),
      capacityUnit: r.capacityUnitSymbol,
      material: r.material,
      dimensions: r.dimensions,
      warehouseStocks: r.warehouseStocks.map((w) => ({
        warehouseId: w.warehouseId,
        warehouseName: w.warehouseName,
        quantity: toFixed(w.quantity, 4),
      })),
    })),
    requirements: plan.requirements.map((r) => ({
      kind: r.kind,
      id: r.id,
      name: r.name,
      code: r.code,
      image: r.image,
      percentage: r.percentage,
      pricingGrams:r.pricingGrams===undefined?null:toFixed(r.pricingGrams,6),
      requiredQty: toFixed(r.requiredQty, 6),
      available: toFixed(r.available, 6),
      surplusQty: toFixed(r.surplusQty, 6),
      unitPrice: toFixed(r.unitPrice, 6),
      cost: toFixed(r.cost, 6),
      sufficient: r.sufficient,
      optional: r.optional,
      unit: r.stockUnitSymbol || '',
      capacity: toFixed(r.capacity, 4),
      capacityUnit: r.capacityUnitSymbol,
      material: r.material,
      dimensions: r.dimensions,
      warehouseStocks: r.warehouseStocks.map((w) => ({
        warehouseId: w.warehouseId,
        warehouseName: w.warehouseName,
        quantity: toFixed(w.quantity, 4),
      })),
    })),
    shortages: plan.shortages.map((s) => ({
      kind: s.kind,
      id: s.id,
      name: s.name,
      code: s.code,
      image: s.image,
      requiredQty: toFixed(s.requiredQty, 6),
      available: toFixed(s.available, 6),
      shortageQty: toFixed(sub(s.requiredQty, s.available), 6),
      surplusQty: toFixed(s.surplusQty, 6),
      unitPrice: toFixed(s.unitPrice, 6),
      cost: toFixed(s.cost, 6),
      unit: s.stockUnitSymbol || '',
      warehouseStocks: s.warehouseStocks.map((w) => ({
        warehouseId: w.warehouseId,
        warehouseName: w.warehouseName,
        quantity: toFixed(w.quantity, 4),
      })),
    })),
    /** الفائض: أصناف متوفرة أكثر من المطلوب */
    surpluses: plan.requirements
      .filter((r) => gt(r.surplusQty, 0n))
      .map((r) => ({
        kind: r.kind,
        id: r.id,
        name: r.name,
        code: r.code,
        percentage: r.percentage,
      pricingGrams:r.pricingGrams===undefined?null:toFixed(r.pricingGrams,6),
      requiredQty: toFixed(r.requiredQty, 6),
        available: toFixed(r.available, 6),
        surplusQty: toFixed(r.surplusQty, 6),
        unit: r.stockUnitSymbol || '',
      })),
  };
}

export async function validateProductionPieceSpec(tx:DbExecutor,plan:ComputedPlan) {
  if(plan.pieceSpec) {
    const [target]=await tx.select().from(products).where(eq(products.id,plan.productId)).limit(1);
    if(!target?.packageUnitId || dec(target.packageSize)<=0n) throw new ProductionError('سجّل وزن/حجم القطعة في بطاقة المنتج أولًا لحماية رصيد المخزن والكاشير');
    const unitMap=await loadUnits(tx);
    const sizeInProductUnit=convertQuantity(dec(plan.pieceSpec.size),plan.pieceSpec.unitId,target.packageUnitId,unitMap,target.density,{requireDensity:true});
    if(sizeInProductUnit!==dec(target.packageSize)) throw new ProductionError('حجم القطعة مختلف عن بطاقة المنتج؛ أنشئ صنف منتج مستقل لهذا الحجم حتى لا تختلط أحجام مختلفة في رصيد واحد');
  }
}

export interface CreateBatchParams {
  section: string;
  productId: string;
  plannedQuantity: Dec | string | number;
  quantityUnitId?: string | null;
  pieceSize?: string | null;
  pieceUnitId?: string | null;
  operatingCosts?: Partial<OperatingCosts>;
  formulaVersionId?: string | null;
  /** أصناف التعبئة المستثناة من هذه الدفعة — يحذفها المستخدم من الخطة */
  selectedPackagingId?: string | null;
    packagingWarehouseId?: string | null;
  excludedPackagingIds?: string[] | null;
  /** عبوات محجوزة لهذه الدفعة فقط — تُحجز ولا تُستهلك */
  reservedPackagingIds?: string[] | null;
  plannedStartDate?: Date | null;
  plannedEndDate?: Date | null;
  notes?: string | null;
  organizationId?: string | null;
  createdBy?: string | null;
  batchNumber: string;
  /** مستودع استهلاك الخامات (اختياري — الافتراضي: المستودع الافتراضي) */
  consumptionWarehouseId?: string | null;
  /** مستودع استلام المنتج النهائي (اختياري — الافتراضي: المستودع الافتراضي) */
  outputWarehouseId?: string | null;
}

/**
 * ينشئ أمر تصنيع جديداً: يحسب خطة BOM، يحفظها كلقطة `formulaSnapshot`،
 * ويضبط الحالة على «جاهز» أو «ناقص مواد» حسب توفر المخزون لحظة الإنشاء.
 */
export async function createBatch(tx: DbExecutor, params: CreateBatchParams) {
  const planned = dec(params.plannedQuantity);
  if (planned <= 0n) throw new ProductionError('الكمية المخططة يجب أن تكون أكبر من صفر');

  const plan = await computeProductionPlan(tx, {
    productId: params.productId,
    plannedQuantity: planned,
    quantityUnitId:params.quantityUnitId,
    pieceSize:params.pieceSize,
    pieceUnitId:params.pieceUnitId,
    formulaVersionId: params.formulaVersionId ?? null,
    selectedPackagingId:params.selectedPackagingId,
    packagingWarehouseId:params.packagingWarehouseId,
    excludedPackagingIds: params.excludedPackagingIds ?? null,
    reservedPackagingIds: params.reservedPackagingIds ?? null,
  });

  await validateProductionPieceSpec(tx,plan);

  const operatingPatch = Object.fromEntries(OPERATING_COST_FIELDS.map(([key])=>{
    const value=dec(params.operatingCosts?.[key] ?? '0');
    if(value<0n) throw new ProductionError('تكاليف التشغيل لا يمكن أن تكون سالبة');
    return [key,toFixed(value,4)];
  }));
  const estimatedTotal=OPERATING_COST_FIELDS.reduce((sum,[key])=>add(sum,dec(operatingPatch[key])),plan.totalCost);
  const status = derivePlanStatus(plan);
  const now = new Date();

  const consumptionWarehouseId = params.consumptionWarehouseId?.trim() || null;
  const outputWarehouseId = params.outputWarehouseId?.trim() || null;
  for (const whId of [consumptionWarehouseId, outputWarehouseId]) {
    if (!whId) continue;
    const [wh] = await (tx as DbExecutor)
      .select({ id: warehouses.id, isActive: warehouses.isActive })
      .from(warehouses)
      .where(eq(warehouses.id, whId))
      .limit(1);
    if (!wh) throw new ProductionError('المستودع المحدد غير موجود', { status: 404 });
    if (!wh.isActive) throw new ProductionError('المستودع المحدد غير مفعّل');
  }

  const [batch] = await (tx as DbExecutor)
    .insert(productionBatches)
    .values({
      id: uuidv4(),
      organizationId: params.organizationId ?? null,
      section: params.section,
      batchNumber: params.batchNumber,
      productId: params.productId,
      formulaVersionId: plan.formulaVersionId,
      plannedQuantity: toFixed(plan.plannedQuantity, 4),
      status,
      formulaSnapshot: serializePlan(plan),
      rawMaterialsCost: toFixed(plan.rawMaterialsCost, 4),
      packagingCost: toFixed(plan.packagingCost, 4),
      ...operatingPatch,
      totalCost: toFixed(estimatedTotal, 4),
      costPerUnit:toFixed(div(estimatedTotal,plan.plannedQuantity),4),
      plannedStartDate: params.plannedStartDate ?? undefined,
      plannedEndDate: params.plannedEndDate ?? undefined,
      consumptionWarehouseId,
      outputWarehouseId,
      notes: params.notes ?? undefined,
      createdBy: params.createdBy ?? null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return {
    batch,
    plan: { ...plan, batchId: batch.id, batchNumber: batch.batchNumber } as BatchPlan,
    status,
  };
}

/** يبدأ التصنيع: يفحص النواقص ثم يحجز كل المكونات */
export async function startBatch(tx: DbExecutor, batchId: string, packagingDeclaration?: { confirmed: boolean; note: string }) {
  const [batch] = await (tx as DbExecutor)
    .select()
    .from(productionBatches)
    .where(eq(productionBatches.id, batchId))
    .for('update')
    .limit(1);
  if (!batch) throw new ProductionError('أمر التصنيع غير موجود', { status: 404 });
  if (batch.status === 'completed') throw new ProductionError('أمر التصنيع مكتمل بالفعل');
  if (batch.status === 'cancelled') throw new ProductionError('أمر التصنيع ملغي');
  if (batch.reservationStatus === 'reserved') {
    return { alreadyReserved: true, plan: await buildBatchPlan(tx, batchId) };
  }

  const plan = await buildBatchPlan(tx, batchId);
  if(!batch.consumptionWarehouseId || !batch.outputWarehouseId)throw new ProductionError('حدد مخزن استهلاك الخامات ومخزن استلام المنتج قبل بدء التصنيع');
  for(const line of plan.requirements) {
    if(line.optional && !line.sufficient)continue;
    const [stock]=await tx.select().from(warehouseStocks).where(and(eq(warehouseStocks.warehouseId,line.kind==='packaging'?(plan.packagingWarehouseId||batch.consumptionWarehouseId):batch.consumptionWarehouseId),eq(warehouseStocks.itemType,line.kind),eq(warehouseStocks.itemId,line.id))).for('update').limit(1);
    if(dec(stock?.quantity)<line.requiredQty)throw new ProductionError(`رصيد «${line.name}» في مخزن التصنيع المختار غير كافٍ؛ سجّل التوريد أو التحويل المخزني أولًا`);
  }
  const packagingShortages = plan.shortages.filter(line => line.kind === 'packaging');
  const acknowledged = packagingDeclaration?.confirmed === true && packagingDeclaration.note.trim().length >= 5;
  if (packagingDeclaration?.confirmed && !acknowledged) throw new ProductionError('اكتب سبب الإقرار بتوفر العبوات (خمسة أحرف على الأقل)');
  const blockingShortages = plan.shortages;
  if (blockingShortages.length > 0) {
    throw new ProductionError('لا يمكن بدء التصنيع — توجد نواقص في المخزون', {
      shortages: blockingShortages.map((s) => ({
        id: s.id,
        kind: s.kind,
        name: s.name,
        required: toFixed(s.requiredQty, 4),
        available: toFixed(s.available, 4),
        shortage: toFixed(sub(s.requiredQty, s.available), 4),
      })),
    });
  }

  for (const line of plan.requirements) {
    if (line.optional && !line.sufficient) continue;
    if (acknowledged && line.kind === 'packaging' && !line.sufficient) continue;
    await reserveStock(tx, {
      itemType: line.kind,
      itemId: line.id,
      quantity: line.requiredQty,
      referenceType: 'production_batch',
      referenceId: batchId,
      organizationId: batch.organizationId,
      /* حجز اللوتات FEFO من مخزن الاستهلاك نفسه لا من كل المستودعات */
      warehouseId: line.kind==='packaging'?(plan.packagingWarehouseId||batch.consumptionWarehouseId):batch.consumptionWarehouseId,
    });
  }

  /* العبوات المحجوزة لهذه الدفعة فقط — تُحجز فلا يأخذها أمر آخر، ولا تُستهلك */
  for (const line of plan.reservedPackaging) {
    if (acknowledged && !line.sufficient) continue;
    await reserveStock(tx, {
      itemType: 'packaging',
      itemId: line.id,
      quantity: line.requiredQty,
      referenceType: 'production_batch',
      referenceId: batchId,
      organizationId: batch.organizationId,
      warehouseId: plan.packagingWarehouseId||batch.consumptionWarehouseId,
    });
  }

  const now = new Date();
  const [updated] = await (tx as DbExecutor)
    .update(productionBatches)
    .set({
      status: 'in_progress',
      reservationStatus: 'reserved',
      /* بدء التصنيع يفتح مرحلة الخلطة تحت التشغيل (WIP) ما لم تكن متقدمة */
      wipStage: isWipStage(batch.wipStage) && batch.wipStage !== 'finished' ? batch.wipStage : 'bulk',
      formulaVersionId: plan.formulaVersionId,
      actualStartDate: batch.actualStartDate || now,
      formulaSnapshot: {
        ...serializePlan(plan),
        ...(acknowledged && packagingShortages.length > 0 ? { packagingDeclaration: {
          confirmed: true, note: packagingDeclaration!.note.trim(), at: new Date().toISOString(),
          items: packagingShortages.map(line=>({id:line.id,name:line.name,required:toFixed(line.requiredQty,6),available:toFixed(line.available,6)})),
          pendingInventoryReceipt: true,
        }} : {}),
      },
      rawMaterialsCost: toFixed(plan.rawMaterialsCost, 4),
      packagingCost: toFixed(plan.packagingCost, 4),
      totalCost: toFixed(plan.totalCost, 4),
      updatedAt: now,
    })
    .where(eq(productionBatches.id, batchId))
    .returning();

  return { alreadyReserved: false, plan, batch: updated };
}

/** رقم COA واحد لدفعة واحدة داخل المنظمة — تكراره يخلط شهادات دفعتين. */
export async function assertCoaNumberAvailable(
  tx: DbExecutor,
  batchId: string,
  organizationId: string | null | undefined,
  coaNumber: string
) {
  const rows = await (tx as DbExecutor)
    .select({ id: productionBatches.id, batchNumber: productionBatches.batchNumber, organizationId: productionBatches.organizationId, coaNumber: productionBatches.coaNumber })
    .from(productionBatches)
    .where(sql`lower(trim(${productionBatches.coaNumber})) = ${coaNumber.toLowerCase()}`)
    .limit(20);
  const clash = rows.find(
    (row) =>
      row.id !== batchId &&
      (row.organizationId ?? null) === (organizationId ?? null) &&
      String(row.coaNumber ?? '').trim().toLowerCase() === coaNumber.toLowerCase()
  );
  if (clash) {
    throw new ProductionError(`رقم شهادة التحليل COA مستخدم بالفعل في أمر التصنيع ${clash.batchNumber}`, { status: 422 });
  }
}

export interface CompleteBatchParams {
  actualQuantity?: Dec | string | number;
  wastage?: Dec | string | number;
  wastageReason?: string;
  qualityNotes?: string;
  /** نتيجة فحص الجودة: passed | conditional | failed (failed تمنع الاستلام) */
  qualityResult?: QualityResult | string | null;
  coaNumber?: string | null;
  qualityCheckedBy?: string | null;
  /** كمية الخلطة قبل التعبئة بوحدات المنتج */
  bulkQuantity?: Dec | string | number | null;
  /**
   * الاستهلاك الفعلي لكل صنف بوحدة مخزونه. السطر الغائب = الفعلي هو
   * المخطط؛ الانحراف يُسجَّل على سطر الاستهلاك وعلى الدفعة.
   */
  actualConsumption?: ActualConsumptionInput[] | null;
  laborCost?: Dec | string | number;
  electricityCost?: Dec | string | number;
  waterCost?: Dec | string | number;
  transportCost?: Dec | string | number;
  overheadCost?: Dec | string | number;
  otherCosts?: Dec | string | number;
}

/** يكمل التصنيع: يستهلك الخامات والتعبئة مرة واحدة، ويضيف المنتج النهائي */
export async function completeBatch(tx: DbExecutor, batchId: string, params: CompleteBatchParams = {}) {
  const [batch] = await (tx as DbExecutor)
    .select()
    .from(productionBatches)
    .where(eq(productionBatches.id, batchId))
    .for('update')
    .limit(1);
  if (!batch) throw new ProductionError('أمر التصنيع غير موجود', { status: 404 });
  if (batch.status === 'completed') throw new ProductionError('تم إكمال أمر التصنيع بالفعل — لا يمكن استهلاك المواد مرتين');
  if (batch.status === 'cancelled') throw new ProductionError('أمر التصنيع ملغي');
  /* لا إتمام من مسودة/جاهز/متوقف: الاستلام يمر ببدء فعلي وحجز، والمتوقف يُستأنف أولًا */
  if (!canCompleteFromStatus(batch.status)) {
    throw new ProductionError(
      batch.status === 'paused'
        ? 'استأنف التصنيع أولًا قبل اعتماد الدفعة وإتمامها'
        : 'ابدأ التصنيع أولًا قبل اعتماد الدفعة وإتمامها'
    );
  }

  /* permissions_workflow.requireQcBeforeFgReceipt: لا استلام للمنتج النهائي بدون اعتماد جودة.
     المستخدم يقدر يقفل الإعداد من التحكم المركزي فيمرّ الاستلام عادي —
     إلا نتيجة «غير مطابقة» فتمنع الاستلام دائمًا. */
  const requireQc = (await policyBoolIfSet('permissions_workflow', 'requireQcBeforeFgReceipt', tx)) !== false;
  const qualityNotes = String(params.qualityNotes ?? batch.qualityNotes ?? '').trim();
  const qualityResult = normalizeQualityResult(params.qualityResult ?? batch.qualityResult);
  if (params.qualityResult !== undefined && params.qualityResult !== null && params.qualityResult !== '' && !qualityResult) {
    throw new ProductionError('نتيجة فحص الجودة غير صالحة', { status: 422 });
  }
  let coaNumber: string | null;
  try {
    coaNumber = normalizeCoaNumber(params.coaNumber ?? batch.coaNumber);
  } catch (error) {
    throw new ProductionError(error instanceof Error ? error.message : 'رقم شهادة التحليل COA غير صالح', { status: 422 });
  }
  const gate = qualityGate({ requireQc, qualityResult, qualityNotes, coaNumber });
  if (!gate.allowed) throw new ProductionError(gate.reason!, { status: 422 });
  if (coaNumber) await assertCoaNumberAvailable(tx, batchId, batch.organizationId, coaNumber);
  const bulkQuantity = params.bulkQuantity === undefined || params.bulkQuantity === null
    ? dec(batch.bulkQuantity)
    : dec(params.bulkQuantity);
  if (bulkQuantity < 0n) throw new ProductionError('كمية الخلطة لا يمكن أن تكون سالبة');
  let actualConsumption: Map<string, Dec>;
  try {
    actualConsumption = parseActualConsumption(params.actualConsumption);
  } catch (error) {
    throw new ProductionError(error instanceof Error ? error.message : 'الاستهلاك الفعلي غير صالح', { status: 422 });
  }

  const actualQuantity = dec(params.actualQuantity ?? batch.actualQuantity);
  if (actualQuantity <= 0n) throw new ProductionError('الكمية الفعلية يجب أن تكون أكبر من صفر');
  if((batch.formulaSnapshot as {pieceSpec?:unknown}|null)?.pieceSpec && actualQuantity%dec(1)!==0n)throw new ProductionError('سجّل عددًا صحيحًا من القطع المكتملة؛ الباقي غير المعبأ ليس منتجًا قابلًا للبيع');

  // نحرّر أي حجوزات سابقة أولاً حتى لا تُحسب مرتين، ثم نستهلك الكمية الفعلية مرة واحدة.
  const reservationActive = batch.reservationStatus === 'reserved';
  if (reservationActive) {
    await releaseReservations(tx, 'production_batch', batchId);
  }

  const wastageQty = dec(params.wastage ?? batch.wastage);
  if (wastageQty < 0n) throw new ProductionError('الهالك لا يمكن أن يكون سالبًا');
  // Consume materials+packaging for good units AND wasted units; only good
  // units enter finished stock, so unit cost carries the waste.
  const plan = await buildBatchPlan(tx, batchId, consumptionQuantity(actualQuantity, wastageQty), { applyLabWastage: false });

  /* الاستهلاك الفعلي: كل سطر يجب أن يقابل مكوّنًا في الخطة، ولا يتجاوز المتاح.
     النقص يُحسب على الكمية الفعلية لا المخططة: استهلاك فعلي أقل من المخطط
     يكفيه رصيد لا يكفي المخطط، والعكس يمنعه المتاح. */
  const planKeys = new Set(plan.requirements.map((line) => `${line.kind}:${line.id}`));
  for (const key of actualConsumption.keys()) {
    if (!planKeys.has(key)) throw new ProductionError('الاستهلاك الفعلي يحتوي صنفًا ليس من مكونات هذه الدفعة', { status: 422 });
  }
  const effectiveShortages = plan.requirements.flatMap((line) => {
    const actual = actualConsumption.get(`${line.kind}:${line.id}`);
    if (line.optional && !line.sufficient && actual === undefined) return [];
    const effectiveQty = actual ?? line.requiredQty;
    return effectiveQty > line.available ? [{ line, effectiveQty }] : [];
  });
  if (effectiveShortages.length > 0) {
    throw new ProductionError('لا يمكن إكمال التصنيع — الاستهلاك الفعلي أكبر من الرصيد المتاح؛ سجّل التوريد أو التحويل أولًا', {
      shortages: effectiveShortages.map(({ line, effectiveQty }) => ({
        id: line.id,
        kind: line.kind,
        name: line.name,
        required: toFixed(effectiveQty, 4),
        available: toFixed(line.available, 4),
        shortage: toFixed(sub(effectiveQty, line.available), 4),
      })),
    });
  }

  const now = new Date();
  const consumed: Array<{ kind: string; id: string; qty: string; cost: string; plannedQty: string; varianceQty: string; varianceCost: string; lotAllocations: Array<{ lotId: string; lotNumber: string | null; expiryDate: string | null; quantity: string }>; lotShortage: string }> = [];
  const varianceLines: ReturnType<typeof consumptionVariance>[] = [];
  let actualRawCost = 0n;
  let actualPackagingCost = 0n;

  for (const line of plan.requirements) {
    const actualOverride = actualConsumption.get(`${line.kind}:${line.id}`);
    if (line.optional && !line.sufficient && actualOverride === undefined) continue;
    const actualQty = actualOverride ?? line.requiredQty;
    const variance = consumptionVariance(line.requiredQty, actualQty, line.unitPrice);
    varianceLines.push(variance);
    if (line.kind === 'raw_material') actualRawCost = add(actualRawCost, variance.actualCost);
    else actualPackagingCost = add(actualPackagingCost, variance.actualCost);
    /* الاستهلاك يصرف اللوتات FEFO (الأقرب انتهاءً أولاً) داخل moveStock */
    const consumedMove = await moveProductionStock(tx, {
      itemType: line.kind,
      itemId: line.id,
      delta: -actualQty,
      movementType: 'production_consumption',
      referenceType: 'production_batch',
      referenceId: batchId,
      warehouseId: line.kind==='packaging'?(plan.packagingWarehouseId||batch.consumptionWarehouseId||null):(batch.consumptionWarehouseId||null),
      organizationId: batch.organizationId,
      notes: `استهلاك أمر تصنيع ${batch.batchNumber}`,
    });
    consumed.push({
      kind: line.kind,
      id: line.id,
      qty: toFixed(actualQty, 6),
      cost: toFixed(variance.actualCost, 6),
      plannedQty: toFixed(line.requiredQty, 6),
      varianceQty: toFixed(variance.varianceQty, 6),
      varianceCost: toFixed(variance.varianceCost, 6),
      lotAllocations: consumedMove.lotAllocations.map((a) => ({
        lotId: a.lotId, lotNumber: a.lotNumber, expiryDate: a.expiryDate, quantity: toFixed(a.take, 4),
      })),
      lotShortage: toFixed(consumedMove.lotShortage, 4),
    });

    if (line.kind === 'raw_material') {
      await (tx as DbExecutor).insert(productionConsumption).values({
        id: uuidv4(),
        batchId,
        rawMaterialId: line.id,
        /* المخطط والفعلي بوحدة المخزون نفسها (unitId) حتى يصح الانحراف */
        plannedQuantity: toFixed(line.requiredQty, 6),
        actualQuantity: toFixed(actualQty, 6),
        varianceQuantity: toFixed(variance.varianceQty, 6),
        varianceCost: toFixed(variance.varianceCost, 4),
        unitId: line.stockUnitId,
        priceAtTime: toFixed(line.unitPrice, 6),
        totalCost: toFixed(variance.actualCost, 4),
      });
    } else {
      await (tx as DbExecutor).insert(productionPackagingConsumption).values({
        id: uuidv4(),
        batchId,
        packagingItemId: line.id,
        quantity: toFixed(actualQty, 4),
        plannedQuantity: toFixed(line.requiredQty, 4),
        actualQuantity: toFixed(actualQty, 4),
        varianceQuantity: toFixed(variance.varianceQty, 4),
        varianceCost: toFixed(variance.varianceCost, 4),
        priceAtTime: toFixed(line.unitPrice, 4),
        totalCost: toFixed(variance.actualCost, 4),
      });
    }
  }

  // إضافة المنتج النهائي للمخزون
  const [product] = await (tx as DbExecutor)
    .select()
    .from(products)
    .where(eq(products.id, batch.productId))
    .limit(1);
  if (!product) throw new ProductionError('المنتج النهائي غير موجود');

  for(const [key] of OPERATING_COST_FIELDS) {
    if(dec(params[key] ?? batch[key])<0n) throw new ProductionError('تكاليف التشغيل لا يمكن أن تكون سالبة');
  }
  const labor = dec(params.laborCost ?? batch.laborCost);
  const electricity = dec(params.electricityCost ?? batch.electricityCost);
  const water = dec(params.waterCost ?? batch.waterCost);
  const transport = dec(params.transportCost ?? batch.transportCost);
  const overhead = dec(params.overheadCost ?? batch.overheadCost);
  const other = dec(params.otherCosts ?? batch.otherCosts);

  /* التكلفة من الاستهلاك الفعلي المسجل، لا من خطة تشمل أصنافًا اختيارية لم تُستهلك */
  const varianceSummary = summarizeVariance(varianceLines);
  const totalCost = add(
    actualRawCost,
    actualPackagingCost,
    labor,
    electricity,
    water,
    transport,
    overhead,
    other
  );
  const costPerUnit = div(totalCost, actualQuantity);

  const outputMove = await moveProductionStock(tx, {
    itemType: 'product',
    itemId: batch.productId,
    delta: actualQuantity,
    movementType: 'production_output',
    referenceType: 'production_batch',
    referenceId: batchId,
    warehouseId: batch.outputWarehouseId || null,
    organizationId: batch.organizationId,
    unitId: product.unitId || null,
    notes: `إنتاج دفعة ${batch.batchNumber}`,
    /* المنتج النهائي يدخل لوتاً برقم الدفعة؛ الصلاحية = التصنيع + shelf_life_days */
    lot: {
      lotNumber: batch.batchNumber,
      manufactureDate: now,
      unitCost: costPerUnit,
      sourceType: 'production_batch',
      sourceId: batchId,
      section: batch.section ?? null,
    },
  });

  const [updated] = await (tx as DbExecutor)
    .update(productionBatches)
    .set({
      status: 'completed',
      wipStage: 'finished',
      bulkQuantity: bulkQuantity > 0n ? toFixed(bulkQuantity, 4) : batch.bulkQuantity,
      actualQuantity: toFixed(actualQuantity, 4),
      wastage: toFixed(dec(params.wastage ?? batch.wastage), 4),
      wastageReason: params.wastageReason ?? batch.wastageReason,
      qualityNotes: params.qualityNotes ?? batch.qualityNotes,
      qualityResult,
      coaNumber,
      qualityCheckedBy: params.qualityCheckedBy?.trim() || batch.qualityCheckedBy,
      qualityCheckedAt: qualityResult || qualityNotes || coaNumber ? now : batch.qualityCheckedAt,
      consumptionVarianceCost: toFixed(varianceSummary.varianceCost, 4),
      actualEndDate: now,
      rawMaterialsCost: toFixed(actualRawCost, 4),
      packagingCost: toFixed(actualPackagingCost, 4),
      laborCost: toFixed(labor, 4),
      electricityCost: toFixed(electricity, 4),
      waterCost: toFixed(water, 4),
      transportCost: toFixed(transport, 4),
      overheadCost: toFixed(overhead, 4),
      otherCosts: toFixed(other, 4),
      totalCost: toFixed(totalCost, 4),
      costPerUnit: toFixed(costPerUnit, 4),
      reservationStatus: 'consumed',
      formulaSnapshot: {...serializePlan(plan), lotConsumption: consumed, outputLotId: outputMove.lotId,
        quality: { result: qualityResult, coaNumber, checkedBy: params.qualityCheckedBy?.trim() || batch.qualityCheckedBy, checkedAt: (qualityResult || qualityNotes || coaNumber ? now : batch.qualityCheckedAt)?.toISOString?.() ?? null, notes: qualityNotes || null },
        consumptionVariance: { plannedCost: toFixed(varianceSummary.plannedCost, 4), actualCost: toFixed(varianceSummary.actualCost, 4), varianceCost: toFixed(varianceSummary.varianceCost, 4), variancePercent: varianceSummary.variancePercent === null ? null : toFixed(varianceSummary.variancePercent, 4), deviatingLines: varianceSummary.deviatingLines },
        bulkYield: (() => { const y = bulkYield(bulkQuantity > 0n ? bulkQuantity : dec(batch.bulkQuantity), actualQuantity, wastageQty); return { bulkQuantity: toFixed(y.bulkQuantity, 4), outputQuantity: toFixed(y.outputQuantity, 4), varianceQty: toFixed(y.varianceQty, 4), yieldPercent: y.yieldPercent === null ? null : toFixed(y.yieldPercent, 4) }; })(), ...((batch.formulaSnapshot as Record<string,unknown> | null)?.packagingDeclaration ? {
        packagingDeclaration: {...((batch.formulaSnapshot as Record<string,unknown>).packagingDeclaration as Record<string,unknown>), pendingInventoryReceipt:false},
      }: {})},
      updatedAt: now,
    })
    .where(eq(productionBatches.id, batchId))
    .returning();

  if (gt(costPerUnit, 0)) {
    const newAvgCost = productAvgAfterOutput(
      dec(product.currentQuantity),
      cogsUnitCost(product),
      actualQuantity,
      costPerUnit
    );
    await (tx as DbExecutor)
      .update(products)
      .set({
        productionCost: toFixed(costPerUnit, 4),
        avgCost: toFixed(newAvgCost, 6),
        productType:'manufactured',
        sourceBatchId: batchId,
        updatedAt: now,
      })
      .where(eq(products.id, batch.productId));
  }

  return {
    batch: updated,
    plan,
    totalCost,
    costPerUnit,
    consumed,
    outputLotId: outputMove.lotId,
    bulkYield: (() => { const y = bulkYield(bulkQuantity > 0n ? bulkQuantity : dec(batch.bulkQuantity), actualQuantity, wastageQty); return { bulkQuantity: toFixed(y.bulkQuantity, 4), outputQuantity: toFixed(y.outputQuantity, 4), varianceQty: toFixed(y.varianceQty, 4), yieldPercent: y.yieldPercent === null ? null : toFixed(y.yieldPercent, 4) }; })(),
    variance: {
      plannedCost: toFixed(varianceSummary.plannedCost, 4),
      actualCost: toFixed(varianceSummary.actualCost, 4),
      varianceCost: toFixed(varianceSummary.varianceCost, 4),
      variancePercent: varianceSummary.variancePercent === null ? null : toFixed(varianceSummary.variancePercent, 4),
      deviatingLines: varianceSummary.deviatingLines,
    },
  };
}

/**
 * ينقل أمرًا جاريًا بين مراحل المنتج تحت التشغيل (خلطة ← تعبئة ← فحص جودة)
 * دون أي حركة مخزون. مرحلة فحص الجودة تضبط الحالة quality_check، والرجوع
 * منها يعيد الحالة in_progress. «منتج نهائي» عبر إتمام التصنيع فقط.
 */
export async function advanceWipStage(
  tx: DbExecutor,
  batchId: string,
  stage: WipStage | string,
  options: { bulkQuantity?: Dec | string | number | null } = {}
) {
  if (!isWipStage(stage)) throw new ProductionError('مرحلة التصنيع غير صالحة', { status: 422 });
  const [batch] = await (tx as DbExecutor)
    .select()
    .from(productionBatches)
    .where(eq(productionBatches.id, batchId))
    .for('update')
    .limit(1);
  if (!batch) throw new ProductionError('أمر التصنيع غير موجود', { status: 404 });
  if (batch.status === 'completed' || batch.status === 'cancelled') {
    throw new ProductionError('لا يمكن تغيير مرحلة أمر مغلق');
  }
  if (!['in_progress', 'paused', 'quality_check'].includes(batch.status)) {
    throw new ProductionError('ابدأ التصنيع أولًا قبل نقل الأمر بين مراحل التشغيل');
  }
  const from = isWipStage(batch.wipStage) ? batch.wipStage : wipStageForStatus(batch.status);
  if (stage === from) return batch;
  if (!canAdvanceWipStage(from, stage)) {
    throw new ProductionError(
      stage === 'finished'
        ? 'الوصول للمنتج النهائي يكون بإتمام التصنيع واعتماد الجودة، لا بنقل المرحلة يدويًا'
        : 'نقل المرحلة يكون خطوة واحدة للأمام أو للخلف لإعادة المعالجة'
    );
  }
  const bulkQuantity = options.bulkQuantity === undefined || options.bulkQuantity === null
    ? batch.bulkQuantity
    : toFixed(dec(options.bulkQuantity), 4);
  if (dec(bulkQuantity) < 0n) throw new ProductionError('كمية الخلطة لا يمكن أن تكون سالبة');
  /* التعبئة تبدأ من خلطة مقاسة: بلا كمية خلطة لا عائد ولا متابعة WIP */
  if (from === 'bulk' && stage === 'filling' && dec(bulkQuantity) <= 0n) {
    throw new ProductionError('سجّل كمية الخلطة قبل التعبئة أولًا من لوحة التنفيذ والجودة', { status: 422 });
  }
  const [updated] = await (tx as DbExecutor)
    .update(productionBatches)
    .set({
      wipStage: stage,
      bulkQuantity,
      status: statusForWipStage(stage, batch.status),
      updatedAt: new Date(),
    })
    .where(eq(productionBatches.id, batchId))
    .returning();
  return updated;
}

export async function cancelBatch(tx: DbExecutor, batchId: string) {
  const [batch] = await (tx as DbExecutor)
    .select()
    .from(productionBatches)
    .where(eq(productionBatches.id, batchId))
    .for('update')
    .limit(1);
  if (!batch) throw new ProductionError('أمر التصنيع غير موجود', { status: 404 });
  if (batch.status === 'completed') {
    throw new ProductionError('لا يمكن إلغاء أمر مكتمل لأن مواده تم استهلاكها بالفعل');
  }
  if (batch.status === 'cancelled') return batch;

  await releaseReservations(tx, 'production_batch', batchId);
  const [updated] = await (tx as DbExecutor)
    .update(productionBatches)
    .set({ status: 'cancelled', reservationStatus: 'released', updatedAt: new Date() })
    .where(eq(productionBatches.id, batchId))
    .returning();
  return updated;
}

/** يوقف أمر تصنيع قيد التنفيذ مع الإبقاء على الحجوزات (متوقف). */
export async function pauseBatch(tx: DbExecutor, batchId: string) {
  const [batch] = await (tx as DbExecutor)
    .select()
    .from(productionBatches)
    .where(eq(productionBatches.id, batchId))
    .for('update')
    .limit(1);
  if (!batch) throw new ProductionError('أمر التصنيع غير موجود', { status: 404 });
  if (!['in_progress', 'quality_check'].includes(batch.status)) {
    throw new ProductionError('يمكن إيقاف الأوامر قيد التنفيذ أو فحص الجودة فقط');
  }
  const [updated] = await (tx as DbExecutor)
    .update(productionBatches)
    .set({ status: 'paused', updatedAt: new Date() })
    .where(eq(productionBatches.id, batchId))
    .returning();
  return updated;
}

/** يستأنف أمر تصنيع متوقف. */
export async function resumeBatch(tx: DbExecutor, batchId: string) {
  const [batch] = await (tx as DbExecutor)
    .select()
    .from(productionBatches)
    .where(eq(productionBatches.id, batchId))
    .for('update')
    .limit(1);
  if (!batch) throw new ProductionError('أمر التصنيع غير موجود', { status: 404 });
  if (batch.status !== 'paused') {
    throw new ProductionError('يمكن استئناف الأوامر المتوقفة فقط');
  }
  const [updated] = await (tx as DbExecutor)
    .update(productionBatches)
    .set({
      status: resumeStatusForWipStage(isWipStage(batch.wipStage) ? batch.wipStage : wipStageForStatus(batch.status)),
      updatedAt: new Date(),
    })
    .where(eq(productionBatches.id, batchId))
    .returning();
  return updated;
}

export { InventoryError };

/** Permanent removal is reserved for untouched drafts, with no inventory history. */
export async function deleteUntouchedDraft(tx: DbExecutor, batchId: string) {
 const [batch]=await tx.select().from(productionBatches).where(eq(productionBatches.id,batchId)).for('update').limit(1);
 if(!batch)throw new ProductionError('الطلبية غير موجودة',{status:404});
 if(batch.status!=='draft'||batch.actualStartDate||batch.actualEndDate||batch.formulaSnapshot||Number(batch.actualQuantity||0)>0||!['none',null].includes(batch.reservationStatus))throw new ProductionError('الحذف متاح للمسودة التي لم يبدأ تنفيذها فقط؛ استخدم إلغاء الطلبية للحفاظ على سجلها');
 const [raw,packaging,movements,reservations]=await Promise.all([
  tx.select({id:productionConsumption.id}).from(productionConsumption).where(eq(productionConsumption.batchId,batchId)).limit(1),
  tx.select({id:productionPackagingConsumption.id}).from(productionPackagingConsumption).where(eq(productionPackagingConsumption.batchId,batchId)).limit(1),
  tx.select({id:inventoryMovements.id}).from(inventoryMovements).where(eq(inventoryMovements.referenceId,batchId)).limit(1),
  tx.select({id:stockReservations.id}).from(stockReservations).where(eq(stockReservations.referenceId,batchId)).limit(1),
 ]);
 if(raw.length||packaging.length||movements.length||reservations.length)throw new ProductionError('للطلبية ارتباطات مخزنية؛ لا يمكن حذف سجلها نهائيًا');
 await tx.delete(productionBatches).where(eq(productionBatches.id,batchId));
 return batch;
}
