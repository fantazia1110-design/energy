/**
 * سياسات التقريب المسماة — كل سياسة دالة واحدة قابلة للاختبار.
 *
 * القاعدة المعتمدة (قرار المالك): الحساب النقي يحتفظ بالدقة الكاملة، والتقريب
 * يحدث **عند الحد الذي يستهلك الناتج** (عرض/تخزين) لا داخل المعادلة.
 */
import { CostingError } from './amounts';

/** تقريب لعدد منازل محدّد — نفس سلوك `Math.round(x * 10^d) / 10^d`. */
export function roundTo(value: number, digits: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new CostingError('القيمة المطلوب تقريبها غير صالحة.');
  }
  if (!Number.isInteger(digits) || digits < 0 || digits > 10) {
    throw new CostingError('عدد المنازل المطلوب للتقريب غير صالح.');
  }
  const factor = Math.pow(10, digits);
  return Math.round(value * factor) / factor;
}

/**
 * سياسة تقريب المال في هذا البرنامج: منزلتان.
 * تُستخدم عند حدود العرض والتخزين فقط — لا تُطبَّق على نتائج وسيطة.
 */
export function roundMoney(value: number): number {
  return roundTo(value, 2);
}
