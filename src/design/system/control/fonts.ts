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
  { id: 'noto_naskh', labelAr: 'نوتو نسخ', labelEn: 'Noto Naskh Arabic', stack: '"Noto Naskh Arabic", var(--font-ar), sans-serif', tracking: '0', google: 'Noto+Naskh+Arabic:wght@400;500;700' },
  { id: 'alexandria', labelAr: 'إسكندرية', labelEn: 'Alexandria', stack: 'Alexandria, var(--font-ar), sans-serif', tracking: '0', google: 'Alexandria:wght@400;500;700;800' },
  { id: 'mada', labelAr: 'مدى', labelEn: 'Mada', stack: 'Mada, var(--font-ar), sans-serif', tracking: '0', google: 'Mada:wght@400;500;700;800' },
  { id: 'changa', labelAr: 'تشانغا', labelEn: 'Changa', stack: 'Changa, var(--font-ar), sans-serif', tracking: '0', google: 'Changa:wght@400;500;700;800' },
  { id: 'el_messiri', labelAr: 'المسيري', labelEn: 'El Messiri', stack: '"El Messiri", var(--font-ar), sans-serif', tracking: '0', google: 'El+Messiri:wght@400;500;700' },
  { id: 'amiri', labelAr: 'أميري', labelEn: 'Amiri', stack: 'Amiri, var(--font-ar), serif', tracking: '0', google: 'Amiri:wght@400;700' },
  { id: 'harmattan', labelAr: 'هرمطان', labelEn: 'Harmattan', stack: 'Harmattan, var(--font-ar), sans-serif', tracking: '0', google: 'Harmattan:wght@400;500;700' },
];
export const AR_FONTS = UI_FONTS;
export const EN_FONTS: FontOption[] = [
  { id:'inter',labelAr:'Inter',labelEn:'Inter',stack:'Inter, system-ui, sans-serif',tracking:'0',google:'Inter:wght@400;500;600;700;800' },
  { id:'roboto',labelAr:'Roboto',labelEn:'Roboto',stack:'Roboto, system-ui, sans-serif',tracking:'0',google:'Roboto:wght@400;500;700' },
  { id:'open_sans',labelAr:'Open Sans',labelEn:'Open Sans',stack:'"Open Sans", system-ui, sans-serif',tracking:'0',google:'Open+Sans:wght@400;600;700;800' },
  { id:'lato',labelAr:'Lato',labelEn:'Lato',stack:'Lato, system-ui, sans-serif',tracking:'0',google:'Lato:wght@400;700;900' },
  { id:'montserrat',labelAr:'Montserrat',labelEn:'Montserrat',stack:'Montserrat, system-ui, sans-serif',tracking:'0',google:'Montserrat:wght@400;600;700;800' },
  { id:'poppins',labelAr:'Poppins',labelEn:'Poppins',stack:'Poppins, system-ui, sans-serif',tracking:'0',google:'Poppins:wght@400;500;600;700' },
];
export const FR_FONTS: FontOption[] = [
  { id:'inter',labelAr:'Inter (فرنسي)',labelEn:'Inter',stack:'Inter, system-ui, sans-serif',tracking:'0',google:'Inter:wght@400;500;600;700;800' },
  { id:'source_sans',labelAr:'Source Sans',labelEn:'Source Sans 3',stack:'"Source Sans 3", system-ui, sans-serif',tracking:'0',google:'Source+Sans+3:wght@400;600;700;800' },
  { id:'fira_sans',labelAr:'Fira Sans',labelEn:'Fira Sans',stack:'"Fira Sans", system-ui, sans-serif',tracking:'0',google:'Fira+Sans:wght@400;500;700' },
  { id:'work_sans',labelAr:'Work Sans',labelEn:'Work Sans',stack:'"Work Sans", system-ui, sans-serif',tracking:'0',google:'Work+Sans:wght@400;500;700;800' },
  { id:'nunito',labelAr:'Nunito Sans',labelEn:'Nunito Sans',stack:'"Nunito Sans", system-ui, sans-serif',tracking:'0',google:'Nunito+Sans:wght@400;600;700;800' },
  { id:'merriweather',labelAr:'Merriweather',labelEn:'Merriweather',stack:'Merriweather, Georgia, serif',tracking:'0',google:'Merriweather:wght@400;700;900' },
];
export const DEFAULT_AR_FONT='tajawal'; export const DEFAULT_EN_FONT='inter'; export const DEFAULT_FR_FONT='inter';
export function fontByLang(lang:string,id:string):FontOption{const list=lang==='en'?EN_FONTS:lang==='fr'?FR_FONTS:AR_FONTS;return list.find(f=>f.id===id)??list[0];}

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

export const DEFAULT_UI_FONT = 'tajawal';
export const DEFAULT_NUM_FONT = 'inter';

export function uiFontById(id: string): FontOption {
  return UI_FONTS.find((f) => f.id === id) ?? UI_FONTS[0];
}

export function numFontById(id: string): FontOption {
  return NUM_FONTS.find((f) => f.id === id) ?? NUM_FONTS[0];
}

/** رابط Google Fonts الواحد الذي يحمّل كل خطوط الاستوديو. */
export function studioFontsHref(): string {
  const families = [...UI_FONTS, ...EN_FONTS, ...FR_FONTS, ...NUM_FONTS]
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
