import type { FontOption } from './types';

/**
 * BRAVO — استوديو الخطوط والأرقام.
 * 6 خطوط عربية للنصوص + 7 خطوط مستقلة للأرقام المالية.
 * الخطوط تُحمَّل من Google Fonts مرة واحدة عند فتح الاستوديو (رابط واحد)،
 * والتبديل يتم عبر متغيري CSS: --font-ui و --font-num.
 */
export const UI_FONTS: FontOption[] = [
  { id: 'ibm_plex', labelAr: 'IBM Plex عربي', labelEn: 'IBM Plex Arabic', stack: '"IBM Plex Sans Arabic", var(--font-ar), sans-serif', tracking: '0', google: 'IBM+Plex+Sans+Arabic:wght@400;500;600;700' },
  { id: 'tajawal', labelAr: 'تجوّل (Tajawal)', labelEn: 'Tajawal', stack: 'Tajawal, var(--font-ar), sans-serif', tracking: '0', google: 'Tajawal:wght@400;500;700;800' },
  { id: 'almarai', labelAr: 'المراعي (Almarai)', labelEn: 'Almarai', stack: 'Almarai, var(--font-ar), sans-serif', tracking: '0', google: 'Almarai:wght@400;700;800' },
  { id: 'cairo', labelAr: 'كايرو (Cairo)', labelEn: 'Cairo', stack: 'Cairo, var(--font-ar), sans-serif', tracking: '0', google: 'Cairo:wght@400;500;600;700' },
  { id: 'rubik', labelAr: 'روبيك (Rubik)', labelEn: 'Rubik', stack: 'Rubik, var(--font-ar), sans-serif', tracking: '0', google: 'Rubik:wght@400;500;600;700' },
  { id: 'noto_kufi', labelAr: 'نوتو كوفي', labelEn: 'Noto Kufi Arabic', stack: '"Noto Kufi Arabic", var(--font-ar), sans-serif', tracking: '0', google: 'Noto+Kufi+Arabic:wght@400;500;700' },
];

export const NUM_FONTS: FontOption[] = [
  { id: 'inter', labelAr: 'Inter مالي', labelEn: 'Inter', stack: 'Inter, var(--font-ar), sans-serif', tracking: '-0.01em', google: 'Inter:wght@400;500;600;700' },
  { id: 'ibm_plex', labelAr: 'IBM Plex', labelEn: 'IBM Plex Sans', stack: '"IBM Plex Sans", Inter, sans-serif', tracking: '-0.005em', google: 'IBM+Plex+Sans:wght@400;500;600' },
  { id: 'dm_sans', labelAr: 'DM Sans', labelEn: 'DM Sans', stack: '"DM Sans", Inter, sans-serif', tracking: '-0.01em', google: 'DM+Sans:wght@400;500;700' },
  { id: 'jakarta', labelAr: 'Plus Jakarta', labelEn: 'Plus Jakarta Sans', stack: '"Plus Jakarta Sans", Inter, sans-serif', tracking: '-0.01em', google: 'Plus+Jakarta+Sans:wght@400;500;600;700' },
  { id: 'rubik', labelAr: 'Rubik', labelEn: 'Rubik', stack: 'Rubik, Inter, sans-serif', tracking: '0em', google: 'Rubik:wght@400;500;600' },
  { id: 'inherit', labelAr: 'نفس خط النظام', labelEn: 'Inherit UI font', stack: 'var(--font-ui, var(--font-ar))', tracking: '0em', google: '' },
  { id: 'mono', labelAr: 'JetBrains Mono', labelEn: 'JetBrains Mono', stack: '"JetBrains Mono", ui-monospace, monospace', tracking: '-0.02em', google: 'JetBrains+Mono:wght@400;500;600' },
];

/** أسماء المواصفة الرسمية للاستوديو: 6 إعدادات لخط الواجهة و7 لخط الأرقام. */
export const UI_FONT_PRESETS: FontOption[] = UI_FONTS;
export const NUM_FONT_PRESETS: FontOption[] = NUM_FONTS;

export const DEFAULT_UI_FONT = 'ibm_plex';
export const DEFAULT_NUM_FONT = 'inter';

export function uiFontById(id: string): FontOption {
  return UI_FONTS.find((f) => f.id === id) ?? UI_FONTS[0];
}

export function numFontById(id: string): FontOption {
  return NUM_FONTS.find((f) => f.id === id) ?? NUM_FONTS[0];
}

/** رابط Google Fonts الواحد الذي يحمّل كل خطوط الاستوديو. */
export function studioFontsHref(): string {
  const families = [...UI_FONTS, ...NUM_FONTS]
    .map((f) => f.google)
    .filter(Boolean)
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .map((f) => `family=${f}`)
    .join('&');
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}

/** تحويل الأرقام الغربية إلى عربية-هندية للعرض. */
export function toArabicIndic(input: string): string {
  const map: Record<string, string> = {
    '0': '٠', '1': '١', '2': '٢', '3': '٣', '4': '٤', '5': '٥', '6': '٦', '7': '٧', '8': '٨', '9': '٩',
  };
  return input.replace(/[0-9]/g, (d) => map[d] ?? d);
}
