import { effectiveFactor, getUnits } from './measurement-units';
import { formatDigits } from './number-format';

export {
  formatNumber,
  formatWeight,
  formatCurrency,
  formatDigits,
  getProgramCurrencyName,
  parseLocalizedNumber,
  getNumberLocale,
  setNumberLocale,
  initNumberLocale,
  type NumberLocale,
} from './number-format';

export { formatDate, formatDateTime } from './display-format';

// حساب كمية المادة بناءً على النسبة وحجم الطلبية
export function calculateQuantityFromPercentage(
  batchSize: number,
  percentage: number
): number {
  return (batchSize * percentage) / 100;
}

// حساب تكلفة المادة
export function calculateMaterialCost(
  quantity: number,
  pricePerUnit: number
): number {
  return quantity * pricePerUnit;
}

// ضبط نسب مئوية بحيث يكون مجموعها يساوي 100.00 بالضبط (بدقة منزلتين عشريتين)
// باستخدام طريقة "أكبر باقٍ" (Largest Remainder Method) على أساس 10000 جزء.
export function normalizePercentages(values: number[]): number[] {
  const total = values.reduce((s, v) => s + (v >= 0 ? v : 0), 0);
  if (total <= 0) return values.map(() => 0);
  const scale = 10000;
  const raw = values.map((v) => ((v >= 0 ? v : 0) / total) * scale);
  const floor = raw.map((x) => Math.floor(x));
  const order = raw
    .map((x, i) => ({ i, frac: x - Math.floor(x) }))
    .sort((a, b) => b.frac - a.frac);
  const result = [...floor];
  let remaining = scale - result.reduce((s, x) => s + x, 0);
  let k = 0;
  while (remaining > 0) {
    result[order[k % order.length].i] += 1;
    remaining--;
    k++;
  }
  return result.map((x) => x / 100);
}

// التحقق من صحة مجموع النسب
export function validatePercentageSum(percentages: number[]): {
  valid: boolean;
  sum: number;
  message: string;
} {
  const sum = percentages.reduce((acc, p) => acc + p, 0);
  const roundedSum = Math.round(sum * 100) / 100;
  
  if (Math.abs(roundedSum - 100) < 0.01) {
    return { valid: true, sum: roundedSum, message: 'مجموع النسب صحيح (100%)' };
  } else if (roundedSum < 100) {
    return { valid: false, sum: roundedSum, message: `مجموع النسب أقل من 100% (${roundedSum}%)` };
  } else {
    return { valid: false, sum: roundedSum, message: `مجموع النسب أكبر من 100% (${roundedSum}%)` };
  }
}

// حساب التكلفة الإجمالية للإنتاج
export function calculateTotalProductionCost(costs: {
  rawMaterials: number;
  packaging: number;
  labor: number;
  electricity: number;
  water: number;
  transport: number;
  overhead: number;
  other: number;
}): number {
  return Object.values(costs).reduce((sum, cost) => sum + cost, 0);
}

// التحقق من توفر المخزون
export function checkStockAvailability(
  availableQuantity: number,
  requiredQuantity: number
): {
  available: boolean;
  shortage: number;
} {
  if (availableQuantity >= requiredQuantity) {
    return { available: true, shortage: 0 };
  }
  return {
    available: false,
    shortage: requiredQuantity - availableQuantity,
  };
}

// ── تحويل الوحدات وحساب التكلفة لكل منتج ────────────────────────────────────
// عامل التحويل إلى الوحدة الأساسية للعائلة (كجم للوزن / لتر للحجم)
const TO_BASE_FACTOR: Record<string, number> = {
  'طن': 1000,
  'كجم': 1,
  'جم': 0.001,
  'ملجم': 0.000001,
  'لتر': 1,
  'مل': 0.001,
};

export function toBaseFactor(unit: string): number {
  /* إعدادات وحدات القياس هي المصدر الأول — أي تعديل في المعامل أو وحدة
     جديدة مضافة من شاشة الإعدادات ينعكس هنا فورًا، والخريطة القديمة احتياطية. */
  const key = String(unit ?? '').trim().toLowerCase();
  const found = getUnits().find(
    (u) =>
      String(u.symbol).trim().toLowerCase() === key ||
      String(u.id).trim().toLowerCase() === key ||
      String(u.name).trim().toLowerCase() === key,
  );
  if (found) return effectiveFactor(found) || 1;
  return TO_BASE_FACTOR[unit] ?? 1;
}
