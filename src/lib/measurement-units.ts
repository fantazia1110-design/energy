// ============================================================
// وحدات القياس — النموذج + الحفظ في التخزين المحلي + المساعدات
// ============================================================

import { pushLocalSetting } from '@/lib/settings-sync';
import { getCsrfToken } from '@/lib/client-csrf';
import { formatNumber, leanDecimals } from './number-format';

export type UnitCategory = 'weight' | 'volume' | 'count';

export interface MeasurementUnit {
  id: string;
  /** الاسم الكامل (كيلوجرام) */
  name: string;
  /** الرمز المختصر (كجم) */
  symbol: string;
  category: UnitCategory;
  /** الوحدة الأساسية في فئتها */
  isBase: boolean;
  /** معامل التحويل إلى الأساسية: 1 وحدة = factor × الأساسية */
  factor: number;
  /** وضع الاحتواء: الوحدة تحتوي عدداً من وحدة أخرى (علبة تحتوي 12 قطعة) */
  hasContent?: boolean;
  contentQuantity?: number;
  contentUnitId?: string;
  /** وزن/حجم العبوة الواحدة (مثال: العلبة وزنها 25 كجم) — بوحدة وزن/حجم أخرى */
  unitWeight?: number;
  unitWeightUnitId?: string;
}

export const UNIT_CATEGORY_LABELS: Record<UnitCategory, string> = {
  weight: 'وزن',
  volume: 'حجم',
  count: 'عدد',
};

export const UNIT_CATEGORY_ORDER: UnitCategory[] = ['weight', 'volume', 'count'];

export const DEFAULT_UNITS: MeasurementUnit[] = [
  { id: 'kg', name: 'كيلوجرام', symbol: 'كجم', category: 'weight', isBase: true, factor: 1 },
  { id: 'g', name: 'جرام', symbol: 'جم', category: 'weight', isBase: false, factor: 0.001 },
  { id: 'ton', name: 'طن', symbol: 'طن', category: 'weight', isBase: false, factor: 1000 },
  { id: 'l', name: 'لتر', symbol: 'لتر', category: 'volume', isBase: true, factor: 1 },
  { id: 'ml', name: 'ملليلتر', symbol: 'مل', category: 'volume', isBase: false, factor: 0.001 },
  { id: 'pcs', name: 'قطعة', symbol: 'قطعة', category: 'count', isBase: true, factor: 1 },
  {
    id: 'box',
    name: 'علبة',
    symbol: 'علبة',
    category: 'count',
    isBase: false,
    factor: 1,
    hasContent: true,
    contentQuantity: 12,
    contentUnitId: 'pcs',
  },
  {
    id: 'carton',
    name: 'كرتونة',
    symbol: 'كرتونة',
    category: 'count',
    isBase: false,
    factor: 1,
    hasContent: true,
    contentQuantity: 24,
    contentUnitId: 'pcs',
  },
];

const UNITS_KEY = 'bravo_measurement_units_v1';

let units: MeasurementUnit[] = [];

function cloneDefaults(): MeasurementUnit[] {
  return DEFAULT_UNITS.map((u) => ({ ...u }));
}

function sanitizeUnit(u: MeasurementUnit, index: number): MeasurementUnit {
  const category: UnitCategory =
    u.category === 'volume' || u.category === 'count' || u.category === 'weight' ? u.category : 'count';
  const factor = Number(u.factor);
  const contentQuantity = Number(u.contentQuantity);
  const unitWeight = Number(u.unitWeight);
  return {
    id: String(u.id || `unit-${index}-${Date.now()}`),
    name: String(u.name || '').trim() || `وحدة ${index + 1}`,
    symbol: String(u.symbol || '').trim() || String(u.name || '').trim() || `u${index}`,
    category,
    isBase: Boolean(u.isBase),
    factor: Number.isFinite(factor) && factor > 0 ? factor : 1,
    hasContent: Boolean(u.hasContent),
    contentQuantity: Number.isFinite(contentQuantity) && contentQuantity >= 0 ? contentQuantity : undefined,
    contentUnitId: u.contentUnitId ? String(u.contentUnitId) : undefined,
    unitWeight: Number.isFinite(unitWeight) && unitWeight > 0 ? unitWeight : undefined,
    unitWeightUnitId: u.unitWeightUnitId ? String(u.unitWeightUnitId) : undefined,
  };
}

