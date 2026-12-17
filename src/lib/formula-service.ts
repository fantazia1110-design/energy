/**
 * خدمة التركيبات — تحقق صارم من النسب (100% بالضبط)، حساب الكميات على الخادم،
 * وحفظ التركيبة وإصدارها ومكوناتها وخطواتها داخل معاملة واحدة.
 */
import { eq, and, desc, or, isNull, isNotNull } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import {
  formulas,
  formulaVersions,
  formulaIngredients,
  formulaSteps,
  rawMaterials,
  units,
  products,
  categories,
} from '@/db/schema';
import { dec, div, mul, toFixed, gt, lt, isPercentTotalValid, percentTotal, type Dec } from './decimal';
import { convertQuantity, toUnitMap, UnitConversionError, type UnitMap } from './units-server';
import type { DbExecutor } from './server-db';

export class FormulaError extends Error {
  status = 400;
  details?: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.name = 'FormulaError';
    this.details = details;
  }
}

type Localized = { ar: string; en?: string; fr?: string };

export interface FormulaIngredientInput {
  rawMaterialId?: string;
  materialId?: string;
  percentage: string | number;
  unitId?: string | null;
  sortOrder?: number;
  notes?: string;
  isOptional?: boolean;
}

export interface FormulaStepInput {
  title?: string | Localized;
  description?: string | Localized;
  duration?: number | string | null;
  temperature?: string | number | null;
  mixingSpeed?: string;
  notes?: string;
}

export interface FormulaInput {
  section: 'detergents' | 'cosmetics' | 'perfumes';
  code?: string;
  name: string | Localized;
  categoryId?: string | null;
  image?: string | null;
  images?: string[];
  description?: string | Localized | null;
  baseBatchSize: string | number;
  batchUnitId: string;
  targetPh?: string | number | null;
  targetViscosity?: string | null;
  notes?: string | null;
  safetyInstructions?: string | null;
  storageInstructions?: string | null;
  packagingInstructions?: string | null;
  status?: 'draft' | 'testing' | 'approved' | 'archived';
  ingredients: FormulaIngredientInput[];
  steps?: FormulaStepInput[];
  organizationId?: string | null;
  createdBy?: string | null;
}

function localized(value: string | Localized | null | undefined): Localized | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value.trim() ? { ar: value.trim() } : null;
  if (typeof value === 'object' && typeof value.ar === 'string' && value.ar.trim()) {
    return { ...value, ar: value.ar.trim() };
  }
  return null;
}

