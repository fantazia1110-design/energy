/* ═══ currency المركزي — ملفات مدموجة في currency.ts (بانر باسم كل ملف أصلي). ═══ */

import { formatNumber, getCsrfToken, leanDecimals, pushLocalSetting, DEFAULT_CURRENCY_CODE } from '@/lib/core';

/* ═════════ src/lib/currency-code.ts (مدمج) ═════════ */
/** رمز العملة الافتراضية — مصدر واحد مستقل، بلا تبعية دائرية بين
 *  number-format و currencies (اللي كانت بتخلي شاشة الإعدادات تفشل في الإنتاج). */
export { DEFAULT_CURRENCY_CODE };


/* ═════════ src/lib/currency-symbol.ts (مدمج) ═════════ */
/**
 * تطبيع رموز العملات لتكون قابلة للتخزين في قاعدة البيانات (ترميز Windows-1256).
 *
 * بعض الرموز الحديثة (مثل ₺ التركية، ₹ الهندية، ₽ الروسية) غير ممثّلة في ترميز
 * WIN1256، ويؤدي إدخالها إلى فشل الاستعلام:
 *   character ... has no equivalent in encoding "WIN1256"
 * لذلك نحوّل الرمز إلى صيغة آمنة (باتباع الكود اللاتيني عند تعذّر الترميز) بدلاً
 * من إسقاط عملية المزامنة بالكامل.
 */

/** محارف إضافية موجودة في Windows-1256 خارج نطاقات ASCII واللاتيني (0x80–0x9F). */
const WIN1256_EXTRA = new Set<number>([
  0x20ac, // € يورو
  0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6, 0x2030, 0x0160,
  0x2039, 0x0152, 0x017d, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2013,
  0x2014, 0x02dc, 0x2122, 0x0161, 0x203a, 0x0153, 0x017e, 0x0178,
]);

/** هل يمكن تمثيل نقطة الترميز هذه داخل Windows-1256؟ */
function isWin1256CodePoint(cp: number): boolean {
  if (cp === 0x09 || cp === 0x0a || cp === 0x0d) return true;
  if (cp >= 0x20 && cp <= 0x7e) return true; // ASCII المرئي
  if (cp >= 0x00a0 && cp <= 0x00ff) return true; // اللاتيني الإضافي
  if (cp >= 0x0600 && cp <= 0x06ff) return true; // الكتلة العربية
  return WIN1256_EXTRA.has(cp);
}

/**
 * يعيد رمز عملة آمناً للتخزين: يحذف المحارف غير المدعومة، وإن لم يبقَ شيء
 * يستخدم كود العملة (مثل TRY) كبديل. الطول الأقصى 20 كما في المخطط.
 */
export function sanitizeCurrencySymbol(symbol: string, fallbackCode: string): string {
  let out = '';
  for (const ch of (symbol ?? '').trim()) {
    const cp = ch.codePointAt(0) ?? 0;
    if (isWin1256CodePoint(cp)) out += ch;
  }
  out = out.trim();
  const fallback = (fallbackCode ?? '').trim();
  if (!out) out = fallback;
  return out.slice(0, 20);
}
