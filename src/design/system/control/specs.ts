import type { EngineSpec, EngineId, SettingSpec } from './types';
import { P } from '@/design/system/palette';

/**
 * BRAVO — المواصفة القياسية لكل محركات الإعدادات (10 محركات / 54 إعدادًا).
 *
 * لا تُكتب قيم ألوان أو مقاسات في الشاشات: كل إعداد يُقرأ من هنا.
 * ترتيب هذه المصفوفة هو ترتيب الظهور في شاشة التحكم المركزي.
 */

export const ENGINES: EngineSpec[] = [
  {
    id: 'layout',
    labelAr: 'محرك التخطيط',
    labelEn: 'Layout Engine',
    descriptionAr: 'طي القائمة، كثافة الواجهة، اتساع اللوحات، وشريط الهاتف السفلي.',
    icon: 'LayoutDashboard',
    accent: 'engine-layout',
  },
  {
    id: 'theme',
    labelAr: 'محرك الثيمات والألوان',
    labelEn: 'Theme Engine',
    descriptionAr: 'الثيم العام للمنصة، ألوان الأقسام الستة، حجم الخط العام، وتوضيح النصوص العالي.',
    icon: 'Palette',
    accent: 'engine-theme',
  },
  {
    id: 'animation',
    labelAr: 'محرك الحركة',
    labelEn: 'Animation Engine',
    descriptionAr: 'انتقالات الصفحات، التحويم، الضغط، التوهج، والتكبير السلس.',
    icon: 'Sparkles',
    accent: 'engine-animation',
  },
  {
    id: 'visual_effects',
    labelAr: 'محرك المؤثرات البصرية',
    labelEn: 'Visual Effects',
    descriptionAr: 'الزجاجية، ظلال العمق، التدرجات المحيطة، واستدارة الزوايا.',
    icon: 'Blend',
    accent: 'engine-visual',
  },
  {
    id: 'table_grid',
    labelAr: 'محرك الجداول والشبكات',
    labelEn: 'Table & Grid',
    descriptionAr: 'وضع العرض الافتراضي، تثبيت الرؤوس، حجم الصفحة، والتحديد المتعدد.',
    icon: 'Table2',
    accent: 'engine-table',
  },
  {
    id: 'media',
    labelAr: 'محرك الصور والوسائط',
    labelEn: 'Media Engine',
    descriptionAr: 'حد الرفع، جودة الضغط، وتخزين أيقونات البرنامج العامة فقط.',
    icon: 'Image',
    accent: 'engine-media',
  },
  {
    id: 'localization',
    labelAr: 'محرك اللغات والتوطين',
    labelEn: 'Localization',
    descriptionAr: 'اللغة واتجاه الصفحة، شكل الأرقام، والدولة الافتراضية.',
    icon: 'Globe',
    accent: 'engine-localization',
  },
  {
    id: 'currency_units',
    labelAr: 'محرك العملات والوحدات',
    labelEn: 'Currency & Units',
    descriptionAr: 'العملة الأساسية، المزامنة التلقائية للصرف، شكل ولمعان شارات العملات، وخانات المبالغ.',
    icon: 'Coins',
    accent: 'engine-currency',
  },
  {
    id: 'permissions_workflow',
    labelAr: 'محرك الصلاحيات وسير العمل',
    labelEn: 'Workflow Engine',
    descriptionAr: 'الوضع المحاسبي، الترحيل التلقائي، اعتماد الجودة، وتسجيل تعارضات العمل دون إنترنت.',
    icon: 'GitBranch',
    accent: 'engine-workflow',
  },
  {
    id: 'security_backup',
    labelAr: 'محرك الأمان والنسخ الاحتياطي',
    labelEn: 'Security & Backup',
    descriptionAr: 'صلاحية الجلسة، عدد الأجهزة، منع المشاركة، والنسخ المشفّر.',
    icon: 'ShieldCheck',
    accent: 'engine-security',
  },
];

/** لون كل محرك (اسم توكن CSS) — يُقرأ من control.css. */
export const ENGINE_ACCENT_VARS: Record<EngineId, string> = {
  layout: 'var(--ct-engine-layout)',
  theme: 'var(--ct-engine-theme)',
  animation: 'var(--ct-engine-animation)',
  visual_effects: 'var(--ct-engine-visual)',
  table_grid: 'var(--ct-engine-table)',
  media: 'var(--ct-engine-media)',
  localization: 'var(--ct-engine-localization)',
  currency_units: 'var(--ct-engine-currency)',
  permissions_workflow: 'var(--ct-engine-workflow)',
  security_backup: 'var(--ct-engine-security)',
};

