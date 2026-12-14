/* ============================================================
   نموذج/أدوات تركيبة المنتج — مُستخرجة كما هي من FormulaFormView.tsx
   (دوال نقية فقط؛ الثوابت التي تحوي ألوانًا والمكوّنات ذات الأنماط
    تبقى في الملف الأصلي لأنها ضمن ميزانية الأنماط القديمة في eslint)
   ============================================================ */
import { UNIT_G, UNIT_KG } from '@/lib/unit-defaults';
import { resolveUnit } from '@/lib/utils';
import { resolveMaterialLine } from '@/domain/costing/material-line';
import type { FormulaIngredient } from '@/lib/formula-store';
import { round2, round4 } from '@/lib/round';

export function hexToRgb(hex: string) {
  const m = hex.replace('#', '');
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/** معامل الوحدة الأساسي — الوحدات المعروفة فقط، وnull للمجهولة أو الفارغة (لا افتراضي 1) */
export function unitFactorOf(unit?: string): number | null {
  const res = resolveUnit(unit ?? '');
  return res.known ? res.factor : null;
}

/** جرامات الوحدة الواحدة — null يعني وحدة غير معروفة: لا تحويل ولا رقم مخترع */
export function gramsPerUnitOf(unit?: string): number | null {
  const f = unitFactorOf(unit);
  return f === null ? null : f * 1000;
}

/** جرامات الوحدة الواحدة **للعرض فقط** — لا يُستخدم في أي مسار مالي أو تخزين */
export const gramsPerUnit = (unit?: string) => gramsPerUnitOf(unit) ?? 1000;

// توحيد المكونات لوضع التجربة: الوزن بالجرام والسعر للكيلو
export function normalizeToTrial(ing: FormulaIngredient): FormulaIngredient {
  const qty = ing.quantity || 0;
  const price = ing.price ?? 0;
  if ((ing.materialUnit || '') === UNIT_G) {
    return { ...ing, materialUnit: UNIT_G, priceUnit: UNIT_KG, price };
  }
  const factor = unitFactorOf(ing.materialUnit);
  /* وحدة غير معروفة أو فارغة: السطر يبقى كما هو — لا تحويل صامت بمعامل 1 */
  if (factor === null) return ing;
  const grams = qty > 0 ? Math.round(qty * factor * 1000 * 100) / 100 : 0;
  const perKg = factor > 0 ? Math.round((price / factor) * 100) / 100 : price;
  return { ...ing, quantity: grams, materialUnit: UNIT_G, price: perKg, priceUnit: UNIT_KG };
}

/** تكلفة سطر خامة من الكمية والوحدة والسعر الحاليين — null عند سطر غير صالح */
export function ingredientLineCost(quantityInUnit: number, unit: string | undefined, pricePerKg: number) {
  return resolveMaterialLine({ quantity: quantityInUnit, price: pricePerKg, factor: unitFactorOf(unit) });
}

// تنظيف سطر «طريقة العمل» من تكرار العنوان (طريقة العمل — طريقة العمل — …)
export function cleanMethodLine(line: string): string {
  const t = line.trim();
  if (!t) return '';
  const sep = t.indexOf('—');
  const hasSep = sep > 0;
  let rest = t;
  if (hasSep) {
    const title = t.slice(0, sep).trim();
    if (title === 'طريقة العمل') rest = t.slice(sep + 1).trim();
  }
  while (rest.startsWith('طريقة العمل —')) rest = rest.slice('طريقة العمل'.length + 3).trim();
  return rest;
}
