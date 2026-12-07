import type { LucideIcon } from 'lucide-react';
import { Droplets, FlaskConical, Sparkles } from 'lucide-react';
import {
  DEFAULT_PAGE_RECIPES,
  type PageKind,
  type PageRecipe,
  type PageRecipeSet,
} from '@/config/page-recipes';
import { SECTION_PALETTE } from '@/design/sections-palette';

/**
 * المصدر الموحّد الوحيد لتعريف أقسام النظام الثلاثة
 * أي مكوّن يحتاج بيانات قسم يجب أن يقرأها من هنا فقط
 *
 * ── قاعدة إلزامية: لا تعرّف لون قسم في أي مكان آخر ──
 *   · globals.css          → لا --detergents / --cosmetics / --perfumes
 *   · globals.css          → بل يستعمل var(--section-color*) عبر AppShell
 *   · ملفات Views          → تقرأ SECTIONS[id].color أو var(--sc)
 *   · ملفات التوثيق (docs) → تشير إلى هذا الملف ولا تكرّر القيم
 *
 *   إن احتجت تغيير لون قسم: عدّل `color` هنا فقط، فيسري على كل شيء.
 */

export type SectionId = 'detergents' | 'cosmetics' | 'perfumes';

export interface SectionDef {
  id: SectionId;
  name: string;
  description: string;
  basePath: string;
  image: string;
  color: string;
  colorLight: string;
  /** الطرف الفاتح لتدرّج سطح القائمة — نفسه colorLight أي طرف
      تدرّج الرمز في صفحة القسم، فيتطابقان في أعلى القائمة. */
  colorBgFrom: string;
  /** الطرف الغامق لتدرّج سطح القائمة — لون القسم مُغمَّق بما يكفي
      لنص أبيض فوقه (تباين ≥ 4.5:1). */
  colorShade: string;
  /** لون النص على سطح القسم — أبيض أو غامق، أيهما أعلى تباين مع
      لون القسم. يُحسب لكل قسم لأن كهرماني يقبل الغامق بينما
      الأزرق والبنفسجي يقبلان الأبيض. */
  colorOn: string;
  /** لون نص الترويسة: يقع فوق الجزء الفاتح من التدرّج فيحتاج غامقاً.
      محسوب لكل قسم ليكون تباينه 4.5:1 فأكثر على colorBgFrom. */
  colorOnHead: string;
  /** لون القسم مُغمَّق بما يكفي ليبقى نص أبيض فوقه مقروء (تباين ≥ 4.5:1).
      يُستخدم كلون الصف النشط على خلفية بيضاء. */
  colorSolid: string;
  icon: LucideIcon;
  /** وصفات الصفحات المسجّلة لهذا القسم — بالمرجع من كتالوج واحد، لا نسخة لكل قسم.
      القسم الجديد يضيف سطرًا هنا فيأخذ كل القوالب والكتل تلقائيًا. */
  pageRecipes: PageRecipeSet;
}

export const SECTION_IDS: SectionId[] = ['detergents', 'cosmetics', 'perfumes'];

export const SECTIONS: Record<SectionId, SectionDef> = {
  detergents: {
    id: 'detergents',
    name: 'المنظفات',
    description: 'منظفات فعالة بتركيبات آمنة ومبتكرة',
    basePath: '/detergents',
    image: '/icons/real-detergents.jpg',
    color: SECTION_PALETTE.sections.detergents.color,
    colorLight: SECTION_PALETTE.sections.detergents.colorLight,
    colorBgFrom: SECTION_PALETTE.sections.detergents.colorBgFrom,
    colorShade: SECTION_PALETTE.sections.detergents.colorShade,
    colorOn: SECTION_PALETTE.sections.detergents.colorOn,
    colorOnHead: SECTION_PALETTE.sections.detergents.colorOnHead,
    colorSolid: SECTION_PALETTE.sections.detergents.colorSolid,
    icon: Droplets,
    pageRecipes: DEFAULT_PAGE_RECIPES,
  },
  cosmetics: {
    id: 'cosmetics',
    name: 'مستحضرات التجميل',
    description: 'منتجات تجميلية عالية الجودة بتركيبات طبيعية',
    basePath: '/cosmetics',
    image: '/icons/real-cosmetics.jpg',
    color: SECTION_PALETTE.sections.cosmetics.color,
    colorLight: SECTION_PALETTE.sections.cosmetics.colorLight,
    colorBgFrom: SECTION_PALETTE.sections.cosmetics.colorBgFrom,
    colorShade: SECTION_PALETTE.sections.cosmetics.colorShade,
    colorOn: SECTION_PALETTE.sections.cosmetics.colorOn,
    colorOnHead: SECTION_PALETTE.sections.cosmetics.colorOnHead,
    colorSolid: SECTION_PALETTE.sections.cosmetics.colorSolid,
    icon: Sparkles,
    pageRecipes: DEFAULT_PAGE_RECIPES,
  },
  perfumes: {
    id: 'perfumes',
    name: 'العطور',
    description: 'عطور فاخرة بتركيبات فرانكو-عربية فريدة',
    basePath: '/perfumes',
    image: '/icons/real-perfumes.jpg',
    color: SECTION_PALETTE.sections.perfumes.color,
    colorLight: SECTION_PALETTE.sections.perfumes.colorLight,
    /* العطور: درجة الغامق b45309 تقبل الأبيض 5.02:1، وهذا أحسن من
       الغامق 3.69:1، فنص القائمة أبيض هنا أيضاً. */
    colorBgFrom: SECTION_PALETTE.sections.perfumes.colorBgFrom,
    colorShade: SECTION_PALETTE.sections.perfumes.colorShade,
    colorOn: SECTION_PALETTE.sections.perfumes.colorOn,
    colorOnHead: SECTION_PALETTE.sections.perfumes.colorOnHead,
    colorSolid: SECTION_PALETTE.sections.perfumes.colorSolid,
    icon: FlaskConical,
    pageRecipes: DEFAULT_PAGE_RECIPES,
  },
};

