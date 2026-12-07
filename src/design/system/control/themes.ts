import type { ThemePreset } from './types';

/**
 * BRAVO — الثيمات الفاخرة الستة.
 * كل ثيم يحدد: خلفية أساسية/سطح/مرتفعة + لونين للتمييز + ألوان النص والحدود.
 * لا يُكرَّر أي لون في الشاشات: البطاقات تقرأ `THEME_BY_ID[preset]`.
 */
/**
 * BRAVO — ثيم واحد موحّد.
 * كانت المنصة فيها 6 ثيمات (5 داكنة) فتطلع الشاشات بأشكال غير متناسقة.
 * القرار: ثيم فاتح واحد فقط، والتمييز بيجي من **لون القسم** (`--sc`) لا من ثيم عام.
 * نحتفظ بالمصفوفة بشكلها حتى تظل بقية الملفات (ControlCenter/ThemeStudio/policy)
 * تقرأ من نفس المصدر بلا تغيير في الشكل.
 */
export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'light_professional', nameAr: 'الفاتح الموحّد (هوية البرنامج)', nameEn: 'Unified Light', mode: 'light',
    bgBase: '#F0F4F8', bgSurface: '#FFFFFF', bgElevated: '#F8FAFC',
    accent: '#6D28D9', accentSecondary: '#8B5CF6', accentDeep: '#5B21B6', secondary: '#10B981',
    textPrimary: '#0F172A', textSecondary: '#475569', border: '#E2E8F0',
  },
];

export const THEME_BY_ID: Record<string, ThemePreset> = Object.fromEntries(
  THEME_PRESETS.map((t) => [t.id, t]),
);

export const DEFAULT_THEME_ID = 'light_professional';
