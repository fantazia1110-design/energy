/* ============================================================
   أدوات عرض المواد الخام — مُستخرجة كما هي من RawMaterialsView.tsx
   (دوال نقية فقط؛ الثوابت التي تحوي ألوانًا تبقى في الملف الأصلي
    لأنها ضمن ميزانية الأنماط القديمة في eslint)
   ============================================================ */
import { currentLocale, getLocalizedName } from '@/lib/localization';
import { formatNumber } from '@/lib/utils';
import type { MaterialNameField } from '@/lib/material-name-display';
import type { RawMaterial } from '@/lib/raw-materials-sample';

/** يفصل الاسم الرئيسي عن أي اسم إضافي داخل أقواس ليعرض الاسم الرئيسي واضحاً */
export function splitMainName(raw: string): { main: string; extra?: string } {
  const trimmed = (raw || '').trim();
  const match = trimmed.match(/^\s*([^()]+?)\s*\(([^)]+)\)\s*$/);
  if (match && match[1].trim()) {
    return { main: match[1].trim(), extra: match[2].trim() };
  }
  return { main: trimmed || '—' };
}

export function compareMaterialCodes(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

/**
 * الأسماء كما تظهر في الخلية:
 *  · الوضع العادي: الأسماء المختارة من الإعدادات فقط — الأول هو الأساسي (عربي أولاً
 *    لأن البرنامج عربي RTL، وإلا بالترتيب: عربي ← إنجليزي ← علمي ← INCI).
 *  · وضع البحث: بيعرض كل الأسماء المتاحة بغض النظر عن الإعدادات — عشان
 *    المستخدم يشوف أنهي اسم طابق البحث.
 */
/*
 * ترتيب أولوية الأسماء حسب اللغة الحالية للواجهة:
 *  · واجهة عربية ← الاسم العربي هو الافتراضي
 *  · واجهة إنجليزية/فرنسية ← الاسم الإنجليزي هو الافتراضي
 */
export function nameOrderForLocale(locale: string): MaterialNameField[] {
  return locale === 'en' || locale === 'fr'
    ? ['en', 'ar', 'sci', 'inci']
    : ['ar', 'en', 'sci', 'inci'];
}

export const NAME_ORDER: MaterialNameField[] = nameOrderForLocale(currentLocale);

export interface NameEntry {
  field: MaterialNameField;
  main: string;
  extra?: string;
  full: string;
}

/**
 * الاسم الوحيد اللي يظهر في خلية الجدول:
 * أول اسم مفعّل في الإعدادات ومتوفّر فعلاً في المادة —
 * بالترتيب: العربي ← الإنجليزي ← العلمي ← INCI.
 * مفيش أكتر من اسم واحد في الجدول عمداً.
 */
export function pickMaterialName(item: RawMaterial, enabled: MaterialNameField[]): NameEntry | null {
  const fullByField: Record<MaterialNameField, string> = {
    ar: getLocalizedName(item.name).trim(),
    en: typeof item.name === 'object' ? (item.name.en || '').trim() : '',
    sci: (item.scientificName || '').trim(),
    inci: (item.inciName || '').trim(),
  };

  const field = NAME_ORDER.find((f) => enabled.includes(f) && fullByField[f]);
  if (!field) return null;

  const full = fullByField[field];
  const { main, extra } = splitMainName(full);
  return { field, main: main || full, extra, full };
}

/**
 * تنسيق أرقام السعر والكمية:
 * - رقم صحيح (95 / 250) → من غير كسور تمامًا، مش 95.000
 * - فيه كسور (12.5) → خانتين عشريتين بس
 * التنسيقROC بـ formatNumber عادي (آلاف/فاصلة/أرقام عربية) حسب إعدادات البرنامج
 */
export function formatSmartAmount(value: number): string {
  if (!Number.isFinite(value)) return formatNumber(0);
  const rounded = Math.round(value * 100) / 100;
  return formatNumber(rounded, Number.isInteger(rounded) ? 0 : 2);
}
