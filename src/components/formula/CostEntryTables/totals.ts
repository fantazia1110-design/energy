/**
 * أدوات بنود التكاليف التشغيلية — تحويل مدخلات الجدول إلى أرقام وتجميع أنواعها.
 *
 * الحدود: هذه أدوات عرض/إدخال لجداول التشغيل فقط (تسمح بنص عربي وأرقام محلية
 * وتصفّر ما لا يُقرأ). أما **معادلات التكلفة والهامش** فمصدرها الوحيد
 * `src/domain/costing` — لا تُضف هنا حسابًا ماليًا.
 *
 * رفض السالب: حقول بنود التشغيل ترفض القيمة السالبة برسالة تحقق صريحة في
 * `view.tsx` (قرار المالك). `nonNeg` هنا تبقى حارسًا داخليًا للمجاميع القادمة
 * من بيانات قديمة محفوظة، لا مسار إدخال.
 */

export type CostKind = 'fixed' | 'variable' | 'semi';

/** أي قيمة → رقم آمن (NaN/Infinity/null/undefined → 0) */
export function num(v: unknown): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/,/g, ''));
  return Number.isFinite(n) ? n : 0;
}

/** رقم غير سالب (للكميات والأسعار والمجاميع) */
export function nonNeg(v: unknown): number {
  return Math.max(0, num(v));
}

/** مجاميع التكلفة حسب النوع — تُستخدم لتجميع كل جدول */
export interface KindTotals {
  fixed: number;
  variable: number;
  semi: number;
  total: number;
}

export function emptyKindTotals(): KindTotals {
  return { fixed: 0, variable: 0, semi: 0, total: 0 };
}

/** يدمج عدة مجاميع نوعية في مجموع واحد */
export function mergeKinds(...parts: KindTotals[]): KindTotals {
  const out = emptyKindTotals();
  for (const p of parts) {
    out.fixed += nonNeg(p.fixed);
    out.variable += nonNeg(p.variable);
    out.semi += nonNeg(p.semi);
  }
  out.total = out.fixed + out.variable + out.semi;
  return out;
}

/** النسبة المئوية لجزء من كل (0-100، صفر عند إجمالي صفر) */
export function sharePct(part: unknown, total: unknown): number {
  const t = num(total);
  if (t <= 0) return 0;
  const p = (nonNeg(part) / t) * 100;
  return Math.min(100, Math.max(0, p));
}

/** نسبة محصورة بين 0 و 100 */
export function clampPct(v: unknown): number {
  return Math.min(100, Math.max(0, num(v)));
}
