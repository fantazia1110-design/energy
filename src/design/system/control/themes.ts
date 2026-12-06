import type { ThemePreset } from './types';

/**
 * BRAVO — الثيمات الفاخرة الستة.
 * كل ثيم يحدد: خلفية أساسية/سطح/مرتفعة + لونين للتمييز + ألوان النص والحدود.
 * لا يُكرَّر أي لون في الشاشات: البطاقات تقرأ `THEME_BY_ID[preset]`.
 */
export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'dark_luxury', nameAr: 'الداكن الفاخر', nameEn: 'Dark Luxury', mode: 'dark',
    bgBase: '#080A10', bgSurface: '#10141F', bgElevated: '#171C2B',
    accent: '#D4AF37', accentSecondary: '#38BDF8',
    textPrimary: '#F8FAFC', textSecondary: '#A8B3C7', border: '#232A3A',
  },
  {
    id: 'royal_purple', nameAr: 'البنفسجي الملكي', nameEn: 'Royal Purple', mode: 'dark',
    bgBase: '#0B0714', bgSurface: '#140E24', bgElevated: '#1E1535',
    accent: '#A855F7', accentSecondary: '#E9C46A',
    textPrimary: '#F5F3FF', textSecondary: '#B4A9D6', border: '#2A2044',
  },
  {
    id: 'professional_blue', nameAr: 'الأزرق الاحترافي', nameEn: 'Professional Blue', mode: 'dark',
    bgBase: '#060D1A', bgSurface: '#0D182C', bgElevated: '#13233F',
    accent: '#3B82F6', accentSecondary: '#38BDF8',
    textPrimary: '#F0F6FF', textSecondary: '#A9BCD6', border: '#1B2C46',
  },
  {
    id: 'emerald', nameAr: 'الزمردي', nameEn: 'Emerald', mode: 'dark',
    bgBase: '#05110D', bgSurface: '#0A1E17', bgElevated: '#112D23',
    accent: '#10B981', accentSecondary: '#D4AF37',
    textPrimary: '#ECFDF5', textSecondary: '#A7C9BA', border: '#15352A',
  },
  {
    id: 'black_gold', nameAr: 'أسود وذهبي', nameEn: 'Black & Gold', mode: 'dark',
    bgBase: '#040404', bgSurface: '#0D0C0A', bgElevated: '#171410',
    accent: '#F5C451', accentSecondary: '#D97706',
    textPrimary: '#FAFAF9', textSecondary: '#C9BFAC', border: '#2A241A',
  },
  {
    id: 'light_professional', nameAr: 'الفاتح الاحترافي (هوية البرنامج)', nameEn: 'Light Professional', mode: 'light',
    bgBase: '#F0F4F8', bgSurface: '#FFFFFF', bgElevated: '#F8FAFC',
    accent: '#6D28D9', accentSecondary: '#8B5CF6', accentDeep: '#5B21B6', secondary: '#10B981',
    textPrimary: '#0F172A', textSecondary: '#475569', border: '#E2E8F0',
  },
];

export const THEME_BY_ID: Record<string, ThemePreset> = Object.fromEntries(
  THEME_PRESETS.map((t) => [t.id, t]),
);

export const DEFAULT_THEME_ID = 'light_professional';
