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
} from 'lucide-react';
import { SECTIONS } from './sections';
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
}

export interface NavItemDef {
  key: string;
  label: string;
  /** المسار داخل القسم للعناصر scoped، أو المسار المطلق للعناصر العامة */
  path: string;
  scope: 'section' | 'global';
  icon: LucideIcon;
  colorClass: string;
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
    key: 'raw-materials', label: 'المواد الخام', path: '/raw-materials', scope: 'section', icon: FlaskConical, module: 'raw-materials', colorClass: 'text-blue-500', group: 'المدخلات والمشتريات',
    children: [all('/raw-materials'), add('/raw-materials', 'إضافة خامة')],
  },
  {
    key: 'suppliers', label: 'الموردون', path: '/suppliers', scope: 'section', icon: Truck, module: 'suppliers', colorClass: 'text-slate-500', group: 'المدخلات والمشتريات',
    children: [all('/suppliers'), add('/suppliers', 'إضافة مورد')],
  },
  {
    key: 'purchases', label: 'المشتريات', path: '/purchases', scope: 'section', icon: ShoppingCart, module: 'purchases', colorClass: 'text-sky-700', group: 'المدخلات والمشتريات',
    children: [
      { key: 'pur-orders', label: 'أوامر الشراء', path: '/purchases', icon: List },
      { key: 'pur-new', label: 'أمر شراء جديد', path: '/purchases/new', icon: PlusCircle },
      { key: 'pur-receipts', label: 'أذون الاستلام', path: '/purchases/receipts', icon: Truck },
      { key: 'pur-accounts', label: 'حسابات الموردين', path: '/purchases/accounts', icon: CreditCard },
      { key: 'pur-report', label: 'تقرير المشتريات', path: '/purchases/report', icon: BarChart3 },
    ],
  },
  {
    key: 'formulas', label: 'التركيبات', path: '/formulas', scope: 'section', icon: Beaker, module: 'formulas', colorClass: 'text-purple-600', group: 'التركيبات والمنتجات',
    children: [all('/formulas'), add('/formulas', 'إضافة تركيبة'), { key: 'f-cats', label: 'أقسام التركيبات', path: '/formulas/categories', icon: Layers }, { key: 'f-qualities', label: 'إدارة الجودات', path: '/formulas/qualities', icon: Award }],
  },
  {
    key: 'formula-lab', label: 'تكلفة وتسعير الطلبية', path: '/formula-lab', scope: 'section', icon: FlaskConical, module: 'formula-lab', colorClass: 'text-[var(--nav-amber600)]', group: 'التركيبات والمنتجات',
    /* الوجوه موجودة في الأقسام التلاتة — كانت في العطور بس */
    children: [
      { key: 'fl-lab', label: 'تسعير الطلبية', path: '/formula-lab', icon: FlaskConical },
      { key: 'fl-designs', label: 'معرض فلتر الأقسام', path: '/formula-lab/filter-designs', icon: LayoutGrid },
    ],
  },
  {
    key: 'products', label: 'المنتجات', path: '/products', scope: 'section', icon: Package, module: 'products', colorClass: 'text-green-500', group: 'التركيبات والمنتجات',
    children: [all('/products'), add('/products', 'إضافة منتج')],
  },
  {
    key: 'packaging', label: 'العبوات والتغليف', path: '/packaging', scope: 'section', icon: Tag, module: 'packaging', colorClass: 'text-fuchsia-500', group: 'التركيبات والمنتجات',
    children: [all('/packaging'), add('/packaging', 'إضافة صنف تعبئة')],
  },
  {
    key: 'production', label: 'التصنيع', path: '/production', scope: 'section', icon: Factory, module: 'production', colorClass: 'text-cyan-500', group: 'التصنيع والمخزون',
    children: [all('/production'), add('/production', 'أمر تصنيع جديد')],
  },
  {
    /* «المخازن» هو القسم الرئيسي؛ المستودعات والتحويلات والجرد وجوه فرعية جوّه. */
    key: 'inventory', label: 'المخازن والمستودعات', path: '/inventory', scope: 'section', icon: Warehouse, module: 'inventory', colorClass: 'text-orange-500', group: 'التصنيع والمخازن',
    children: [
      { key: 'inv-all', label: 'المخزون', path: '/inventory', icon: Boxes },
      { key: 'inv-mov', label: 'الحركات', path: '/inventory/movements', icon: ArrowLeftRight },
      { key: 'wh-all', label: 'المستودعات', path: '/warehouses', icon: Warehouse },
      { key: 'wh-transfers', label: 'التحويلات بين المستودعات', path: '/warehouses?tab=transfers', icon: ArrowLeftRight },
      { key: 'wh-stocktakes', label: 'جرد المستودعات', path: '/warehouses?tab=stocktakes', icon: ClipboardList },
    ],
  },
  {
    key: 'pos', label: 'الكاشير (POS)', path: '/pos', scope: 'section', icon: ScanBarcode, module: 'pos', colorClass: 'text-emerald-700', group: 'المبيعات والمالية',
    children: [],
  },
  {
    /* الفواتير والمبيعات صفحة واحدة بتابين — عنصر واحد في السايدبار
       والتابين لسه بيوصلوا لكل الشاشات والإجراءات القديمة. */
    key: 'invoices', label: 'الفواتير والمبيعات', path: '/invoices', scope: 'section', icon: FileText, module: 'invoices', colorClass: 'text-red-500', group: 'المبيعات والمالية',
    children: [
      { key: 'inv-all', label: 'الفواتير', path: '/invoices', icon: FileText },
      { key: 'sale-all', label: 'المبيعات', path: '/sales', icon: ShoppingCart },
      add('/invoices', 'فاتورة جديدة'),
      add('/sales', 'بيع جديد'),
    ],
  },
  {
    key: 'customers', label: 'العملاء', path: '/customers', scope: 'section', icon: Users, module: 'customers', colorClass: 'text-blue-400', group: 'المبيعات والمالية',
    children: [all('/customers'), { key: 'cu-new', label: 'إضافة عميل', path: '/customers?new=1', icon: PlusCircle }],
  },
  {
    key: 'debts', label: 'المديونيات', path: '/debts', scope: 'section', icon: CreditCard, module: 'debts', colorClass: 'text-rose-500', group: 'المبيعات والمالية',
    children: [all('/debts'), { key: 'db-collect', label: 'التحصيل', path: '/debts/collect', icon: CreditCard }],
  },
  {
    key: 'expenses', label: 'المصروفات', path: '/expenses', scope: 'section', icon: Receipt, module: 'expenses', colorClass: 'text-yellow-500', group: 'المبيعات والمالية',
    children: [all('/expenses'), add('/expenses', 'مصروف جديد')],
  },
  {
    key: 'reports', label: 'التقارير', path: '/reports', scope: 'section', icon: BarChart3, module: 'reports', colorClass: 'text-indigo-500', group: 'المبيعات والمالية',
    children: [all('/reports')],
  },
];

