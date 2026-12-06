// ============================================================
// وحدات القياس — النموذج + الحفظ في التخزين المحلي + المساعدات
// ============================================================

import { pushLocalSetting } from '@/lib/settings-sync';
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
      if (Array.isArray(parsed) && parsed.length) {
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

/** يحفظ قائمة كاملة بعد تطهير القيم */
export function saveUnits(next: MeasurementUnit[]): MeasurementUnit[] {
  // ضمان أساسية واحدة لكل فئة
  const sanitized = next.map(sanitizeUnit);
  for (const u of sanitized) {
    const target = u.unitWeightUnitId ? sanitized.find((x) => x.id === u.unitWeightUnitId) : undefined;
    if (u.unitWeight != null && (!target || (target.category !== 'weight' && target.category !== 'volume'))) {
      u.unitWeight = undefined;
      u.unitWeightUnitId = undefined;
    }
  }
  for (const cat of UNIT_CATEGORY_ORDER) {
    const bases = sanitized.filter((u) => u.category === cat && u.isBase);
    if (bases.length > 1) {
      bases.slice(1).forEach((u) => (u.isBase = false));
    }
    if (!sanitized.some((u) => u.category === cat && u.isBase)) {
      const first = sanitized.find((u) => u.category === cat);
      if (first) first.isBase = true;
    }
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

/** عامل الوحدة محسوباً حتى الاحتواء (1 علبة = 12 قطعة) */
export function effectiveFactor(u: MeasurementUnit): number {
  if (u.hasContent && u.contentUnitId) {
    const c = unitById(u.contentUnitId);
    const cf = c ? c.factor : 1;
    return (u.contentQuantity ?? 0) * cf;
  }
  return Number(u.factor) || 1;
}

export function formatFactor(f: number): string {
  return formatNumber(f, leanDecimals(f));
}