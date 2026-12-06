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
    /* رسومات معبرة لكل قسم — SVG متكامل (data URI) بيتبع لون القسم
       تلقائيًا، بيتكرر في خلفية الصفحة كـpattern. */
    '--section-pattern': sectionPattern(section?.id, color),
  };
}

/* ============================================================
   رسومات معبرة لكل قسم (SVG patterns)
   كل قسم ليه رمز مختلف مبسّط — دوّار، مثلّث، مربّع، خطّيات…
   مبنية كـdata URI بيت讀 في background-image.
   ============================================================ */

/** يبني data-URI لـSVG بسيط بلون القسم */
export function svgPattern(paths: string, size = 300): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${paths}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** نمط كل قسم — المفتاح هو معرّف القسم */
export function sectionPattern(id: string | undefined, color: string): string {
  const c = color;
  /* الشفافية في data URI نفسها —webkit kernels بتفلتر alpha
     في background-image، فمفيش fade مع opacity. */
  const s = `fill="none" stroke="${c}" stroke-width="2.6" opacity="0.55"`;
  const soft = `fill="${c}" opacity="0.26"`;
  const shapes: Record<string, string> = {
    /* موردون — صناديق/مستودعات */
    suppliers: `<rect x="40" y="60" width="70" height="54" rx="8" ${s}/><rect x="130" y="60" width="70" height="54" rx="8" ${soft}/><rect x="85" y="140" width="70" height="54" rx="8" ${s}/><circle cx="196" cy="167" r="24" ${s}/>`,
    /* مواد خام — قوارير */
    'raw-materials': `<path d="M55 120 L55 80 Q55 70 65 70 L85 70 Q95 70 95 80 L95 120 Q110 135 110 160 L110 190 Q110 200 100 200 L50 200 Q40 200 40 190 L40 160 Q40 135 55 120 Z" ${s}/><circle cx="75" cy="160" r="16" ${soft}/><rect x="150" y="70" width="58" height="130" rx="10" ${s}/><circle cx="179" cy="140" r="14" ${soft}/>`,
    /* تركيبات / معمل — قارورة مخبرية */
    formulas: `<path d="M110 60 L110 105 L70 200 Q66 212 80 212 L170 212 Q184 212 180 200 L140 105 L140 60 Z" ${s}/><rect x="96" y="48" width="58" height="14" rx="6" ${soft}/><circle cx="110" cy="165" r="9" ${soft}/><circle cx="146" cy="185" r="6" ${soft}/><circle cx="128" cy="140" r="5" ${soft}/>`,
    'formula-lab': `<circle cx="120" cy="130" r="58" ${s}/><path d="M120 130 L120 72" ${s}/><path d="M120 130 L166 152" ${s}/><circle cx="120" cy="130" r="9" ${soft}/><circle cx="120" cy="72" r="6" ${soft}/><circle cx="166" cy="152" r="6" ${soft}/>`,
    /* مخزون — صناديق متدرجة */
    inventory: `<rect x="50" y="90" width="80" height="60" rx="6" ${s}/><rect x="140" y="90" width="70" height="60" rx="6" ${soft}/><rect x="95" y="165" width="90" height="55" rx="6" ${s}/><path d="M50 112 L130 112" ${s}/><path d="M95 188 L185 188" ${s}/>`,
    /* إنتاج — ترس */
    production: `<circle cx="125" cy="130" r="46" ${s}/><circle cx="125" cy="130" r="18" ${soft}/><path d="M125 74 L125 92 M125 168 L125 186 M69 130 L87 130 M163 130 L181 130 M86 91 L99 104 M151 156 L164 169 M164 91 L151 104 M99 156 L86 169" stroke="${c}" stroke-width="9" stroke-linecap="round"/>`,
    /* مبيعات — سلّم صاعد */
    sales: `<path d="M45 205 L95 155 L135 175 L200 105" ${s}/><circle cx="45" cy="205" r="9" ${soft}/><circle cx="95" cy="155" r="9" ${soft}/><circle cx="135" cy="175" r="9" ${soft}/><circle cx="200" cy="105" r="12" ${s}/>`,
    /* فواتير — مستند */
    invoices: `<path d="M70 55 L190 55 L190 205 L175 195 L160 205 L145 195 L130 205 L115 195 L100 205 L85 195 L70 205 Z" ${s}/><path d="M92 95 L168 95 M92 125 L168 125 M92 155 L145 155" ${s}/>`,
    /* مصروفات — محفظة */
    expenses: `<rect x="45" y="90" width="170" height="100" rx="16" ${s}/><path d="M45 125 L215 125" ${s}/><circle cx="180" cy="158" r="14" ${soft}/><rect x="65" y="72" width="50" height="24" rx="8" ${soft}/>`,
    /* عملاء — ع individuals */
    customers: `<circle cx="100" cy="95" r="26" ${s}/><path d="M58 190 Q58 145 100 145 Q142 145 142 190" ${s}/><circle cx="172" cy="110" r="20" ${soft}/><path d="M140 190 Q140 155 172 155 Q204 155 204 190" ${soft}/>`,
    /* ديون — عملات */
    debts: `<ellipse cx="90" cy="130" rx="42" ry="42" ${s}/><ellipse cx="175" cy="130" rx="42" ry="42" ${s}/><path d="M90 118 L90 142 M82 124 L98 124 M82 136 L98 136" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M167 118 L167 142 M159 124 L175 124 M159 136 L175 136" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`,
    /* منتجات — صندوق مسنّن */
    products: `<path d="M125 55 L200 90 L200 175 L125 210 L50 175 L50 90 Z" ${s}/><path d="M125 55 L125 130 L50 90 M125 130 L200 90" ${s}/><path d="M125 130 L125 210" ${s}/>`,
    /* تقارير — أعمدة بيانية */
    reports: `<rect x="52" y="140" width="34" height="70" rx="5" ${s}/><rect x="102" y="105" width="34" height="105" rx="5" ${soft}/><rect x="152" y="70" width="34" height="140" rx="5" ${s}/><path d="M40 70 L215 70" ${s}/>`,
    /* ديون تحصيل — جيب */
    'debts-collect': `<path d="M45 85 L215 85 L205 200 Q203 212 190 212 L70 212 Q57 212 55 200 Z" ${s}/><path d="M45 85 Q45 55 80 55 L180 55 Q215 55 215 85" ${s}/><circle cx="130" cy="150" r="20" ${soft}/>`,
    /* إعدادات — ترس مفصل */
    settings: `<circle cx="130" cy="130" r="34" ${s}/><circle cx="130" cy="130" r="12" ${soft}/><path d="M130 76 L130 96 M130 164 L130 184 M76 130 L96 130 M164 130 L184 130 M92 92 L106 106 M154 154 L168 168 M168 92 L154 106 M106 154 L92 168" stroke="${c}" stroke-width="8" stroke-linecap="round"/>`,
  };
  return svgPattern(shapes[id ?? ''] ?? shapes.dashboard ?? '');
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
