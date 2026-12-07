import type { ThemePreset } from './types';
import { P } from '@/design/system/palette';

/**
 * BRAVO — الثيمات الفاخرة الستة.
 * كل ثيم يحدد: خلفية أساسية/سطح/مرتفعة + لونين للتمييز + ألوان النص والحدود.
 * لا يُكرَّر أي لون في الشاشات: البطاقات تقرأ `THEME_BY_ID[preset]`.
 */
/**
 * BRAVO — ثيم واحد موحّد.
 * كانت المنصة فيها 6 ثيمات (5 داكنة) فتطلع الشاشات بأشكال غير متناسقة.
 * القرار: ثيم فاتح واحد فقط، والتمييز بيجي من **لون القسم** (`--sc`) لا من ثيم عام.
 * نحتفظ بالمصفوفة بشكلها حتى تظل بقية الملفات (ControlCenter/policy) تقرأ من
 * نفس المصدر بلا تغيير في الشكل. (ThemeStudio القديم اتشال في B61.)
 */
export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'light_professional', nameAr: 'الفاتح الموحّد (هوية البرنامج)', nameEn: 'Unified Light', mode: 'light',
    bgBase: P['f0f4f8'], bgSurface: P['ffffff'], bgElevated: P['f8fafc'],
    accent: P['6d28d9'], accentSecondary: P['8b5cf6'], accentDeep: P['5b21b6'], secondary: P['10b981'],
    textPrimary: P['0f172a'], textSecondary: P['475569'], border: P['e2e8f0'],
  },
];

export const THEME_BY_ID: Record<string, ThemePreset> = Object.fromEntries(
  THEME_PRESETS.map((t) => [t.id, t]),
);

export const DEFAULT_THEME_ID = 'light_professional';
