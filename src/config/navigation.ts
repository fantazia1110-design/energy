import type { LucideIcon } from 'lucide-react';
import {
  Archive,
  Calculator,
  Palette,
  Award,
  ArrowLeftRight,
  BarChart3,
  Boxes,
  Beaker,
  BookOpen,
  ClipboardList,
  CreditCard,
  Factory,
  FileCheck2,
  FileEdit,
  FileText,
  FlaskConical,
  GraduationCap,
  History,
  Layers,
  List,
  Package,
  PlusCircle,
  Receipt,
  Settings,
  ShoppingCart,
  Truck,
  Users,
  Warehouse,
  Tag,
  ScanBarcode,
  LayoutGrid,
  Landmark,
  RotateCcw,
} from 'lucide-react';
import { SECTIONS, NAV_COLOR_CLASSES } from './sections';
import type { SectionId } from './sections';

/**
 * التعريف الموحد الوحيد لعناصر القائمة الجانبية
 * - موحد: نفس العناصر ونفس الترتيب ونفس الألوان في الأقسام الثلاثة
 * - منفصل: عناصر النطاق التشغيلي تُبنى بروابط كل قسم عبر buildSectionNav
 * - نزلة: كل عنصر عنده `children` بيطلع قائمة نزلة تحته (وجوهات حقيقية)
 */

export interface NavSubItemDef {
  key: string;
  label: string;
  /** المسار داخل القسم (يكمل من basePath) — ويقدر يحمل ?view= */
  path: string;
  icon?: LucideIcon;
  /** لون هوية العنصر الأصلي إن اختلف عن لون القسم الأم */
  colorClass?: string;
}

export interface NavItemDef {
  key: string;
  label: string;
  /** المسار داخل القسم للعناصر scoped، أو المسار المطلق للعناصر العامة */
  path: string;
  scope: 'section' | 'global';
  icon: LucideIcon;
  /** مجموعة التنظيم التي يظهر تحتها العنصر في القائمة الجانبية */
  group?: string;
  /** اسم الوحدة — تُقرأ منه حدود العنصر وأيقونته وخلفيته
      عند الوقوف في SectionSidebar. لا تكتب لوناً هنا. */
  module: string;
  /** الوجوه الفرعية — بتظهر في قائمة نزلة تحت العنصر */
  children?: NavSubItemDef[];
}

/* ── اختصارات للوجوهات المتكررة ── */
const all = (p: string): NavSubItemDef => ({ key: `all${p}`, label: 'الكل', path: p, icon: List });
const add = (p: string, label: string): NavSubItemDef => ({ key: `new${p}`, label, path: `${p}/new`, icon: PlusCircle });

/** ملاحظة: صفحات المسودات/المؤرشفة/تحت الاختبار للتركيبات اتشالت —
 *  ده كله شغل قسم التسعير، والمسودات ليها صفحتها الخاصة
 *  (/formula-lab/drafts). التسعير مالوش دعوة بصفحات التركيبات. */