export function isSectionId(value: string | null | undefined): value is SectionId {
  return !!value && (SECTION_IDS as string[]).includes(value);
}

/** وصفات الصفحات المشتركة — كل الأقسام تعيد نفس المرجع (لا نسخ config). */
export function getSectionPageRecipes(sectionId: SectionId): PageRecipeSet {
  return SECTIONS[sectionId].pageRecipes;
}

/** وصفة نوع صفحة داخل قسم — تُقرأ من وصفات القسم نفسه. */
export function getSectionPageRecipe(sectionId: SectionId, kind: PageKind): PageRecipe | undefined {
  return getSectionPageRecipes(sectionId).find((recipe) => recipe.kind === kind);
}

/** يستخرج القسم الحالي من مسار الصفحة أو يعيد null خارج الأقسام */
export function getSectionFromPathname(pathname: string | null): SectionDef | null {
  if (!pathname) return null;
  for (const id of SECTION_IDS) {
    if (pathname === SECTIONS[id].basePath || pathname.startsWith(`${SECTIONS[id].basePath}/`)) {
      return SECTIONS[id];
    }
  }
  return null;
}

/** يبني مساراً داخل نطاق القسم: sectionPath('detergents', '/raw-materials') => '/detergents/raw-materials' */
export function sectionPath(sectionId: SectionId, sub = ''): string {
  return `${SECTIONS[sectionId].basePath}${sub}`;
}

/* ============================================================
   ألوان الوحدات
   ------------------------------------------------------------
   كانت معرَّفة داخل بلوك [data-section] في globals.css،
   ونُقلت هنا لتصبح كل ألوان البرنامج في ملف واحد.

   الحالة: هذه هي الألوان التي كانت معرَّفة في globals.css،
   ونُقلت هنا لتصبح كل ألوان البرنامج في ملف واحد.

   القاعدة: لون صفحة الوحدة = لون أيقونتها في القائمة الجانبية،
   وكلاهما يقرأ من هنا فلا يمكن أن يختلفا.

   لإضافة أو تعديل لون: عدّل هذا الجدول فقط، ولا تكتب في
   globals.css ولا في navigation.ts.

   ملاحظة: كان المصدر الثاني هو `colorClass: 'text-blue-500'` أي
   أصناف Tailwind، وكانت قيمها مخالفة لهذه (المخزون أحمر هنا
   وبرتقالي هناك). حُذف ليقرأ من هذا الجدول.
   ============================================================ */

export interface ModuleColor {
  /** اللون الأساسي — هوية الوحدة (أيقونة + عنوان + أزرار) */
  main: string;
  /** درجة فاتحة — خلفيات الكروت وترويسة البطاقة */
  light: string;
  /** درجة متوسطة — حدود خفيفة وحلقات التركيز */
  soft: string;
}

/**
 * القيم هنا مطابقة تماماً لما كانت تعرضه الصفحات قبل توحيدها،
 * حتى لا يتغير أي شكل.
 *
 * الدرجات الشفافة (‎#RRGGBBAA‎) مقصودة: هي ما كانت تحقنه
 * الصفحات inline في الجذر قبل التوحيد.
 *
 * formula-lab: الهوية كهرمانية (كهوية قسم العطور في SECTION_PALETTE)،
 * مع إبقاء البنفسجي داخل بطاقة المكونات والكميات فقط.
 *
 * كل لون هنا فريد: حين تشترك وحدتان في لون واحد تميزتما بلون
 * قريب من جوارهما ( customers سماوي، settings رمادي أفتح،
 * books بنفسجي فاتح، expenses أحمر برتقالي، invoices أغمق).
 */