/** عناصر مشتركة تظهر في قائمة كل قسم بروابطها العامة */
export const GLOBAL_NAV_ITEMS: NavItemDef[] = [
  { key: 'academy', label: 'الكورسات والكتب', path: '/academy', scope: 'global', icon: GraduationCap, module: 'academy', colorClass: 'text-pink-500', group: 'المعرفة والإعداد' },
  {
    /* «الحسابات» بيظهر بس في الوضع المحاسبي — الفلترة وقت الرندر في SectionSidebar،
       والعنصر نفسه بيفضل في الملف عشان الوضع المحاسبي ما يحتاجش تعديل هنا. */
    key: 'accounting', label: 'الحسابات', path: '/accounting', scope: 'global', icon: Calculator, module: 'accounting', colorClass: 'text-slate-600', group: 'المبيعات والمالية',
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
  { key: 'settings', label: 'الإعدادات', path: '/settings', scope: 'global', icon: Settings, module: 'settings', colorClass: 'text-gray-500', group: 'المعرفة والإعداد' },
];

export interface ResolvedNavItem extends NavItemDef {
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
      href: `${basePath}${item.path}`,
      children: item.children?.map((c) => resolveSub(basePath, c)),
    })),
    ...GLOBAL_NAV_ITEMS.map((item) => {
      // عناصر عامة تفتح داخل نطاق القسم حتى تبقى نفس القائمة الجانبية للقسم
      const insideSection = ['settings', 'academy', 'books', 'accounting'].includes(item.key);
      return {
        ...item,
        // العناصر العامة كانت بتفقد أبناءها؛ «الحسابات» محتاج أبناءه داخل نطاق القسم
        children: item.children?.length
          ? item.children.map((c) => ({ ...c, href: insideSection ? `${basePath}${c.path}` : c.path }))
          : undefined,
        href: insideSection ? `${basePath}/${item.key}` : item.path,
      };
    }),
  ];
}