async function loadUnits(tx: DbExecutor): Promise<UnitMap> {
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

export interface PreparedIngredient {
  rawMaterialId: string;
  percentage: Dec;
  quantity: Dec;
  unitId: string;
  sortOrder: number;
  notes: string | null;
  isOptional: boolean;
  unitCost?: Dec;
}

export interface PreparedFormula {
  name: Localized;
  baseBatchSize: Dec;
  batchUnitId: string;
  ingredients: PreparedIngredient[];
  steps: Array<{
    stepNumber: number;
    title: Localized;
    description: Localized | null;
    duration: number | null;
    temperature: string | null;
    mixingSpeed: string | null;
    notes: string | null;
  }>;
}

/**
 * يتحقق من مدخلات التركيبة ويحسب كميات المكونات على الخادم.
 * قاعدة إلزامية: مجموع النسب = 100.000000 بالضبط.
 */
export async function prepareFormula(tx: DbExecutor, input: FormulaInput): Promise<PreparedFormula> {
  const name = localized(input.name);
  if (!name) throw new FormulaError('اسم التركيبة مطلوب');

  const baseBatchSize = dec(input.baseBatchSize);
  if (!gt(baseBatchSize, 0)) {
    throw new FormulaError('حجم الطلبية مطلوب ويجب أن يكون أكبر من صفر');
  }
  if (!input.batchUnitId) throw new FormulaError('وحدة قياس الطلبية مطلوبة');

  const unitMap = await loadUnits(tx);
  if (!unitMap.has(input.batchUnitId)) {
    throw new FormulaError('وحدة قياس الطلبية غير موجودة');
  }

  const rawIngredients = input.ingredients || [];
  if (!Array.isArray(rawIngredients) || rawIngredients.length === 0) {
    throw new FormulaError('يجب إضافة مكوّن واحد على الأقل للتركيبة');
  }

  const seen = new Set<string>();
  const prepared: PreparedIngredient[] = [];

  for (const [index, item] of rawIngredients.entries()) {
    const rawMaterialId = item.rawMaterialId || item.materialId;
    if (!rawMaterialId) throw new FormulaError(`المكوّن رقم ${index + 1}: المادة الخام مطلوبة`);

    if (seen.has(rawMaterialId)) {
      throw new FormulaError('لا يمكن تكرار نفس المادة الخام في التركيبة');
    }
    seen.add(rawMaterialId);

    const percentage = dec(item.percentage);
    if (!gt(percentage, 0)) {
      throw new FormulaError(`المكوّن رقم ${index + 1}: النسبة يجب أن تكون أكبر من صفر`);
    }
    if (gt(percentage, dec(100))) {
      throw new FormulaError(`المكوّن رقم ${index + 1}: النسبة لا يمكن أن تتجاوز 100%`);
    }

    const [material] = await (tx as DbExecutor)
      .select()
      .from(rawMaterials)
      .where(eq(rawMaterials.id, rawMaterialId))
      .limit(1);
    if (!material) {
      throw new FormulaError(`المكوّن رقم ${index + 1}: المادة الخام غير موجودة`);
    }
    if (!material.isActive) {
      throw new FormulaError(`المكوّن رقم ${index + 1}: المادة الخام غير نشطة`);
    }

    const unitId = item.unitId || input.batchUnitId;
    if (!unitMap.has(unitId)) {
      throw new FormulaError(`المكوّن رقم ${index + 1}: وحدة القياس غير موجودة`);
    }

    // الكمية الأساسية = حجم الطلبية × النسبة ÷ 100 (بوحدة الطلبية)
    const baseQuantity = div(mul(baseBatchSize, percentage), dec(100));
    let quantity = baseQuantity;
    if (unitId !== input.batchUnitId) {
      try {
        quantity = convertQuantity(
          baseQuantity,
          input.batchUnitId,
          unitId,
          unitMap,
          material.density
        );
      } catch (error) {
        if (error instanceof UnitConversionError) {
          throw new FormulaError(`المكوّن رقم ${index + 1}: ${error.message}`);
        }
        throw error;
      }
    }

    prepared.push({
      rawMaterialId,
      percentage,
      quantity,
      unitId,
      sortOrder: item.sortOrder ?? index,
      notes: item.notes?.trim() || null,
      isOptional: Boolean(item.isOptional),
      // G3: سعر التكلفة المرجّح إن توفر (avgCost>0) وإلا سعر السوق — يُستخدم لحفظ totalCost عند الإنشاء.
      unitCost: ((): Dec => {
        const avg = (material as { avgCost?: string | null }).avgCost;
        const avgDec = avg ? dec(avg) : 0n;
        return gt(avgDec, 0n) ? avgDec : dec(material.currentPrice ?? '0');
      })(),
    });
  }

  const percentages = prepared.map((p) => p.percentage);
  if (!isPercentTotalValid(percentages, 0n)) {
    const total = toFixed(percentTotal(percentages), 6);
    throw new FormulaError(
      `مجموع نسب المكونات يجب أن يساوي 100% بالضبط. المجموع الحالي: ${total}%`,
      { total, expected: '100.000000' }
    );
  }

  const steps = (input.steps || []).map((step, index) => {
    const title = localized(step.title);
    if (!title) throw new FormulaError(`الخطوة رقم ${index + 1}: عنوان الخطوة مطلوب`);
    const duration =
      step.duration === null || step.duration === undefined || step.duration === ''
        ? null
        : Math.max(0, Math.trunc(Number(step.duration)));
    const temperature =
      step.temperature === null || step.temperature === undefined || step.temperature === ''
        ? null
        : String(step.temperature);
    return {
      stepNumber: index + 1,
      title,
      description: localized(step.description),
      duration: Number.isFinite(duration) ? duration : null,
      temperature,
      mixingSpeed: step.mixingSpeed?.trim() || null,
      notes: step.notes?.trim() || null,
    };
  });

  return { name, baseBatchSize, batchUnitId: input.batchUnitId, ingredients: prepared, steps };
}

function ingredientValues(versionId: string, prepared: PreparedIngredient[]) {
  return prepared.map((ing) => ({
    id: uuidv4(),
    formulaVersionId: versionId,
    rawMaterialId: ing.rawMaterialId,
    percentage: toFixed(ing.percentage, 6),
    quantity: toFixed(ing.quantity, 6),
    unitId: ing.unitId,
    sortOrder: ing.sortOrder,
    notes: ing.notes,
    isOptional: ing.isOptional,
  }));
}

function stepValues(versionId: string, prepared: PreparedFormula['steps']) {
  return prepared.map((step) => ({
    id: uuidv4(),
    formulaVersionId: versionId,
    stepNumber: step.stepNumber,
    title: step.title,
    description: step.description,
    duration: step.duration,
    temperature: step.temperature,
    mixingSpeed: step.mixingSpeed,
    notes: step.notes,
  }));
}

export async function createFormula(tx: DbExecutor, input: FormulaInput) {
  const prepared = await prepareFormula(tx, input);
  const now = new Date();
  const formulaId = uuidv4();
  const versionId = uuidv4();

  const [created] = await (tx as DbExecutor)
    .insert(formulas)
    .values({
      id: formulaId,
      organizationId: input.organizationId || null,
      section: input.section,
      code: input.code?.trim() || `FRM-${Date.now()}`,
      name: prepared.name,
      categoryId: input.categoryId || null,
      description: localized(input.description),
      ...((input.images !== undefined || input.image !== undefined) && { images: Array.isArray(input.images) ? input.images.filter((src): src is string => typeof src === 'string') : input.image ? [input.image] : [] }),
      baseBatchSize: toFixed(prepared.baseBatchSize, 4),
      batchUnitId: prepared.batchUnitId,
      targetPh: input.targetPh === null || input.targetPh === undefined || input.targetPh === ''
        ? null
        : toFixed(dec(input.targetPh), 2),
      targetViscosity: input.targetViscosity || null,
      notes: input.notes || null,
      safetyInstructions: input.safetyInstructions || null,
      storageInstructions: input.storageInstructions || null,
      packagingInstructions: input.packagingInstructions || null,
      status: input.status || 'draft',
      currentVersion: 1,
      isActive: true,
      createdBy: input.createdBy || null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await (tx as DbExecutor).insert(formulaVersions).values({
    id: versionId,
    formulaId,
    version: 1,
    baseBatchSize: toFixed(prepared.baseBatchSize, 4),
    batchUnitId: prepared.batchUnitId,
    totalCost: toFixed(prepared.ingredients.reduce((s, ing) => s + mul(ing.quantity, ing.unitCost ?? 0n), 0n), 4),
    createdBy: input.createdBy || null,
    createdAt: now,
  });

  await (tx as DbExecutor)
    .insert(formulaIngredients)
    .values(ingredientValues(versionId, prepared.ingredients));

  if (prepared.steps.length > 0) {
    await (tx as DbExecutor).insert(formulaSteps).values(stepValues(versionId, prepared.steps));
  }

  return { formula: created, versionId };
}

export async function updateFormula(tx: DbExecutor, formulaId: string, input: FormulaInput) {
  const [existing] = await (tx as DbExecutor)
    .select()
    .from(formulas)
    .where(eq(formulas.id, formulaId))
    .for('update')
    .limit(1);
  if (!existing || !existing.isActive) throw new FormulaError('التركيبة غير موجودة', { status: 404 });

  const prepared = await prepareFormula(tx, input);
  const now = new Date();
  const version = existing.currentVersion + 1;
  const versionId = uuidv4();

  const [updated] = await (tx as DbExecutor)
    .update(formulas)
    .set({
      section: input.section,
      code: input.code?.trim() || existing.code,
      name: prepared.name,
      categoryId: input.categoryId || null,
      description: localized(input.description),
      ...((input.images !== undefined || input.image !== undefined) && { images: Array.isArray(input.images) ? input.images.filter((src): src is string => typeof src === 'string') : input.image ? [input.image] : [] }),
      baseBatchSize: toFixed(prepared.baseBatchSize, 4),
      batchUnitId: prepared.batchUnitId,
      targetPh: input.targetPh === null || input.targetPh === undefined || input.targetPh === ''
        ? null
        : toFixed(dec(input.targetPh), 2),
      targetViscosity: input.targetViscosity || null,
      notes: input.notes || null,
      safetyInstructions: input.safetyInstructions || null,
      storageInstructions: input.storageInstructions || null,
      packagingInstructions: input.packagingInstructions || null,
      ...(input.status !== undefined && { status: input.status }),
      currentVersion: version,
      updatedAt: now,
    })
    .where(eq(formulas.id, formulaId))
    .returning();

  await (tx as DbExecutor).insert(formulaVersions).values({
    id: versionId,
    formulaId,
    version,
    baseBatchSize: toFixed(prepared.baseBatchSize, 4),
    batchUnitId: prepared.batchUnitId,
    changeReason: 'تحديث من واجهة التركيبات',
    totalCost: toFixed(prepared.ingredients.reduce((s, ing) => s + mul(ing.quantity, ing.unitCost ?? 0n), 0n), 4),
    createdBy: input.createdBy || null,
    createdAt: now,
  });

  await (tx as DbExecutor)
    .insert(formulaIngredients)
    .values(ingredientValues(versionId, prepared.ingredients));

  if (prepared.steps.length > 0) {
    await (tx as DbExecutor).insert(formulaSteps).values(stepValues(versionId, prepared.steps));
  }

  return { formula: updated, versionId };
}

export async function getFormulaDetails(tx: DbExecutor, formulaId: string, organizationId?: string) {
  const [formula] = await (tx as DbExecutor)
    .select()
    .from(formulas)
    .where(and(eq(formulas.id, formulaId), organizationId ? or(eq(formulas.organizationId, organizationId), isNull(formulas.organizationId)) : undefined))
    .limit(1);
  if (!formula) throw new FormulaError('التركيبة غير موجودة', { status: 404 });

  // كل نسخ التركيبة (لاختيار النسخة عند إنشاء أمر تصنيع) — الأحدث أولاً.
  const versions = await (tx as DbExecutor)
    .select()
    .from(formulaVersions)
    .where(eq(formulaVersions.formulaId, formulaId))
    .orderBy(desc(formulaVersions.version));

  const version = versions[0];

  const ingredients = version
    ? await (tx as DbExecutor)
        .select({
          id: formulaIngredients.id,
          rawMaterialId: formulaIngredients.rawMaterialId,
          percentage: formulaIngredients.percentage,
          quantity: formulaIngredients.quantity,
          unitId: formulaIngredients.unitId,
          unitSymbol: units.symbol,
          sortOrder: formulaIngredients.sortOrder,
          notes: formulaIngredients.notes,
          isOptional: formulaIngredients.isOptional,
          materialName: rawMaterials.name,
          materialCode: rawMaterials.code,
          materialPrice: rawMaterials.currentPrice,
        })
        .from(formulaIngredients)
        .leftJoin(rawMaterials, organizationId ? and(eq(formulaIngredients.rawMaterialId, rawMaterials.id), or(eq(rawMaterials.organizationId, organizationId), isNull(rawMaterials.organizationId))) : eq(formulaIngredients.rawMaterialId, rawMaterials.id))
        .leftJoin(units, organizationId ? and(eq(formulaIngredients.unitId, units.id), or(eq(units.organizationId, organizationId), isNull(units.organizationId))) : eq(formulaIngredients.unitId, units.id))
        .where(and(eq(formulaIngredients.formulaVersionId, version.id), organizationId ? isNotNull(rawMaterials.id) : undefined,
          organizationId ? or(isNull(formulaIngredients.unitId), isNotNull(units.id)) : undefined))
        .orderBy(formulaIngredients.sortOrder)
    : [];

  const steps = version
    ? await (tx as DbExecutor)
        .select()
        .from(formulaSteps)
        .where(eq(formulaSteps.formulaVersionId, version.id))
        .orderBy(formulaSteps.stepNumber)
    : [];

  const unitRows = formula.batchUnitId
    ? await (tx as DbExecutor)
        .select({ batchUnitSymbol: units.symbol, id: units.id })
        .from(units)
        .where(and(eq(units.id, formula.batchUnitId), organizationId ? or(eq(units.organizationId, organizationId), isNull(units.organizationId)) : undefined))
        .limit(1)
        .catch(() => [{ batchUnitSymbol: '', id: null }])
    : [{ batchUnitSymbol: '', id: null }];
  const categoryRows =
    formula.categoryId
      ? await (tx as DbExecutor)
          .select({ name: categories.name, id: categories.id })
          .from(categories)
          .where(and(eq(categories.id, formula.categoryId), organizationId ? or(eq(categories.organizationId, organizationId), isNull(categories.organizationId)) : undefined))
          .limit(1)
      : [];
  const productRows = await (tx as DbExecutor)
    .select({ name: products.name, formulaId: products.formulaId })
    .from(products)
    .where(and(eq(products.formulaId, formulaId), organizationId ? or(eq(products.organizationId, organizationId), isNull(products.organizationId)) : undefined))
    .limit(100)
    .catch(() => []);
  const productNames = productRows.map((p) => {
    const n = p.name as unknown as { ar?: string; en?: string };
    if (typeof n === 'string') return n;
    if (n && typeof n === 'object') return (n.ar && n.ar.trim()) || (n.en && n.en.trim()) || '';
    return '';
  }).filter(Boolean);
  const allowedUnits = organizationId ? new Set((await tx.select({ id: units.id }).from(units)
    .where(or(eq(units.organizationId, organizationId), isNull(units.organizationId)))).map(u => u.id)) : null;
  const safeVersions = allowedUnits ? versions.map(v => ({ ...v, batchUnitId: v.batchUnitId && allowedUnits.has(v.batchUnitId) ? v.batchUnitId : null })) : versions;
  return { ...formula, ...(organizationId && { categoryId: categoryRows[0]?.id ?? null, batchUnitId: unitRows[0]?.id ?? null, images: null }),
    batchUnitSymbol: unitRows[0]?.batchUnitSymbol ?? '', categoryName: categoryRows[0]?.name ?? null, products: productNames,
    version: safeVersions[0], versions: safeVersions, ingredients,
    steps: organizationId ? steps.map(step => ({ ...step, images: null })) : steps };
}

export async function archiveFormula(tx: DbExecutor, formulaId: string) {
  const [formula] = await (tx as DbExecutor)
    .select()
    .from(formulas)
    .where(eq(formulas.id, formulaId))
    .for('update')
    .limit(1);
  if (!formula) throw new FormulaError('التركيبة غير موجودة', { status: 404 });

  const linked = await (tx as DbExecutor)
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.formulaId, formulaId), eq(products.isActive, true)))
    .limit(1);
  if (linked.length > 0) {
    throw new FormulaError('لا يمكن حذف تركيبة مرتبطة بمنتج نشط. افصل المنتج عن التركيبة أولاً.');
  }

  const [updated] = await (tx as DbExecutor)
    .update(formulas)
    .set({ isActive: false, updatedAt: new Date() })
    .where(eq(formulas.id, formulaId))
    .returning({ id: formulas.id });
  return updated;
}