export const MODULE_COLORS: Record<string, ModuleColor> = {
  'raw-materials': SECTION_PALETTE.modules['raw-materials'],
  customers: SECTION_PALETTE.modules['customers'],
  /* الموردون: بني ترابي يميّزهم عن رمادي الإعدادات ولون النص الثانوي
   ولون المواد الخام الأزرق. */
  suppliers: SECTION_PALETTE.modules['suppliers'],
  /* المشتريات: أزرق سماوي غامق يميّزها عن أزرق المواد الخام وعن رمادي الإعدادات. */
  purchases: SECTION_PALETTE.modules['purchases'],
  /* settings رمادي بطبعه — لون محايد لا يتصادم مع لون وحدة أخرى.
   --text-secondary في globals.css أغمق تجنّباً للتصادم. */
  settings: SECTION_PALETTE.modules['settings'],
  formulas: SECTION_PALETTE.modules['formulas'],
  books: SECTION_PALETTE.modules['books'],
  'formula-lab': SECTION_PALETTE.modules['formula-lab'],
  expenses: SECTION_PALETTE.modules['expenses'],
  products: SECTION_PALETTE.modules['products'],
  packaging: SECTION_PALETTE.modules['packaging'],
  pos: SECTION_PALETTE.modules['pos'],
  production: SECTION_PALETTE.modules['production'],
  inventory: SECTION_PALETTE.modules['inventory'],
  warehouses: SECTION_PALETTE.modules['warehouses'],
  sales: SECTION_PALETTE.modules['sales'],
  invoices: SECTION_PALETTE.modules['invoices'],
  debts: SECTION_PALETTE.modules['debts'],
  reports: SECTION_PALETTE.modules['reports'],
  academy: SECTION_PALETTE.modules['academy'],
  dashboard: SECTION_PALETTE.modules['dashboard'],
};

/** يبني خريطة متغيرات CSS للوحدة حسب اسمها في data-section.
    يشمل --sc لأن globals.css لا يعرّفه عمداً (كي لا يغطي
    الوراثة ويلغي هوية الصفحات العامة).
    `--sc-light` و`--sc-soft` قيم معرَّفة صراحةً في MODULE_COLORS
    لأنها المعرَّفة بصرياً (نفس درجات Tailwind). */
export function moduleCssVars(
  module?: string | null,
  extra?: Record<string, string>,
): Record<string, string> {
  const c = module ? MODULE_COLORS[module] : undefined;
  return {
    ...(c ? { '--sc': c.main, '--sc-light': c.light, '--sc-soft': c.soft } : {}),
    ...(extra || {}),
  };
}

/* ============================================================
   متغيرات CSS
   ------------------------------------------------------------
   هذا هو المكان الوحيد الذي تُبنى فيه متغيرات لون الصفحة.
   لا تُنشئ أي قيمة لون في مكان آخر.

   محوران منفصلان:
   · --section-color*  لون القسم — غلاف القائمة ولوحة القسم
                        والإشعارات
   · --sc / --sc-light / --sc-soft
                        لون الوحدة — أزرار وبطاقات وقوائم صفحة
                        الوحدة

   القاعدة: لون صفحة الوحدة = لون أيقونتها في القائمة الجانبية،
   والاثنان يقرآن من MODULE_COLORS فلا يمكن أن يختلفا.

   تُكتب على حاوية التطبيق (app-shell) فينتقل بالوراثة إلى كل
   عنصر، ومنها إلى الـportal (Modal و Select) عبر getComputedStyle.
   ============================================================ */

export const FALLBACK_SECTION_COLOR = SECTION_PALETTE.fallback.color;
export const FALLBACK_SECTION_COLOR_LIGHT = SECTION_PALETTE.fallback.colorLight;
export const FALLBACK_SECTION_SOLID = SECTION_PALETTE.fallback.solid;

