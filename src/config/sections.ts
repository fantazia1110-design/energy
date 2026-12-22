import type { LucideIcon } from 'lucide-react';
import { Droplets, FlaskConical, Sparkles } from 'lucide-react';
import {
  DEFAULT_PAGE_RECIPES,
  type PageKind,
  type PageRecipe,
  type PageRecipeSet,
} from '@/config/templates';
import { SECTION_PALETTE } from '@/design/palette/screens/core';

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
    /* نظام الألوان المركزي: المكونات المشتركة كلها بلون القسم الرئيسي
       (--section-color) فقط، فلا تتجمع ألوان الوحدات المختلفة في شاشة واحدة.
       لون الوحدة الأصلي محفوظ باسم مستقل لزر الأعمدة/هوية القسم الفرعي. */
    ...(c ? {
      '--module-color': c.main,
      '--module-color-light': c.light,
      '--module-color-soft': c.soft,
      '--sc': 'var(--section-color)',
      '--sc-light': 'var(--section-color-light)',
      '--sc-soft': 'var(--section-color-border)',
    } : {}),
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

/** ألوان أيقونات التنقل — سجل ألوان واحد هنا، والتنقل يقرأ منه فقط. */
export const NAV_COLOR_CLASSES: Record<string, string> = {
  'raw-materials': 'text-blue-500',
  'suppliers': 'text-slate-500',
  'purchases': 'text-sky-700',
  'formulas': 'text-purple-600',
  'formula-lab': 'text-[var(--nav-amber600)]',
  'products': 'text-green-500',
  'packaging': 'text-fuchsia-500',
  'production': 'text-cyan-500',
  'inventory': 'text-orange-500',
  'pos': 'text-emerald-700',
  'invoices': 'text-red-500',
  'customers': 'text-blue-400',
  'debts': 'text-rose-500',
  'expenses': 'text-yellow-500',
  'reports': 'text-indigo-500',
  'academy': 'text-pink-500',
  'accounting': 'text-slate-600',
  'settings': 'text-gray-500',
};

export const FALLBACK_SECTION_COLOR = SECTION_PALETTE.fallback.color;
export const FALLBACK_SECTION_COLOR_LIGHT = SECTION_PALETTE.fallback.colorLight;

/** يبني خريطة متغيرات CSS للقسم.
 *  بقت تلات أسماء بس — اللي ليها مستهلك فعلي في CSS:
 *  `--section-color` / `--section-color-light` / `--section-color-border`.
 *  باقي الأسماء القديمة (solid/bg-from/bg-to/on/on-head/line/scrim ودرجاتها)
 *  كانت بتتحقن من غير أي مستهلك = قيم ميتة فوق قيم. */
export function sectionCssVars(section?: SectionDef | null): Record<string, string> {
  const color = section?.color ?? FALLBACK_SECTION_COLOR;
  const light = section?.colorLight ?? FALLBACK_SECTION_COLOR_LIGHT;
  return {
    '--section-color': color,
    '--section-color-light': light,
    '--section-color-border': `${color}26`,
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