/** الصفحات التشغيلية التي تُستنسخ داخل نطاق كل قسم */
export const SECTION_NAV_ITEMS: NavItemDef[] = [
  {
    key: 'suppliers', label: 'الموردون', path: '/suppliers', scope: 'section', icon: Truck, module: 'suppliers', group: 'المدخلات والمشتريات',
    children: [all('/suppliers'), add('/suppliers', 'إضافة مورد')],
  },
  {
    key: 'purchases', label: 'المشتريات', path: '/purchases', scope: 'section', icon: ShoppingCart, module: 'purchases', group: 'المدخلات والمشتريات',
    children: [
      { key: 'pur-orders', label: 'أوامر الشراء', path: '/purchases', icon: List },
      { key: 'pur-new', label: 'أمر شراء جديد', path: '/purchases/new', icon: PlusCircle },
      { key: 'pur-receipts', label: 'أذون الاستلام', path: '/purchases/receipts', icon: Truck },
      { key: 'pur-returns', label: 'مرتجعات الشراء', path: '/purchases/returns', icon: RotateCcw },
      { key: 'pur-accounts', label: 'حسابات الموردين', path: '/purchases/accounts', icon: CreditCard },
      { key: 'pur-report', label: 'تقرير المشتريات', path: '/purchases/report', icon: BarChart3 },
    ],
  },
  {
    key: 'formulas', label: 'التركيبات', path: '/formulas', scope: 'section', icon: Beaker, module: 'formulas', group: 'التركيبات والمنتجات',
    children: [all('/formulas'), add('/formulas', 'إضافة تركيبة'), { key: 'f-cats', label: 'أقسام التركيبات', path: '/formulas/categories', icon: Layers }, { key: 'f-qualities', label: 'إدارة الجودات', path: '/formulas/qualities', icon: Award }],
  },
  {
    key: 'formula-lab', label: 'تكلفة وتسعير الطلبية', path: '/formula-lab', scope: 'section', icon: FlaskConical, module: 'formula-lab', group: 'التركيبات والمنتجات',
    /* الوجوه موجودة في الأقسام التلاتة — كانت في العطور بس */
    children: [
      { key: 'fl-lab', label: 'تسعير الطلبية', path: '/formula-lab', icon: FlaskConical },
      { key: 'fl-designs', label: 'معرض فلتر الأقسام', path: '/formula-lab/filter-designs', icon: LayoutGrid },
    ],
  },
  {
    key: 'products', label: 'المنتجات', path: '/products', scope: 'section', icon: Package, module: 'products', group: 'التركيبات والمنتجات',
    children: [all('/products'), add('/products', 'إضافة منتج')],
  },
  {
    key: 'production', label: 'التصنيع', path: '/production', scope: 'section', icon: Factory, module: 'production', group: 'التصنيع والمخزون',
    children: [all('/production'), add('/production', 'أمر تصنيع جديد')],
  },
  {
    /* «المخازن» هو القسم الرئيسي؛ المستودعات والتحويلات والجرد وجوه فرعية جوّه. */
    key: 'inventory', label: 'المخزن', path: '/inventory', scope: 'section', icon: Warehouse, module: 'inventory', group: 'التصنيع والمخزون',
    children: [
      { key: 'wh-raw', label: 'مخزن الخامات', path: '/raw-materials', icon: FlaskConical, colorClass: 'text-blue-500' },
      { key: 'wh-packaging', label: 'العبوات والتغليف', path: '/packaging', icon: Tag, colorClass: 'text-fuchsia-500' },
      { key: 'wh-products', label: 'مخزن المنتجات', path: '/products', icon: Package, colorClass: 'text-cyan-600' },
      { key: 'inv-all', label: 'المخزون', path: '/inventory', icon: Boxes },
      { key: 'inv-mov', label: 'الحركات', path: '/inventory/movements', icon: ArrowLeftRight },
      { key: 'inv-lots', label: 'اللوتات والصلاحية', path: '/inventory/lots', icon: Layers },
      { key: 'wh-all', label: 'المستودعات', path: '/warehouses', icon: Warehouse },
      { key: 'wh-transfers', label: 'التحويلات بين المستودعات', path: '/warehouses?tab=transfers', icon: ArrowLeftRight },
      { key: 'wh-stocktakes', label: 'جرد المستودعات', path: '/warehouses?tab=stocktakes', icon: ClipboardList },
    ],
  },
  {
    key: 'pos', label: 'الكاشير (POS)', path: '/pos', scope: 'section', icon: ScanBarcode, module: 'pos', group: 'المبيعات والمالية',
    children: [],
  },
  {
    /* الفواتير والمبيعات صفحة واحدة بتابين — عنصر واحد في السايدبار
       والتابين لسه بيوصلوا لكل الشاشات والإجراءات القديمة. */
    key: 'invoices', label: 'الفواتير والمبيعات', path: '/invoices', scope: 'section', icon: FileText, module: 'invoices', group: 'المبيعات والمالية',
    children: [
      { key: 'inv-all', label: 'الفواتير', path: '/invoices', icon: FileText },
      { key: 'sale-all', label: 'المبيعات', path: '/sales', icon: ShoppingCart },
      { key: 'inv-eta', label: 'الفاتورة الإلكترونية', path: '/invoices?tab=eta', icon: FileCheck2 },
      add('/invoices', 'فاتورة جديدة'),
      add('/sales', 'بيع جديد'),
    ],
  },
  {
    key: 'customers', label: 'العملاء', path: '/customers', scope: 'section', icon: Users, module: 'customers', group: 'المبيعات والمالية',
    children: [all('/customers'), { key: 'cu-new', label: 'إضافة عميل', path: '/customers?new=1', icon: PlusCircle }],
  },
  {
    key: 'debts', label: 'المديونيات', path: '/debts', scope: 'section', icon: CreditCard, module: 'debts', group: 'المبيعات والمالية',
    children: [all('/debts'), { key: 'db-collect', label: 'التحصيل', path: '/debts/collect', icon: CreditCard }],
  },
  {
    /* الشيكات الصادرة والواردة — بجانب المديونيات في المالية، ولونها لون وحدتها */
    key: 'cheques', label: 'الشيكات', path: '/cheques', scope: 'section', icon: Landmark, module: 'debts', group: 'المبيعات والمالية',
    children: [
      { key: 'ch-all', label: 'كل الشيكات', path: '/cheques', icon: Landmark },
    ],
  },
  {
    key: 'expenses', label: 'المصروفات', path: '/expenses', scope: 'section', icon: Receipt, module: 'expenses', group: 'المبيعات والمالية',
    children: [all('/expenses'), add('/expenses', 'مصروف جديد')],
  },
  {
    key: 'reports', label: 'التقارير', path: '/reports', scope: 'section', icon: BarChart3, module: 'reports', group: 'المبيعات والمالية',
    children: [all('/reports')],
  },
];