export function initUnits(): MeasurementUnit[] {
  if (typeof window === 'undefined') {
    units = cloneDefaults();
    return units;
  }
  try {
    const raw = localStorage.getItem(UNITS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MeasurementUnit[];
      /* قائمة محفوظة فارغة = المستخدم حذف كل الوحدات؛ لا نُعيد الافتراضية */
      if (Array.isArray(parsed)) {
        units = parsed.map(sanitizeUnit);
        // ضمان وجود أساسية واحدة على الأقل لكل فئة
        for (const cat of UNIT_CATEGORY_ORDER) {
          if (!units.some((u) => u.category === cat && u.isBase)) {
            const first = units.find((u) => u.category === cat);
            if (first) first.isBase = true;
          }
        }
        persist(units);
        return units;
      }
    }
  } catch {
    /* تجاهل واستخدام الافتراضي */
  }
  units = cloneDefaults();
  return units;
}

function persist(next: MeasurementUnit[]): void {
  try {
    localStorage.setItem(UNITS_KEY, JSON.stringify(next));
    pushLocalSetting(UNITS_KEY);
  } catch {
    /* تجاهل أخطاء التخزين */
  }
}

export function getUnits(): MeasurementUnit[] {
  /* أول قراءة: نحمّل من التخزين المحلي مرة واحدة بدل ما تفضل فاضية */
  if (!units.length && typeof window !== 'undefined') return initUnits();
  return units;
}

/**
 * يحفظ قائمة كاملة بعد تطهير القيم.
 *
 * قاعدة الأساسية الواحدة لكل فئة تُفرض هنا مركزيًا:
 * - لو وصلت أكثر من أساسية في فئة (المستخدم عيّن واحدة جديدة دون إلغاء
 *   القديمة) تغلب **الأخيرة** في القائمة، لا الأولى — وإلا تعيين أساسية
 *   جديدة من شاشة الإعدادات لا يعمل أبدًا ما دامت القديمة قبلها.
 * - عند تغيير الأساسية تُعاد معايرة معاملات الفئة بقسمتها على معامل
 *   الأساسية الجديدة القديم (الجرام 0.001 مقابل الكيلو ← الكيلو يصبح
 *   1000 مقابل الجرام)، وإلا تظهر «1 كجم = 1 جم». وحدات الاحتواء
 *   تتبع وحدة محتواها تلقائيًا فلا تُقسم مرتين.
 * - معامل الأساسية نفسها = 1 دائمًا.
 * `rescaleBaseChange:false` لاستعادة الافتراضية (قائمة جديدة كليًا بمعاملاتها).
 */
