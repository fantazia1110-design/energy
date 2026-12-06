/**
 * وصفات الصفحات (L2) — المصدر الوحيد الذي يربط «نوع الصفحة» بالقالب المسجّل.
 *
 * الهدف: القسم الجديد لا يبني هيدر/قائمة/فورمًا من الصفر؛ يعلن في `SECTIONS`
 * أنه يستخدم `DEFAULT_PAGE_RECIPES` (بالمرجع)، فيأخذ نفس القوالب والكتل.
 * أي تعديل على قالب أو كتلة يُعدَّل مرة واحدة في ملفه، وينعكس على كل الأقسام.
 *
 * هذا الملف **تكوين فقط**: لا يستورد مكوّنات ولا يضيف markup، فلا يغيّر بكسلًا.
 * الحارس في `scripts/tests/page-coverage.cjs` يتحقق أن كل وصفة تشير إلى ملف
 * قالب موجود يصدّر الاسم المعلَن، وإلى كتلة مسجّلة.
 */

/** أنواع الصفحات المتكرّرة في كل قسم. */
export type PageKind =
  | 'list'
  | 'financial-list'
  | 'inventory-list'
  | 'form'
  | 'detail'
  | 'settings';

export interface PageRecipe {
  kind: PageKind;
  /** اسم القالب كما يظهر في جرد القوالب (BRAVO-TEMPLATE-INVENTORY.md). */
  template: string;
  /** الملف الذي يصدّر القالب — يُفحص وجوده واسم التصدير في الحارس. */
  file: string;
  /** كتلة الرأس المسجّلة التي تستخدمها هذه الوصفة، إن وُجدت. */
  headerBlock?: string;
}

export const PAGE_RECIPES: Record<PageKind, PageRecipe> = {
  list: {
    kind: 'list',
    template: 'ListPageTemplate',
    file: 'src/components/templates/ListPageTemplate.tsx',
    headerBlock: 'list-selection-actions',
  },
  'financial-list': {
    kind: 'financial-list',
    template: 'FinancialPageTemplate',
    file: 'src/components/templates/DomainTemplates.tsx',
    headerBlock: 'list-selection-actions',
  },
  'inventory-list': {
    kind: 'inventory-list',
    template: 'InventoryPageTemplate',
    file: 'src/components/templates/DomainTemplates.tsx',
    headerBlock: 'list-selection-actions',
  },
  form: {
    kind: 'form',
    template: 'FormPageTemplate',
    file: 'src/components/templates/PageArchetypes.tsx',
  },
  detail: {
    kind: 'detail',
    template: 'DetailPageTemplate',
    file: 'src/components/templates/PageArchetypes.tsx',
  },
  settings: {
    kind: 'settings',
    template: 'SettingsPageTemplate',
    file: 'src/components/templates/PageArchetypes.tsx',
  },
};

/** مجموعة الوصفات الكاملة — مرجع واحد تشترك فيه كل الأقسام. */
export type PageRecipeSet = readonly PageRecipe[];

export const DEFAULT_PAGE_RECIPES: PageRecipeSet = Object.values(PAGE_RECIPES);

/** وصفة نوع صفحة واحدة — للاستخدام في الصفحات/الحارس بدل استيراد القالب مباشرة. */
export function getPageRecipe(kind: PageKind): PageRecipe {
  return PAGE_RECIPES[kind];
}