/** عناصر مشتركة تظهر في قائمة كل قسم بروابطها العامة */
export const GLOBAL_NAV_ITEMS: NavItemDef[] = [
  { key: 'academy', label: 'الكورسات والكتب', path: '/academy', scope: 'global', icon: GraduationCap, module: 'academy', group: 'المعرفة والإعداد' },
  {
    /* «الحسابات» بيظهر بس في الوضع المحاسبي — الفلترة وقت الرندر في SectionSidebar،
       والعنصر نفسه بيفضل في الملف عشان الوضع المحاسبي ما يحتاجش تعديل هنا. */
    key: 'accounting', label: 'الحسابات', path: '/accounting', scope: 'global', icon: Calculator, module: 'accounting', group: 'المبيعات والمالية',
    children: [
      { key: 'acc-tree', label: 'شجرة الحسابات', path: '/accounting/accounts', icon: BookOpen },
      { key: 'acc-journal', label: 'القيود اليومية', path: '/accounting/journal', icon: ClipboardList },
      { key: 'acc-ledger', label: 'دفتر الأستاذ', path: '/accounting/ledger', icon: Layers },
      { key: 'acc-tb', label: 'ميزان المراجعة', path: '/accounting/trial-balance', icon: BarChart3 },
      { key: 'acc-is', label: 'قائمة الدخل', path: '/accounting/income-statement', icon: BarChart3 },
      { key: 'acc-bs', label: 'الميزانية العمومية', path: '/accounting/balance-sheet', icon: FileText },
      { key: 'acc-aging', label: 'أعمار الديون', path: '/accounting/aging', icon: History },
    ],
  },
  { key: 'settings', label: 'الإعدادات', path: '/settings', scope: 'global', icon: Settings, module: 'settings', group: 'المعرفة والإعداد' },
];

export interface ResolvedNavItem extends NavItemDef {
  /** لون أيقونة التنقل — من سجل الألوان الواحد في sections.ts */
  colorClass: string;
  /** المسار النهائي الجاهز للتنقل */
  href: string;
  /** الوجوه الفرعية بمساراتها النهائية */
  children?: (NavSubItemDef & { href: string })[];
}

/** يحوّل مسار فرعي (نسبي على القسم) لمسار كامل جاهز — وبيقبل ?view= */
function resolveSub(basePath: string, sub: NavSubItemDef): NavSubItemDef & { href: string } {
  const [p, q] = sub.path.split('?');
  return { ...sub, href: q !== undefined ? `${basePath}${p}?${q}` : `${basePath}${p}` };
}

/**
 * يبني قائمة القسم كاملة:
 * عناصر تشغيلية بروابط داخل نطاق القسم + العناصر المشتركة بروابط عامة
 */
export function buildSectionNav(sectionId: SectionId): ResolvedNavItem[] {
  const basePath = SECTIONS[sectionId].basePath;
  return [
    ...SECTION_NAV_ITEMS.map((item) => ({
      ...item,
      colorClass: NAV_COLOR_CLASSES[item.module] ?? '',
      href: `${basePath}${item.path}`,
      children: item.children?.map((c) => resolveSub(basePath, c)),
    })),
    ...GLOBAL_NAV_ITEMS.map((item) => {
      // عناصر عامة تفتح داخل نطاق القسم حتى تبقى نفس القائمة الجانبية للقسم
      const insideSection = ['settings', 'academy', 'books', 'accounting'].includes(item.key);
      return {
        ...item,
        colorClass: NAV_COLOR_CLASSES[item.module] ?? '',
        // العناصر العامة كانت بتفقد أبناءها؛ «الحسابات» محتاج أبناءه داخل نطاق القسم
        children: item.children?.length
          ? item.children.map((c) => ({ ...c, href: insideSection ? `${basePath}${c.path}` : c.path }))
          : undefined,
        href: insideSection ? `${basePath}/${item.key}` : item.path,
      };
    }),
  ];
}