export function saveUnits(
  next: MeasurementUnit[],
  opts: { rescaleBaseChange?: boolean } = {},
): MeasurementUnit[] {
  const previous = units;
  const sanitized = next.map(sanitizeUnit);
  for (const u of sanitized) {
    const target = u.unitWeightUnitId ? sanitized.find((x) => x.id === u.unitWeightUnitId) : undefined;
    if (u.unitWeight != null && (!target || (target.category !== 'weight' && target.category !== 'volume'))) {
      u.unitWeight = undefined;
      u.unitWeightUnitId = undefined;
    }
    /* علاقة احتواء دائرية/ذاتية تُفصل بدل ما تلفّ الحسابات للأبد */
    if (u.hasContent && (!u.contentUnitId || u.contentUnitId === u.id || !sanitized.some((x) => x.id === u.contentUnitId))) {
      u.hasContent = false;
      u.contentQuantity = undefined;
      u.contentUnitId = undefined;
    }
  }
  for (const cat of UNIT_CATEGORY_ORDER) {
    const inCat = sanitized.filter((u) => u.category === cat);
    if (!inCat.length) continue;
    const bases = inCat.filter((u) => u.isBase);
    const base = bases.length ? bases[bases.length - 1] : inCat[0];
    for (const u of inCat) u.isBase = u.id === base.id;

    const prevBase = previous.find((u) => u.category === cat && u.isBase);
    const baseChanged = !prevBase || prevBase.id !== base.id;
    if (baseChanged && opts.rescaleBaseChange !== false && previous.length) {
      /* معامل الأساسية الجديدة بالنسبة للقديمة: من القائمة السابقة إن وُجدت
         (تعديل/حذف الأساسية)، وإلا من قيمتها الواصلة (وحدة جديدة كأساسية
         معاملها الواصل محسوب مقابل القديمة). */
      const prevSelf = previous.find((u) => u.id === base.id);
      /* وحدة نُقلت من فئة أخرى: معاملها القديم محسوب مقابل أساسية فئتها
         السابقة فلا يصلح مقسومًا هنا — معاملها الواصل هو المقسوم. */
      const divisor =
        prevSelf && prevSelf.category === cat ? effectiveFactorOf(prevSelf, previous) : base.factor;
      if (Number.isFinite(divisor) && divisor > 0 && divisor !== 1) {
        for (const u of inCat) {
          if (u.id === base.id) continue;
          const contentUnit = u.hasContent && u.contentUnitId
            ? sanitized.find((x) => x.id === u.contentUnitId)
            : undefined;
          /* الاحتواء داخل نفس الفئة يتبع محتواه المعاد معايرته تلقائيًا */
          if (contentUnit && contentUnit.category === cat) continue;
          u.factor = u.factor / divisor;
        }
      }
    }
    base.factor = 1;
  }
  units = sanitized;
  if (typeof window !== 'undefined') {
    persist(units);
    /* نعلن عن التغيير عشان كل الـUnitSelect والشارات تتحدّث فورًا */
    window.dispatchEvent(new Event('measurement-units-updated'));
  }
  return units;
}

export function unitById(id: string): MeasurementUnit | undefined {
  return units.find((u) => u.id === id);
}

export function baseUnitOf(category: UnitCategory): MeasurementUnit | undefined {
  return units.find((u) => u.category === category && u.isBase);
}

/** عامل الوحدة محسوباً حتى الاحتواء، متداخلًا (كرتونة 12 علبة × علبة 12 قطعة = 144) */
function effectiveFactorOf(u: MeasurementUnit, list: MeasurementUnit[], seen = new Set<string>()): number {
  if (u.hasContent && u.contentUnitId && !seen.has(u.id)) {
    const c = list.find((x) => x.id === u.contentUnitId);
    if (c) {
      seen.add(u.id);
      return (u.contentQuantity ?? 0) * effectiveFactorOf(c, list, seen);
    }
  }
  return Number(u.factor) || 1;
}

export function effectiveFactor(u: MeasurementUnit): number {
  return effectiveFactorOf(u, units.length ? units : [u]);
}

/**
 * مزامنة الوحدات مع قاعدة البيانات — مسار واحد لكل الشاشات
 * (الإعدادات، نماذج المواد، قوائم الوحدات) بجلسة + CSRF.
 * يُرجع جسم الرد عند النجاح (فيه ids قاعدة البيانات) أو null عند الفشل؛
 * الحفظ المحلي يبقى هو الأساس ولا تتعطل الواجهة.
 */
export async function syncUnitsToDb(
  local: MeasurementUnit[],
  deleteMissing = false,
): Promise<{ data?: Array<{ id: string; symbol: string }> } | null> {
  try {
    const csrf = await getCsrfToken();
    if (!csrf) return null;
    const payload = local.map((u) => ({
      id: u.id,
      name: u.name,
      symbol: u.symbol,
      type: u.category,
      isBase: u.isBase,
      conversionFactor: effectiveFactorOf(u, local),
    }));
    const res = await fetch('/api/units/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ units: payload, deleteMissing }),
    });
    if (!res.ok) return null;
    const json = (await res.json().catch(() => null)) as
      | { success?: boolean; failed?: unknown[]; data?: Array<{ id: string; symbol: string }> }
      | null;
    /* نجاح جزئي (failed[]) يُعامل كفشل حتى يُنبَّه المستخدم بدل الصمت */
    if (!json || json.success === false || (Array.isArray(json.failed) && json.failed.length > 0)) return null;
    return json;
  } catch {
    return null;
  }
}

export function formatFactor(f: number): string {
  return formatNumber(f, leanDecimals(f));
}