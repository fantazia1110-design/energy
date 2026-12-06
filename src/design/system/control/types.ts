/**
 * BRAVO — أنواع محرك الإعدادات المركزي (Central Control Engine).
 *
 * هذا الملف جزء من `src/design/system` — المصدر الوحيد المسموح فيه بالقيم
 * الخام. كل شاشة/مكوّن يقرأ من هنا ولا يكتب لونًا أو مقاسًا بنفسه.
 */

/** معرّفات المحركات العشرة. */
export type EngineId =
  | 'layout'
  | 'theme'
  | 'animation'
  | 'visual_effects'
  | 'table_grid'
  | 'media'
  | 'localization'
  | 'currency_units'
  | 'permissions_workflow'
  | 'security_backup';

/** نوع قيمة الإعداد. */
export type SettingType = 'boolean' | 'select' | 'number' | 'color' | 'text';

/** خيار قائمة اختيار. */
export interface SettingOption {
  value: string;
  labelAr: string;
  labelEn?: string;
}

/** تعريف إعداد واحد — يُخزَّن في `DEFAULT_SETTINGS_SPECS`. */
export interface SettingSpec {
  engine: EngineId;
  /** المفتاح الفريد داخل المحرك (مثال: `density`). */
  key: string;
  labelAr: string;
  labelEn: string;
  type: SettingType;
  defaultValue: string | number | boolean;
  /** هل الإعداد مفعّل افتراضيًا (مفتاح تفعيل مستقل عن القيمة). */
  defaultEnabled: boolean;
  hintAr?: string;
  options?: SettingOption[];
  min?: number;
  max?: number;
  /** لاحقة القيمة في العرض (%, ms, h ...). */
  unitAr?: string;
}

/** تعريف محرك واحد. */
export interface EngineSpec {
  id: EngineId;
  labelAr: string;
  labelEn: string;
  descriptionAr: string;
  /** أيقونة lucide بالاسم — تُترجم في المكوّن حتى يبقى المصدر بلا React. */
  icon: string;
  accent: string;
}

/** حالة إعداد مخزّنة: القيمة + مفتاح التفعيل. */
export interface SettingState {
  value: string | number | boolean;
  enabled: boolean;
}

/** سياسة الواجهة الكاملة كما تُحفظ في localStorage / جدول settings. */
export type UiPolicy = Record<EngineId, Record<string, SettingState>>;

/** نمط الثيم (داكن/فاتح). */
export type ThemeMode = 'dark' | 'light';

/** ثيم فاخر من الثيمات الستة. */
export interface ThemePreset {
  id: string;
  nameAr: string;
  nameEn: string;
  mode: ThemeMode;
  bgBase: string;
  bgSurface: string;
  bgElevated: string;
  accent: string;
  accentSecondary: string;
  /** درجة أغمق من التمييز — اختيارية (للثيم الافتراضي المطابق لهوية البرنامج الحالية) */
  accentDeep?: string;
  /** اللون الثانوي الدلالي (نجاح/تأكيد) — اختياري */
  secondary?: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
}

/** هوية لونية لقسم واحد من أقسام النظام الـ 17. */
export interface SectionTheme {
  id: string;
  nameAr: string;
  nameEn: string;
  /** المسار الرئيسي الذي يفعّل هذا القسم. */
  route: string;
  /** بادئات إضافية تنتمي لنفس القسم. */
  aliases: string[];
  /** اللون الرئيسي للقسم. */
  accent: string;
  /** اللون الفاتح/المضيء (للحدود والتوهج). */
  accentBright: string;
  /** اللون الغامق (للتدرجات). */
  accentDeep: string;
  /** لون ثانوي داخل القسم لمنع تكرار اللون الواحد. */
  accentAlt: string;
  /** خلفية القسم الكاملة (وضع داكن). */
  bgBase: string;
  /** أيقونة lucide بالاسم. */
  icon: string;
}

/** خيار خط. */
export interface FontOption {
  id: string;
  labelAr: string;
  labelEn: string;
  /** عائلة الخط الكاملة كما تُكتب في CSS. */
  stack: string;
  /** قيمة tracking الافتراضية للأرقام. */
  tracking: string;
  /** اسم العائلة على Google Fonts (فارغ = لا يحتاج تحميلًا). */
  google: string;
}

/** لغة الواجهة. */
export type UiLanguage = 'ar' | 'en' | 'fr';