/** يبني خريطة متغيرات CSS للقسم */
export function sectionCssVars(section?: SectionDef | null): Record<string, string> {
  const color = section?.color ?? FALLBACK_SECTION_COLOR;
  const light = section?.colorLight ?? FALLBACK_SECTION_COLOR_LIGHT;
  const solid = section?.colorSolid ?? color;
  const bgFrom = section?.colorBgFrom ?? light;
  const shade = section?.colorShade ?? light;
  const on = section?.colorOn ?? SECTION_PALETTE.fallback.on;
  const onHead = section?.colorOnHead ?? SECTION_PALETTE.fallback.onHead;
  return {
    '--section-color': color,
    '--section-color-light': light,
    '--section-color-soft': `${color}1f`,
    '--section-color-softer': `${color}10`,
    '--section-color-border': `${color}26`,
    /* لون القسم مُغمَّق بما يكفي لنص أبيض فوقه — للصف النشط على أبيض */
    '--section-solid': solid,
    /* طرفا تدرّج السطح — نفس طرفَي تدرّج رمز القسم في صفحته
       (SectionPage: linear-gradient(135deg, colorLight, color)):
       الفاتح في الأعلى، والغامق في الأسفل، فيبدو الرمز ممتداً. */
    '--section-bg-from': bgFrom,
    '--section-bg-to': shade,
    /* لون النص فوق السطح — أبيض صافٍ في المنظفات والتجميل لأن درجتَهما
       الغامقة تقبله 6.70 و7.10:1. */
    '--section-on': on,
    '--section-on-soft': on,
    /* نص الترويسة: يقع فوق الجزء الفاتح فيحتاج غامقاً */
    '--section-on-head': onHead,
    '--section-on-head-soft': `color-mix(in oklab, ${onHead} 76%, ${light})`,
    /* حدود وخطوط فاتحة تعمل على السطح المشبع */
    '--section-line': `color-mix(in srgb, ${on} 26%, transparent)`,
    '--section-line-soft': `color-mix(in srgb, ${on} 14%, transparent)`,
    /* بطانة بيضاء شفافة توضع فوق السطح */
    '--section-scrim': `color-mix(in srgb, ${on} 16%, transparent)`,
    '--section-scrim-strong': `color-mix(in srgb, ${on} 26%, transparent)`,
  };
}

/** يبني متغيرات صفحة القسم نفسه (لوحات الأقسام الثلاثة)،
    حين لا تكون هناك وحدة معروفة في المسار. */
export function sectionModuleVars(section?: SectionDef | null): Record<string, string> {
  const color = section?.color ?? FALLBACK_SECTION_COLOR;
  return {
    '--sc': color,
    '--sc-light': tint(color, 0.94),
    '--sc-soft': tint(color, 0.6),
  };
}

/** يمزج لون hex مع الأبيض بنسبة (0..1) ويعيد hex معتم.
    نحسب الدرجات في JS لا بـ color-mix لأن بعض إصدارات
    Chromium لا تحلّ color-mix داخل قيمة custom property. */
function tint(hex: string, amount: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) =>
    Math.round(v + (255 - v) * amount).toString(16).padStart(2, '0'),
  );
  return `#${ch.join('')}`;
}

/** يستنتج اسم الوحدة من المسار: /detergents/customers/5/edit ← customers */
export function moduleKeyFromPathname(pathname: string | null): string | null {
  if (!pathname) return null;
  return pathname.split('/').filter(Boolean).find((s) => s in MODULE_COLORS) ?? null;
}

/* ============================================================
   وصفة ألوان القسم الموحّدة — المصدر الواحد لكل الألوان
   ------------------------------------------------------------
   الترويسة (دائرة الأيقونة) والقائمة الجانبية وأزرار الترويسة
   بتاخد كلهم من هنا بالظبط، فأي تعديل بلون القسم بيبان في كل حتة.

   --sc        : لون القسم الأساسي
   --sc-light  : درجة أفتح (أول تدرّج الدائرة)
   --sc-mid    : خلفية القائمة الجانبية
   --sc-soft   : أغمق قليلاً (تدرّج الدائرة الثاني / hover)
   ============================================================ */
export function sectionColor(module?: string | null) {
  const c = (module ? MODULE_COLORS[module] : undefined) ?? MODULE_COLORS.settings;
  const sc = c.main;
  return {
    sc,
    scLight: `color-mix(in srgb, ${sc} 38%, white)`,
    scMid: `color-mix(in srgb, ${sc} 20%, white)`,
    scSoft: `color-mix(in srgb, ${sc} 82%, white)`,
    /** لون القسم  — للاستخدام في الحدود والظلال */
    tint: (percent: number) => `color-mix(in srgb, ${sc} ${percent}%, transparent)`,
  };
}

/** متغيرات CSS جاهزة تُتوضع مباشرة على أي عنصر يحمل data-section */
export function sectionStyleVars(module?: string | null): Record<string, string> {
  const p = sectionColor(module);
  return { '--sc': p.sc, '--sc-light': p.scLight, '--sc-soft': p.scSoft };
}
