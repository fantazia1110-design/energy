/* ============================================================
   نموذج/أدوات تركيبة المنتج — مُستخرجة كما هي من FormulaFormView.tsx
   (دوال نقية فقط؛ الثوابت التي تحوي ألوانًا والمكوّنات ذات الأنماط
    تبقى في الملف الأصلي لأنها ضمن ميزانية الأنماط القديمة في eslint)
   ============================================================ */
import { UNIT_G, UNIT_KG } from '@/lib/unit-defaults';
import { toBaseFactor } from '@/lib/utils';
import type { FormulaIngredient } from '@/lib/formula-store';

export function hexToRgb(hex: string) {
  const m = hex.replace('#', '');
  const full = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

// توحيد المكونات لوضع التجربة: الوزن بالجرام والسعر للكيلو
export function normalizeToTrial(ing: FormulaIngredient): FormulaIngredient {
  const qty = ing.quantity || 0;
  const price = ing.price ?? 0;
  if ((ing.materialUnit || '') === UNIT_G) {
    return { ...ing, materialUnit: UNIT_G, priceUnit: UNIT_KG, price };
  }
  const factor = toBaseFactor(ing.materialUnit || UNIT_KG) || 1;
  const grams = qty > 0 ? Math.round(qty * factor * 1000 * 100) / 100 : 0;
  const perKg = factor > 0 ? Math.round((price / factor) * 100) / 100 : price;
  return { ...ing, quantity: grams, materialUnit: UNIT_G, price: perKg, priceUnit: UNIT_KG };
}

export function round2(n: number) { return Math.round(n * 100) / 100; }

// الكمية تُختزن بالجرام دائمًا، والعرض يتحول حسب وحدة القياس المختارة من الأعلى
export const gramsPerUnit = (unit?: string) => (toBaseFactor(unit || UNIT_G) || 1) * 1000;
export const round4 = (n: number) => Math.round(n * 10000) / 10000;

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