/* الإعداد المنطقي مفعّل دائمًا كـ«مفتاح» — قيمته الافتراضية (true/false) شيء آخر. */
const bool = (engine: EngineId, key: string, labelAr: string, labelEn: string, def: boolean, hintAr?: string): SettingSpec => ({
  engine, key, labelAr, labelEn, type: 'boolean', defaultValue: def, defaultEnabled: true, hintAr,
});

const num = (
  engine: EngineId, key: string, labelAr: string, labelEn: string, def: number, min: number, max: number, unitAr?: string,
): SettingSpec => ({ engine, key, labelAr, labelEn, type: 'number', defaultValue: def, defaultEnabled: true, min, max, unitAr });

const select = (
  engine: EngineId, key: string, labelAr: string, labelEn: string, def: string,
  options: { value: string; labelAr: string }[],
): SettingSpec => ({ engine, key, labelAr, labelEn, type: 'select', defaultValue: def, defaultEnabled: true, options });

const color = (engine: EngineId, key: string, labelAr: string, labelEn: string, def: string): SettingSpec => ({
  engine, key, labelAr, labelEn, type: 'color', defaultValue: def, defaultEnabled: true,
});

export const DEFAULT_SETTINGS_SPECS: SettingSpec[] = [
  /* ── 1) التخطيط (4) ── */
  bool('layout', 'sidebarCollapsed', 'طي القائمة الجانبية', 'Collapse sidebar', false, 'تُفتح القائمة مطويّة عند بدء التشغيل.'),
  select('layout', 'density', 'كثافة الواجهة', 'Interface density', 'comfortable', [
    { value: 'compact', labelAr: 'مضغوطة' },
    { value: 'comfortable', labelAr: 'مريحة' },
    { value: 'spacious', labelAr: 'واسعة' },
  ]),
  select('layout', 'maxWidth', 'اتساع لوحات التحكم', 'Dashboard max width', 'full', [
    { value: '1440', labelAr: '1440 بكسل' },
    { value: '1920', labelAr: '1920 بكسل' },
    { value: 'full', labelAr: 'كامل (حتى 2560)' },
  ]),
  bool('layout', 'showMobileBottomBar', 'القائمة السفلية للهاتف', 'Mobile bottom bar', true),

  /* ── 2) الثيمات والألوان (9) ── */
  /* الثيمات اتشالت: البرنامج ثيم فاتح واحد، والتمييز اللوني بيجي من لون القسم
     (`--sc`) على الهيدر والأزرار والبطاقات والنوافذ والقوائم. */
  color('theme', 'deptColorDetergents', 'لون قسم المنظفات', 'Detergents color', P['2563eb']),
  color('theme', 'deptColorCosmetics', 'لون قسم مستحضرات التجميل', 'Cosmetics color', P['9333ea']),
  color('theme', 'deptColorPerfumes', 'لون قسم العطور', 'Perfumes color', P['d97706']),
  color('theme', 'deptColorInventory', 'لون المخازن', 'Inventory color', P['059669']),
  color('theme', 'deptColorManufacturing', 'لون التصنيع', 'Manufacturing color', P['e11d48']),
  color('theme', 'deptColorAccounting', 'لون الحسابات', 'Accounting color', P['1e3a8a']),
  num('theme', 'fontScale', 'حجم خط البرنامج بالكامل', 'Global font scale', 100, 85, 135, '%'),
  bool('theme', 'highContrastText', 'توضيح النصوص العالي (WCAG)', 'High contrast text', true),

  /* ── 3) الحركة (7) ── */
  bool('animation', 'pageTransitions', 'انتقالات الصفحات', 'Page transitions', true),
  bool('animation', 'hoverEffects', 'تأثيرات التحويم', 'Hover effects', true),
  bool('animation', 'pressRipple', 'تأثير الضغط والموجة', 'Press & ripple', true),
  bool('animation', 'glowEffects', 'توهج البطاقات والأقسام', 'Glow & spotlight', true),
  bool('animation', 'zoomPreview', 'التكبير السلس للصور', 'Smooth zoom', true),
  bool('animation', 'skeletonShimmer', 'مؤثرات التحميل', 'Skeleton shimmer', true),
  num('animation', 'durationMs', 'سرعة الحركة', 'Motion duration', 220, 0, 600, 'ms'),
  bool('animation', 'shineEffects', 'لمعان المرور واللمس', 'Shine effects', true),
  num('animation', 'shineIntensity', 'شدة اللمعان', 'Shine intensity', 70, 0, 100, '%'),
  num('animation', 'hoverLift', 'شدة رفع المرور', 'Hover lift', 100, 0, 150, '%'),

  /* ── 4) المؤثرات البصرية (4) ── */
  bool('visual_effects', 'glassmorphism', 'البطاقات الزجاجية', 'Glass blur', true),
  bool('visual_effects', 'elevationShadows', 'ظلال العمق الفاخرة', 'Elevation shadows', true),
  num('visual_effects', 'borderRadiusPx', 'استدارة الزوايا', 'Corner radius', 14, 4, 28, 'px'),

  /* ── 5) الجداول والشبكات (4) ── */
  select('table_grid', 'defaultViewMode', 'وضع العرض الافتراضي', 'Default view mode', 'table', [
    { value: 'table', labelAr: 'جدول' },
    { value: 'grid', labelAr: 'شبكة بطاقات' },
  ]),
  bool('table_grid', 'stickyHeaders', 'تثبيت رؤوس الأعمدة', 'Sticky headers', true),
  select('table_grid', 'pageSize', 'عدد الصفوف في الصفحة', 'Rows per page', '20', [
    { value: '10', labelAr: '10 صفوف' },
    { value: '20', labelAr: '20 صفًا' },
    { value: '50', labelAr: '50 صفًا' },
    { value: '100', labelAr: '100 صف' },
  ]),
  bool('table_grid', 'enableMultiSelect', 'التحديد المتعدد والتصدير', 'Multi-select & export', true),

  /* ── 6) الصور والوسائط (3) ── */
  num('media', 'maxUploadMb', 'الحد الأقصى لحجم الصورة', 'Max upload size', 5, 1, 25, 'MB'),
  num('media', 'compressionQuality', 'جودة ضغط الصور', 'Compression quality', 82, 40, 100, '%'),
  bool('media', 'syncImagesOffline', 'تخزين أيقونات البرنامج العامة فقط', 'Cache public app icons only', true),

  /* ── 7) اللغات والتوطين (3) ── */
  select('localization', 'language', 'اللغة واتجاه الصفحة', 'Language & direction', 'ar', [
    { value: 'ar', labelAr: 'العربية (RTL)' },
    { value: 'en', labelAr: 'English (LTR)' },
    { value: 'fr', labelAr: 'Français (LTR)' },
  ]),
  select('localization', 'numeralStyle', 'شكل الأرقام', 'Numeral style', 'western', [
    { value: 'western', labelAr: '123 إنجليزي' },
    { value: 'arabic_indic', labelAr: '١٢٣ عربي' },
  ]),
  select('localization', 'countryCode', 'الدولة الافتراضية', 'Default country', 'EG', [
    { value: 'EG', labelAr: 'مصر' },
    { value: 'SA', labelAr: 'السعودية' },
    { value: 'AE', labelAr: 'الإمارات' },
    { value: 'KW', labelAr: 'الكويت' },
    { value: 'MA', labelAr: 'المغرب' },
    { value: 'FR', labelAr: 'فرنسا' },
  ]),

  /* ── 8) العملات والوحدات (10) ── */
  select('currency_units', 'baseCurrency', 'العملة الأساسية', 'Base currency', 'EGP', [
    { value: 'EGP', labelAr: 'جنيه مصري' },
    { value: 'USD', labelAr: 'دولار أمريكي' },
    { value: 'EUR', labelAr: 'يورو أوروبي' },
    { value: 'SAR', labelAr: 'ريال سعودي' },
    { value: 'AED', labelAr: 'درهم إماراتي' },
    { value: 'KWD', labelAr: 'دينار كويتي' },
    { value: 'QAR', labelAr: 'ريال قطري' },
    { value: 'BHD', labelAr: 'دينار بحريني' },
    { value: 'OMR', labelAr: 'ريال عماني' },
    { value: 'JOD', labelAr: 'دينار أردني' },
    { value: 'MAD', labelAr: 'درهم مغربي' },
    { value: 'GBP', labelAr: 'جنيه إسترليني' },
    { value: 'TRY', labelAr: 'ليرة تركية' },
    { value: 'CHF', labelAr: 'فرنك سويسري' },
  ]),
  select('currency_units', 'currencyDisplay', 'شكل عرض العملة', 'Currency display', 'badge', [
    { value: 'badge', labelAr: 'شارة عملة' },
    { value: 'plain', labelAr: 'نص عادي' },
  ]),
  select('currency_units', 'unitDisplay', 'شكل عرض وحدة القياس', 'Unit display', 'badge', [
    { value: 'badge', labelAr: 'شارة وحدة' },
    { value: 'plain', labelAr: 'نص عادي' },
  ]),
  bool('currency_units', 'autoSyncFx', 'تحديث أسعار الصرف تلقائيًا', 'Auto-sync FX rates', true, 'الأسعار مربوطة بالدولار الأمريكي كنقطة مرجعية.'),
  bool('currency_units', 'showCurrencyChips', 'شارة العملة بجانب كل سعر', 'Currency chip beside every price', true),
  bool('currency_units', 'currencyGleamEnabled', 'لمعان شارات العملات المتحرّك', 'Animated currency gleam', true),
  select('currency_units', 'currencyGleamSpeed', 'سرعة لمعان شارة العملة', 'Currency gleam speed', 'balanced', [
    { value: 'calm', labelAr: 'هادئ' },
    { value: 'balanced', labelAr: 'متوازن' },
    { value: 'lively', labelAr: 'نشيط' },
  ]),
  select('currency_units', 'currencyGleamIntensity', 'شدة لمعان شارة العملة', 'Currency gleam intensity', 'rich', [
    { value: 'soft', labelAr: 'خفيف' },
    { value: 'rich', labelAr: 'فاخر' },
    { value: 'brilliant', labelAr: 'قوي' },
  ]),
  select('currency_units', 'currencyBadgeLanguage', 'لغة عرض شارات العملات', 'Currency badge language', 'auto', [
    { value: 'auto', labelAr: 'تلقائي حسب لغة البرنامج' },
    { value: 'ar', labelAr: 'عربي دائمًا' },
    { value: 'en', labelAr: 'إنجليزي دائمًا' },
    { value: 'fr', labelAr: 'فرنسي دائمًا' },
  ]),
  num('currency_units', 'moneyDecimals', 'الخانات العشرية للمبالغ', 'Money decimals', 2, 0, 4),
  num('currency_units', 'fxRefreshHours', 'فترة تحديث أسعار الصرف', 'FX refresh period', 1, 1, 168, 'ساعة'),
  bool('currency_units', 'requireDensityForConversion', 'إلزام الكثافة عند التحويل', 'Require density for conversion', true),

  /* ── 9) الصلاحيات وسير العمل (4) ── */
  select('permissions_workflow', 'accountingMode', 'الوضع المحاسبي', 'Accounting mode', 'full', [
    { value: 'simplified', labelAr: 'مبسّط' },
    { value: 'full', labelAr: 'قيد مزدوج كامل' },
  ]),
  bool('permissions_workflow', 'autoPostJournals', 'ترحيل القيود تلقائيًا', 'Auto-post journals', true),
  bool('permissions_workflow', 'requireQcBeforeFgReceipt', 'اعتماد الجودة قبل الاستلام', 'Require QC before FG receipt', true),
  bool('permissions_workflow', 'flagOfflineThresholdConflicts', 'تسجيل تعارض حدود العمل دون إنترنت', 'Flag offline threshold conflicts', true),

  /* ── 10) الأمان والنسخ الاحتياطي (6) ── */
  num('security_backup', 'sessionTtlHours', 'مدة صلاحية الجلسة', 'Session TTL', 24, 1, 168, 'ساعة'),
  num('security_backup', 'maxDevicesPerUser', 'الحد الأقصى للأجهزة لكل مستخدم', 'Max devices per user', 2, 1, 10),
  bool('security_backup', 'preventAccountSharing', 'منع مشاركة الحساب', 'Prevent account sharing', true),
  select('security_backup', 'autoBackupFrequency', 'تكرار النسخ التلقائي', 'Auto backup frequency', 'daily', [
    { value: 'hourly', labelAr: 'كل ساعة' },
    { value: 'daily', labelAr: 'يوميًا' },
    { value: 'weekly', labelAr: 'أسبوعيًا' },
  ]),
  bool('security_backup', 'encryptBackupsAes256', 'تشفير النسخ AES-256-GCM', 'AES-256-GCM encryption', true),
  num('security_backup', 'apiRateLimitPerMin', 'حد طلبات API في الدقيقة', 'API rate limit / min', 240, 30, 2000),
];

/** عدد إعدادات محرك معيّن. */
export function countEngineSettings(engine: EngineId): number {
  return DEFAULT_SETTINGS_SPECS.filter((s) => s.engine === engine).length;
}

/** إعدادات محرك معيّن. */
export function settingsOfEngine(engine: EngineId): SettingSpec[] {
  return DEFAULT_SETTINGS_SPECS.filter((s) => s.engine === engine);
}
