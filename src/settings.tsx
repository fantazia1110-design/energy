/* ═════════ ملف الإعدادات الموحّد — كان ثمانية ملفات في src/config ودُمجت هنا ═════════ */
/* (sections + navigation + category-filter + formula-card-designs + page-settings + section-stats + templates + demoTables) */
import { DEMOT_COLORS, SECTION_PALETTE } from '@/design/palette/screens/core';
import { AlertTriangle, Archive, ArrowLeftRight, Award, BarChart3, Beaker, BookOpen, BookText, Boxes, Building, Building2, Calculator, Calendar, CheckCircle, ClipboardList, Coins, CreditCard, DollarSign, Download, Droplets, Factory, FileCheck2, FileEdit, FileText, FlaskConical, GraduationCap, History, Hourglass, Landmark, Layers, LayoutGrid, List, ListTree, type LucideIcon, Package, Palette, Play, PlusCircle, Receipt, RotateCcw, Scale, ScanBarcode, Settings, ShoppingCart, Star, Tag, TrendingDown, TrendingUp, Truck, Users, Wallet, Warehouse, XCircle } from 'lucide-react';


/* ═══ من src/config/formula-card-designs.ts (مدمج) ═══ */
/**
 * التصميم المعتمد الوحيد لكروت التركيبات — «حقل اللون».
 * لون الكارت والأزرار من لون قسم التركيبة، وكل شارة تحتفظ بلونها وشكلها:
 * القسم بلونه، الحالة بحالتها، الجودة بدرجتها، والكود بهويته.
 * التفاصيل في formula-card-designs.css
 */

export interface FormulaCardDesignDef {
  id: number;
  title: string;
  desc: string;
}

export const FORMULA_CARD_DESIGNS: FormulaCardDesignDef[] = [
  { id: 3, title: 'حقل اللون', desc: 'مساحة لون القسم على اليمين — الشارات الأربع تحت الوصف وأزرار الموقع بلون القسم' },
];

/** مفتاح حفظ التصميم المعتمد (يحفظ الاختيار السابق ويقع تلقائياً على التصميم المعتمد) */
export const FORMULA_CARD_DESIGN_STORAGE_KEY = 'bravo_formula_card_design_v3';

/** حدث يُطلق عند تغيير التصميم عشان كل الصفحات المفتوحة تتحدّث */
export const FORMULA_CARD_DESIGN_EVENT = 'bravo:formula-card-design-changed-v3';

export const DEFAULT_FORMULA_CARD_DESIGN = FORMULA_CARD_DESIGNS[0].id;

/* ═══ من src/config/page-settings.ts (مدمج) ═══ */
/**
 * إعدادات الشاشات — المصدر المركزي الوحيد لهُوية الصفحة (عنوان · وصف · أيقونة · مسارات).
 *
 * النطاق الحالي: شاشات المحاسبة السبع التي تخدم 32 مسارًا (4 أقسام × 8 مسارات).
 * الشاشات الأخرى تظل مخصّصة بهُويتها داخل مكوّنها — لا يُضاف هنا إلا شاشة
 * تصلح لـ`PageRenderer` فعلًا (رأس ثابت + جسم مخصّص).
 *
 * أي تغيير في عنوان/وصف/أيقونة أي شاشة من هذه السبع يتم من هنا فقط.
 */
export type PageId = 'accounts-tree' | 'aging' | 'ledger' | 'trial-balance' | 'balance-sheet' | 'income-statement' | 'journal';

export interface PageSetting {
  readonly id: PageId;
  /** عنوان الصفحة كما يظهر في الهيدر */
  readonly title: string;
  /**
   * الوصف الأساسي الثابت. غائب = الشاشة تبني وصفها من البيانات (تاريخ/فترة)
   * وتمرّره لـ`PageRenderer` صريحًا.
   */
  readonly subtitle?: string;
  readonly icon: LucideIcon;
  /** القسم المالك (للهوية اللونية --sc) */
  readonly section: 'accounting';
  /** المسارات التي تخدمها الشاشة — نفس المكوّن يخدم الأقسام الأربعة */
  readonly paths: readonly string[];
}

/** مسارات المحاسبة: الجذر + الأقسام الثلاثة الملوّنة (بنفس اقتصاد الحسابات) */
const SECTION_ROOTS = ['', '/detergents'] as const;

const pathsFor = (suffix: string) => SECTION_ROOTS.map((root) => `${root}/accounting${suffix}`);

export const PAGE_SETTINGS: Readonly<Record<PageId, PageSetting>> = {
  'accounts-tree': {
    id: 'accounts-tree',
    title: 'شجرة الحسابات',
    subtitle: 'الأرصدة مجمعة لأعلى الشجرة',
    icon: ListTree,
    section: 'accounting',
    paths: [...pathsFor(''), ...pathsFor('/accounts')],
  },
  aging: {
    id: 'aging',
    title: 'أعمار الديون',
    subtitle: 'أرصدة العملاء المتبقية موزعة على شرائح عمر الفاتورة',
    icon: Hourglass,
    section: 'accounting',
    paths: pathsFor('/aging'),
  },
  ledger: {
    id: 'ledger',
    title: 'دفتر الأستاذ',
    subtitle: 'حركات الحساب بالترتيب مع رصيد جاري',
    icon: BookText,
    section: 'accounting',
    paths: pathsFor('/ledger'),
  },
  'trial-balance': {
    id: 'trial-balance',
    title: 'ميزان المراجعة',
    subtitle: 'أرصدة كل الحسابات حتى تاريخ محدد',
    icon: Scale,
    section: 'accounting',
    paths: pathsFor('/trial-balance'),
  },
  'balance-sheet': {
    id: 'balance-sheet',
    title: 'الميزانية العمومية',
    icon: Landmark,
    section: 'accounting',
    paths: pathsFor('/balance-sheet'),
  },
  'income-statement': {
    id: 'income-statement',
    title: 'قائمة الدخل',
    icon: TrendingUp,
    section: 'accounting',
    paths: pathsFor('/income-statement'),
  },
  journal: {
    id: 'journal',
    title: 'القيود اليومية',
    subtitle: 'كل قيد متوازن مدين = دائن',
    icon: BookOpen,
    section: 'accounting',
    paths: pathsFor('/journal'),
  },
};

/** كل المسارات المُدارة من هذا المصدر (32 مسارًا) — يستخدمها فحص الاتساق. */
export const MANAGED_PAGE_PATHS: readonly string[] = Object.values(PAGE_SETTINGS).flatMap((p) => p.paths);

/* ═══ من src/config/section-stats.tsx (مدمج) ═══ */
export interface StatDef {
  label: string;
  icon: LucideIcon;
  size?: number;
  /** قيمة العرض في التمبليت */
  value?: string;
}

/** أيقونة الكارت من التعريف المشترك */
export function StatIcon({ def, size }: { def: StatDef; size?: number }) {
  const Icon = def.icon;
  return <Icon size={size ?? def.size ?? 20} />;
}

/** تعريفات الكروت الحقيقية — مصدر واحد للتمبليت ولصفحات الأقسام */
export const SECTION_STATS: Record<string, StatDef[]> = {
  'raw-materials': [
    { label: 'إجمالي المواد', icon: FlaskConical, size: 24, value: '248' },
    { label: 'رصيد كافٍ', icon: CheckCircle, size: 24, value: '186' },
    { label: 'رصيد منخفض', icon: AlertTriangle, size: 24, value: '41' },
    { label: 'نفد المخزون', icon: XCircle, size: 24, value: '21' },
  ],
  suppliers: [
    { label: 'إجمالي الموردين', icon: Truck, size: 24, value: '12' },
    { label: 'موردين نشطين', icon: CheckCircle, size: 24, value: '10' },
    { label: 'إجمالي المواد', icon: Package, size: 24, value: '96' },
    { label: 'إجمالي قيمة المواد', icon: DollarSign, size: 24, value: '1.2M' },
    { label: 'أرصدة مستحقة', icon: AlertTriangle, size: 24, value: '84K' },
  ],
  customers: [
    { label: 'إجمالي العملاء', icon: Users, value: '64' },
    { label: 'إجمالي المديونية', icon: CreditCard, value: '148K' },
    { label: 'عملاء لديك ديون', icon: CreditCard, value: '23' },
    { label: 'عملاء رصيد صفري', icon: Users, value: '11' },
  ],
  formulas: [
    { label: 'إجمالي التركيبات', icon: Beaker, value: '48' },
    { label: 'تركيبات جاهزة', icon: CheckCircle, value: '29' },
    { label: 'قيد الاختبار', icon: FlaskConical, value: '7' },
    { label: 'مسودات', icon: FileText, value: '12' },
  ],
  products: [
    { label: 'إجمالي المنتجات', icon: Package, value: '132' },
    { label: 'إجمالي الكمية', icon: Package, value: '1,850' },
    { label: 'قيمة المخزون', icon: TrendingUp, value: '412K' },
    { label: 'أصناف منخفضة', icon: Package, value: '9' },
  ],
  production: [
    { label: 'إجمالي الطلبيات', icon: Factory, value: '86' },
    { label: 'قيد التنفيذ', icon: Play, value: '14' },
    { label: 'مكتملة', icon: CheckCircle, value: '61' },
    { label: 'إجمالي الإنتاج', icon: Factory, value: '2,340' },
  ],
  inventory: [
    { label: 'أصناف نافدة', icon: Warehouse, value: '18' },
    { label: 'قيمة المخزون', icon: FlaskConical, value: '318K' },
    { label: 'منتجات', icon: Package, value: '132' },
    { label: 'أصناف منخفضة', icon: AlertTriangle, value: '23' },
  ],
  sales: [
    { label: 'إجمالي المبيعات', icon: TrendingUp, value: '684K' },
    { label: 'إيرادات اليوم', icon: Calendar, value: '12.4K' },
    { label: 'طلبات اليوم', icon: ShoppingCart, value: '48' },
    { label: 'متوسط قيمة الطلب', icon: CreditCard, value: '1,240' },
  ],
  invoices: [
    { label: 'إجمالي الفواتير', icon: FileText, value: '212' },
    { label: 'إجمالي المحصل', icon: FileText, value: '540K' },
    { label: 'إجمالي المتبقي', icon: FileText, value: '96K' },
    { label: 'متأخرات', icon: FileText, value: '31' },
  ],
  debts: [
    { label: 'إجمالي المديونيات', icon: TrendingDown, value: '148K' },
    { label: 'إجمالي المتأخرات', icon: Users, value: '62K' },
    { label: 'متابعة متأخرة', icon: AlertTriangle, value: '18' },
    { label: 'متأخرات حرجة', icon: AlertTriangle, value: '6' },
  ],
  reports: [
    { label: 'إجمالي الإيرادات', icon: TrendingUp, value: '1.2M' },
    { label: 'إجمالي التكلفة', icon: TrendingDown, value: '742K' },
    { label: 'صافي الربح', icon: DollarSign, value: '458K' },
  ],
  books: [
    { label: 'كتب منشورة', icon: BookOpen, value: '64' },
    { label: 'إجمالي التحميلات', icon: Download, value: '12,480' },
    { label: 'كتب رقمية', icon: Download, value: '58' },
    { label: 'كتب مميزة', icon: Star, value: '9' },
  ],
  academy: [
    { label: 'دورات مكتملة', icon: Award, value: '24' },
    { label: 'إجمالي المتدربين', icon: Users, value: '842' },
  ],
  expenses: [
    { label: 'إجمالي المصروفات', icon: TrendingDown, value: '184K' },
  ],
  settings: [
    { label: 'إعدادات الشركة', icon: Building, size: 24, value: 'BRAVO' },
    { label: 'المستخدمون', icon: Users, size: 24, value: '12' },
    { label: 'الصلاحيات', icon: Layers, size: 24, value: '8' },
    { label: 'العملات والوحدات', icon: Coins, size: 24, value: '18' },
  ],
  dashboard: [
    { label: 'إجمالي المنتجات', icon: Package, value: '132' },
    { label: 'التركيبات', icon: Beaker, value: '48' },
    { label: 'المواد الخام', icon: FlaskConical, value: '248' },
    { label: 'الموردون', icon: Truck, value: '12' },
  ],
};

/* ═══ من src/config/demoTables.ts (مدمج) ═══ */
/**
 * بيانات عرض لكل قسم — بتوضّح Contents اللي بتظهر في القسم الحقيقي.
 *
 * كل قسم ليه أعمدته وصفوفه، فبلوك «الجدول وصفوفه» في معرض القوالب
 * بيبقى نفس الجدول اللي في الصفحة الأصلية بالحرف.
 */

export type DemoKind =
  | 'code'
  | 'text'
  | 'strong'
  | 'pill'
  | 'status'
  | 'money'
  | 'qty'
  | 'date'
  | 'number';

export interface DemoCol {
  key: string;
  header: string;
  className?: string;
  kind: DemoKind;
  /** اسم الحقل في الصف */
  field?: string;
  /** لون الشارة */
  tone?: string;
  /** لاحقة أو نص صغير يظهر تحت القيمة */
  sub?: string;
}

export type DemoRow = Record<string, string | number>;

export interface DemoTable {
  empty: string;
  cols: DemoCol[];
  rows: DemoRow[];
}

const RM_STATUS = 'متوفر';

export const DEMO_TABLES: Record<string, DemoTable> = {
  'raw-materials': {
    empty: 'مفيش مواد خام',
    cols: [
      { key: 'code', header: 'الكود', className: 'rm-col-code', kind: 'code', field: 'code' },
      {
        key: 'name',
        header: 'اسم المادة',
        className: 'rm-col-name',
        kind: 'text',
        field: 'name',
        sub: 'en',
      },
      { key: 'category', header: 'التصنيف', className: 'rm-col-category', kind: 'pill', field: 'category', tone: DEMOT_COLORS.blue700 },
      { key: 'price', header: 'السعر', className: 'rm-col-price', kind: 'money', field: 'price', sub: 'unit' },
      { key: 'qty', header: 'الكمية', className: 'rm-col-qty', kind: 'qty', field: 'qty', sub: 'unit' },
      { key: 'status', header: 'الحالة', className: 'rm-col-status', kind: 'status', field: 'status' },
      { key: 'actions', header: 'الإجراءات', className: 'rm-col-actions', kind: 'text' },
    ],
    rows: [
      { id: '1', code: 'RM-001', name: 'سلفات سوديوم لوريث (SLES)', en: 'Sodium Laureth Sulfate', inci: 'SLES', category: 'مواد فعالة سطحياً', price: 95, qty: 250, unit: 'جم', status: RM_STATUS },
      { id: '2', code: 'RM-002', name: 'كوكاميدوبروبيل بيتاين', en: 'Cocamidopropyl Betaine', inci: 'CAPB', category: 'مواد فعالة سطحياً', price: 120, qty: 80, unit: 'جم', status: 'مخزون منخفض' },
      { id: '3', code: 'RM-003', name: 'جلسرين نباتي', en: 'Vegetable Glycerin', inci: 'Glycerin', category: 'مرطبات', price: 45, qty: 15, unit: 'جم', status: 'نفذ المخزون' },
    ],
  },

  customers: {
    empty: 'مفيش عملاء',
    cols: [
      { key: 'code', header: 'الكود', className: 'rm-col-code', kind: 'code', field: 'code' },
      { key: 'name', header: 'اسم العميل', className: 'rm-col-name', kind: 'text', field: 'name', sub: 'phone' },
      { key: 'type', header: 'النوع', className: 'rm-col-category', kind: 'pill', field: 'type', tone: DEMOT_COLORS.sky500 },
      { key: 'debt', header: 'المديونية', className: 'rm-col-price', kind: 'money', field: 'debt' },
      { key: 'invoices', header: 'عدد الفواتير', className: 'rm-col-qty', kind: 'number', field: 'invoices' },
      { key: 'status', header: 'الحالة', className: 'rm-col-status', kind: 'status', field: 'status' },
      { key: 'actions', header: 'الإجراءات', className: 'rm-col-actions', kind: 'text' },
    ],
    rows: [
      { id: '1', code: 'CU-001', name: 'شركة النور للتوزيع', phone: '0100 123 4567', type: 'جملة', debt: 12500, invoices: 18, status: 'نشط' },
      { id: '2', code: 'CU-002', name: 'مؤسسة الفجر', phone: '0111 987 6543', type: 'تجزئة', debt: 3200, invoices: 7, status: 'نشط' },
      { id: '3', code: 'CU-003', name: 'سوبرماركت الأمل', phone: '0122 555 8899', type: 'جملة', debt: 0, invoices: 25, status: 'مسدد' },
    ],
  },

  suppliers: {
    empty: 'مفيش موردين',
    cols: [
      { key: 'code', header: 'الكود', className: 'rm-col-code', kind: 'code', field: 'code' },
      { key: 'name', header: 'اسم المورد', className: 'rm-col-name', kind: 'text', field: 'name', sub: 'contact' },
      { key: 'category', header: 'التصنيف', className: 'rm-col-category', kind: 'pill', field: 'category', tone: DEMOT_COLORS.c7c6f5d },
      { key: 'balance', header: 'الرصيد', className: 'rm-col-price', kind: 'money', field: 'balance' },
      { key: 'orders', header: 'عدد الطلبات', className: 'rm-col-qty', kind: 'number', field: 'orders' },
      { key: 'status', header: 'الحالة', className: 'rm-col-status', kind: 'status', field: 'status' },
      { key: 'actions', header: 'الإجراءات', className: 'rm-col-actions', kind: 'text' },
    ],
    rows: [
      { id: '1', code: 'SU-001', name: 'شركة الكيمياء المتحدة', contact: '022 334 5566', category: 'مواد خام', balance: 24800, orders: 32, status: 'نشط' },
      { id: '2', code: 'SU-002', name: 'الشرق للأدوات', contact: '022 778 1122', category: 'معدات', balance: 6400, orders: 11, status: 'نشط' },
      { id: '3', code: 'SU-003', name: 'نيو سبلاي', contact: '010 9090 1212', category: 'عبوات', balance: 0, orders: 19, status: 'مسدد' },
    ],
  },

  formulas: {
    empty: 'مفيش تركيبات',
    cols: [
      { key: 'code', header: 'الكود', className: 'rm-col-code', kind: 'code', field: 'code' },
      { key: 'name', header: 'اسم التركيبة', className: 'rm-col-name', kind: 'text', field: 'name', sub: 'desc' },
      { key: 'category', header: 'التصنيف', className: 'rm-col-category', kind: 'pill', field: 'category', tone: DEMOT_COLORS.violet600 },
      { key: 'cost', header: 'التكلفة', className: 'rm-col-price', kind: 'money', field: 'cost' },
      { key: 'items', header: 'عدد المكونات', className: 'rm-col-qty', kind: 'number', field: 'items' },
      { key: 'status', header: 'الحالة', className: 'rm-col-status', kind: 'status', field: 'status' },
      { key: 'actions', header: 'الإجراءات', className: 'rm-col-actions', kind: 'text' },
    ],
    rows: [
      { id: '1', code: 'FR-001', name: 'شامبو ترميمي للشعر', desc: 'شامبو ترميمي للشعر', category: 'عناية بالشعر', cost: 68.5, items: 12, status: 'معتمدة' },
      { id: '2', code: 'FR-002', name: 'كريم ترطيب يومي', desc: 'كريم يومي للبشرة', category: 'عناية بالبشرة', cost: 42, items: 8, status: 'معتمدة' },
      { id: '3', code: 'FR-003', name: 'سائل غسيل مركز', desc: 'منظف مركز', category: 'منظفات', cost: 31.75, items: 6, status: 'مسودة' },
    ],
  },

  'formula-lab': {
    empty: 'مفيش طلبيات',
    cols: [
      { key: 'code', header: 'رقم الطلبية', className: 'rm-col-code', kind: 'code', field: 'code' },
      { key: 'name', header: 'التركيبة', className: 'rm-col-name', kind: 'text', field: 'name', sub: 'desc' },
      { key: 'type', header: 'النوع', className: 'rm-col-category', kind: 'pill', field: 'type', tone: DEMOT_COLORS.amber600 },
      { key: 'cost', header: 'التكلفة', className: 'rm-col-price', kind: 'money', field: 'cost' },
      { key: 'price', header: 'سعر البيع', className: 'rm-col-qty', kind: 'money', field: 'price' },
      { key: 'status', header: 'الحالة', className: 'rm-col-status', kind: 'status', field: 'status' },
      { key: 'actions', header: 'الإجراءات', className: 'rm-col-actions', kind: 'text' },
    ],
    rows: [
      { id: '1', code: 'ORD-001', name: 'شامبو ترميمي للشعر', desc: 'دفعة 500 جم', type: 'إنتاج', cost: 34250, price: 52000, status: 'محسوبة' },
      { id: '2', code: 'ORD-002', name: 'كريم ترطيب يومي', desc: 'دفعة 250 جم', type: 'تسعير', cost: 21000, price: 33000, status: 'مسودة' },
      { id: '3', code: 'ORD-003', name: 'سائل غسيل مركز', desc: 'دفعة 1 لتر', type: 'إنتاج', cost: 15875, price: 26000, status: 'محسوبة' },
    ],
  },

  products: {
    empty: 'مفيش منتجات',
    cols: [
      { key: 'code', header: 'الكود', className: 'rm-col-code', kind: 'code', field: 'code' },
      { key: 'name', header: 'اسم المنتج', className: 'rm-col-name', kind: 'text', field: 'name', sub: 'sku' },
      { key: 'category', header: 'التصنيف', className: 'rm-col-category', kind: 'pill', field: 'category', tone: DEMOT_COLORS.cyan600 },
      { key: 'price', header: 'السعر', className: 'rm-col-price', kind: 'money', field: 'price' },
      { key: 'qty', header: 'المخزون', className: 'rm-col-qty', kind: 'qty', field: 'qty', sub: 'unit' },
      { key: 'status', header: 'الحالة', className: 'rm-col-status', kind: 'status', field: 'status' },
      { key: 'actions', header: 'الإجراءات', className: 'rm-col-actions', kind: 'text' },
    ],
    rows: [
      { id: '1', code: 'PR-001', name: 'شامبو ترميمي 250 جم', sku: 'SKU-SH-250', category: 'عناية بالشعر', price: 145, qty: 120, unit: 'قطعة', status: 'متوفر' },
      { id: '2', code: 'PR-002', name: 'كريم مرطب 50 جم', sku: 'SKU-CR-50', category: 'عناية بالبشرة', price: 95, qty: 35, unit: 'قطعة', status: 'مخزون منخفض' },
      { id: '3', code: 'PR-003', name: 'سائل غسيل 1 لتر', sku: 'SKU-LQ-1L', category: 'منظفات', price: 78, qty: 0, unit: 'قطعة', status: 'نفذ المخزون' },
    ],
  },

  production: {
    empty: 'مفيش دفعات',
    cols: [
      { key: 'code', header: 'رقم الأمر', className: 'rm-col-code', kind: 'code', field: 'code' },
      { key: 'name', header: 'المنتج', className: 'rm-col-name', kind: 'text', field: 'name', sub: 'formula' },
      { key: 'type', header: 'الحالة', className: 'rm-col-category', kind: 'pill', field: 'type', tone: DEMOT_COLORS.teal600 },
      { key: 'qty', header: 'الكمية', className: 'rm-col-qty', kind: 'qty', field: 'qty', sub: 'unit' },
      { key: 'date', header: 'التاريخ', className: 'rm-col-price', kind: 'date', field: 'date' },
      { key: 'status', header: 'الحالة', className: 'rm-col-status', kind: 'status', field: 'status' },
      { key: 'actions', header: 'الإجراءات', className: 'rm-col-actions', kind: 'text' },
    ],
    rows: [
      { id: '1', code: 'MO-001', name: 'شامبو ترميمي 250 جم', formula: 'FR-001', type: 'إنتاج', qty: 500, unit: 'قطعة', date: '2026/03/12', status: 'قيد التنفيذ' },
      { id: '2', code: 'MO-002', name: 'كريم مرطب 50 جم', formula: 'FR-002', type: 'إنتاج', qty: 200, unit: 'قطعة', date: '2026/03/14', status: 'مكتملة' },
      { id: '3', code: 'MO-003', name: 'سائل غسيل 1 لتر', formula: 'FR-003', type: 'تخزين', qty: 150, unit: 'قطعة', date: '2026/03/15', status: 'مخطط' },
    ],
  },

  inventory: {
    empty: 'مفيش أصناف',
    cols: [
      { key: 'code', header: 'الكود', className: 'rm-col-code', kind: 'code', field: 'code' },
      { key: 'name', header: 'الصنف', className: 'rm-col-name', kind: 'text', field: 'name', sub: 'cat' },
      { key: 'location', header: 'الموقع', className: 'rm-col-category', kind: 'pill', field: 'location', tone: DEMOT_COLORS.red600 },
      { key: 'value', header: 'القيمة', className: 'rm-col-price', kind: 'money', field: 'value' },
      { key: 'qty', header: 'الرصيد', className: 'rm-col-qty', kind: 'qty', field: 'qty', sub: 'unit' },
      { key: 'status', header: 'الحالة', className: 'rm-col-status', kind: 'status', field: 'status' },
      { key: 'actions', header: 'الإجراءات', className: 'rm-col-actions', kind: 'text' },
    ],
    rows: [
      { id: '1', code: 'IV-001', name: 'عبوة 250 جم', cat: 'عبوات', location: 'مخزن A', value: 8750, qty: 500, unit: 'قطعة', status: 'متوفر' },
      { id: '2', code: 'IV-002', name: 'كرتونة 12 قطعة', cat: 'تغليف', location: 'مخزن B', value: 3200, qty: 80, unit: 'قطعة', status: 'مخزون منخفض' },
      { id: '3', code: 'IV-003', name: 'جركن 5 لتر', cat: 'عبوات', location: 'مخزن A', value: 1150, qty: 0, unit: 'قطعة', status: 'نفذ المخزون' },
    ],
  },

  sales: {
    empty: 'مفيش مبيعات',
    cols: [
      { key: 'code', header: 'رقم الفاتورة', className: 'rm-col-code', kind: 'code', field: 'code' },
      { key: 'name', header: 'العميل', className: 'rm-col-name', kind: 'text', field: 'name', sub: 'phone' },
      { key: 'type', header: 'طريقة الدفع', className: 'rm-col-category', kind: 'pill', field: 'type', tone: DEMOT_COLORS.green600 },
      { key: 'total', header: 'الإجمالي', className: 'rm-col-price', kind: 'money', field: 'total' },
      { key: 'items', header: 'عدد الأصناف', className: 'rm-col-qty', kind: 'number', field: 'items' },
      { key: 'status', header: 'الحالة', className: 'rm-col-status', kind: 'status', field: 'status' },
      { key: 'actions', header: 'الإجراءات', className: 'rm-col-actions', kind: 'text' },
    ],
    rows: [
      { id: '1', code: 'SA-001', name: 'شركة النور للتوزيع', phone: '0100 123 4567', type: 'آجل', total: 52400, items: 14, status: 'مؤكدة' },
      { id: '2', code: 'SA-002', name: 'مؤسسة الفجر', phone: '0111 987 6543', type: 'نقدي', total: 12850, items: 5, status: 'مدفوعة' },
      { id: '3', code: 'SA-003', name: 'سوبرماركت الأمل', phone: '0122 555 8899', type: 'آجل', total: 33900, items: 9, status: 'مسودة' },
    ],
  },

  invoices: {
    empty: 'مفيش فواتير',
    cols: [
      { key: 'code', header: 'رقم الفاتورة', className: 'rm-col-code', kind: 'code', field: 'code' },
      { key: 'name', header: 'العميل', className: 'rm-col-name', kind: 'text', field: 'name', sub: 'phone' },
      { key: 'type', header: 'النوع', className: 'rm-col-category', kind: 'pill', field: 'type', tone: DEMOT_COLORS.orange700 },
      { key: 'total', header: 'الإجمالي', className: 'rm-col-price', kind: 'money', field: 'total' },
      { key: 'date', header: 'التاريخ', className: 'rm-col-price', kind: 'date', field: 'date' },
      { key: 'status', header: 'الحالة', className: 'rm-col-status', kind: 'status', field: 'status' },
      { key: 'actions', header: 'الإجراءات', className: 'rm-col-actions', kind: 'text' },
    ],
    rows: [
      { id: '1', code: 'INV-1042', name: 'شركة النور للتوزيع', phone: '0100 123 4567', type: 'ضريبية', total: 52400, date: '2026/03/01', status: 'مدفوعة' },
      { id: '2', code: 'INV-1043', name: 'مؤسسة الفجر', phone: '0111 987 6543', type: 'ضريبية', total: 12850, date: '2026/03/05', status: 'غير مدفوعة' },
      { id: '3', code: 'INV-1044', name: 'سوبرماركت الأمل', phone: '0122 555 8899', type: 'مبسطة', total: 33900, date: '2026/03/09', status: 'متأخرة' },
    ],
  },

  debts: {
    empty: 'مفيش مديونيات',
    cols: [
      { key: 'code', header: 'الكود', className: 'rm-col-code', kind: 'code', field: 'code' },
      { key: 'name', header: 'العميل', className: 'rm-col-name', kind: 'text', field: 'name', sub: 'phone' },
      { key: 'type', header: 'نوع الدين', className: 'rm-col-category', kind: 'pill', field: 'type', tone: DEMOT_COLORS.rose600 },
      { key: 'debt', header: 'المبلغ', className: 'rm-col-price', kind: 'money', field: 'debt' },
      { key: 'date', header: 'تاريخ الاستحقاق', className: 'rm-col-qty', kind: 'date', field: 'date' },
      { key: 'status', header: 'الحالة', className: 'rm-col-status', kind: 'status', field: 'status' },
      { key: 'actions', header: 'الإجراءات', className: 'rm-col-actions', kind: 'text' },
    ],
    rows: [
      { id: '1', code: 'DB-001', name: 'شركة النور للتوزيع', phone: '0100 123 4567', type: 'مبيعات', debt: 12500, date: '2026/04/01', status: 'غير مسدد' },
      { id: '2', code: 'DB-002', name: 'مؤسسة الفجر', phone: '0111 987 6543', type: 'مبيعات', debt: 3200, date: '2026/03/20', status: 'جزئي' },
      { id: '3', code: 'DB-003', name: 'سوبرماركت الأمل', phone: '0122 555 8899', type: 'سلف', debt: 0, date: '2026/03/01', status: 'مسدد' },
    ],
  },

  expenses: {
    empty: 'مفيش مصروفات',
    cols: [
      { key: 'code', header: 'رقم السند', className: 'rm-col-code', kind: 'code', field: 'code' },
      { key: 'name', header: 'البيان', className: 'rm-col-name', kind: 'text', field: 'name', sub: 'note' },
      { key: 'category', header: 'التصنيف', className: 'rm-col-category', kind: 'pill', field: 'category', tone: DEMOT_COLORS.orange600 },
      { key: 'amount', header: 'المبلغ', className: 'rm-col-price', kind: 'money', field: 'amount' },
      { key: 'date', header: 'التاريخ', className: 'rm-col-qty', kind: 'date', field: 'date' },
      { key: 'status', header: 'الحالة', className: 'rm-col-status', kind: 'status', field: 'status' },
      { key: 'actions', header: 'الإجراءات', className: 'rm-col-actions', kind: 'text' },
    ],
    rows: [
      { id: '1', code: 'EX-001', name: 'إيجار المصنع', note: 'إيجار شهر مارس', category: 'إيجارات', amount: 18000, date: '2026/03/01', status: 'مدفوع' },
      { id: '2', code: 'EX-002', name: 'كهرباء ومياه', note: 'فاتورة الشهر', category: 'مرافق', amount: 4250, date: '2026/03/05', status: 'مدفوع' },
      { id: '3', code: 'EX-003', name: 'صيانة المعدات', note: 'صيانة دورية', category: 'صيانة', amount: 7800, date: '2026/03/11', status: 'معلّق' },
    ],
  },

  reports: {
    empty: 'مفيش بيانات',
    cols: [
      { key: 'code', header: 'البيان', className: 'rm-col-code', kind: 'code', field: 'code' },
      { key: 'name', header: 'التفاصيل', className: 'rm-col-name', kind: 'text', field: 'name', sub: 'note' },
      { key: 'period', header: 'الفترة', className: 'rm-col-category', kind: 'pill', field: 'period', tone: DEMOT_COLORS.emerald600 },
      { key: 'value', header: 'القيمة', className: 'rm-col-price', kind: 'money', field: 'value' },
      { key: 'growth', header: 'النمو', className: 'rm-col-qty', kind: 'number', field: 'growth' },
      { key: 'status', header: 'الحالة', className: 'rm-col-status', kind: 'status', field: 'status' },
      { key: 'actions', header: 'الإجراءات', className: 'rm-col-actions', kind: 'text' },
    ],
    rows: [
      { id: '1', code: 'RP-001', name: 'إجمالي المبيعات', note: 'مارس 2026', period: 'شهري', value: 99150, growth: 12, status: 'معتمد' },
      { id: '2', code: 'RP-002', name: 'تكلفة المشتريات', note: 'مارس 2026', period: 'شهري', value: 52300, growth: -4, status: 'معتمد' },
      { id: '3', code: 'RP-003', name: 'صافي الربح', note: 'مارس 2026', period: 'شهري', value: 46850, growth: 18, status: 'معتمد' },
    ],
  },

  academy: {
    empty: 'مفيش كورسات',
    cols: [
      { key: 'code', header: 'الكود', className: 'rm-col-code', kind: 'code', field: 'code' },
      { key: 'name', header: 'اسم الكورس', className: 'rm-col-name', kind: 'text', field: 'name', sub: 'teacher' },
      { key: 'level', header: 'المستوى', className: 'rm-col-category', kind: 'pill', field: 'level', tone: DEMOT_COLORS.fuchsia600 },
      { key: 'price', header: 'السعر', className: 'rm-col-price', kind: 'money', field: 'price' },
      { key: 'students', header: 'عدد الطلاب', className: 'rm-col-qty', kind: 'number', field: 'students' },
      { key: 'status', header: 'الحالة', className: 'rm-col-status', kind: 'status', field: 'status' },
      { key: 'actions', header: 'الإجراءات', className: 'rm-col-actions', kind: 'text' },
    ],
    rows: [
      { id: '1', code: 'AC-001', name: 'أساسيات صناعة العطور', teacher: 'أ. محمد سامي', level: 'مبتدئ', price: 450, students: 38, status: 'مفتوح' },
      { id: '2', code: 'AC-002', name: 'تصنيع مستحضرات التجميل', teacher: 'أ. سارة علي', level: 'متوسط', price: 800, students: 21, status: 'مفتوح' },
      { id: '3', code: 'AC-003', name: 'التسويق الرقمي', teacher: 'أ. كريم حسن', level: 'متقدم', price: 650, students: 0, status: 'مغلق' },
    ],
  },

  books: {
    empty: 'مفيش كتب',
    cols: [
      { key: 'code', header: 'الكود', className: 'rm-col-code', kind: 'code', field: 'code' },
      { key: 'name', header: 'اسم الكتاب', className: 'rm-col-name', kind: 'text', field: 'name', sub: 'author' },
      { key: 'category', header: 'التصنيف', className: 'rm-col-category', kind: 'pill', field: 'category', tone: DEMOT_COLORS.violet500 },
      { key: 'price', header: 'السعر', className: 'rm-col-price', kind: 'money', field: 'price' },
      { key: 'pages', header: 'عدد الصفحات', className: 'rm-col-qty', kind: 'number', field: 'pages' },
      { key: 'status', header: 'الحالة', className: 'rm-col-status', kind: 'status', field: 'status' },
      { key: 'actions', header: 'الإجراءات', className: 'rm-col-actions', kind: 'text' },
    ],
    rows: [
      { id: '1', code: 'BK-001', name: 'دليل صناعة العطور', author: 'أحمد منصور', category: 'عطور', price: 180, pages: 320, status: 'منشور' },
      { id: '2', code: 'BK-002', name: 'أساسيات التجميل', author: 'منى فتحي', category: 'تجميل', price: 220, pages: 410, status: 'منشور' },
      { id: '3', code: 'BK-003', name: 'إدارة المصانع الصغيرة', author: 'خالد عبد الله', category: 'إدارة', price: 150, pages: 260, status: 'مسودة' },
    ],
  },
};

/** جدول موحّد للإقسام اللي مالوش بيانات خاصة */
export const DEFAULT_TABLE: DemoTable = DEMO_TABLES['raw-materials'];

/* ═══ من src/config/templates.ts (مدمج) ═══ */
/**
 * سجلّ التمبليت — المصدر الواحد لكل قالب في البرنامج.
 *
 * كل صفحة قسم بتاخد مكوّناتها من هنا، والصفحة دي (معرض القوالب) بتعرض
 * نفس المكوّنات بالحرف عشان تشوف الشكل النهائي قبل ما تتعدّل.
 *
 * لو عدّلت مكوّن في components/ui it'll ينعكس على الصفحة الحقيقية
 * وعلى العرض هنا في نفس الوقت — مفيش نسخة مكرّرة.
 */




/** المكوّنات المشتركة اللي كل الأقسام بتاخد منها */
export interface ComponentInfo {
  /** اسم المكوّن كما يظهر في الكود */
  name: string;
  /** وصف مختصر بالعربي */
  note: string;
  /** مسار الملف — عشان تفتحه وتعدّله */
  file: string;
}

/** القوالب المشتركة في كل برنامج */
export const SHARED_COMPONENTS: ComponentInfo[] = [
  { name: '<PageHeader />', note: 'ترويسة الصفحة: دائرة ملوّنة + عنوان + وصف', file: 'src/components/shell/PageHeader.tsx' },
  { name: '<SectionHeaderBar />', note: 'ترويسة القسم بأدواتها (بحث + فلترة + أزرار)', file: 'src/components/ui/SectionHeaderBar.tsx' },
  { name: '<FormCard />', note: 'كارت الفورم: هيدر + شبكة حقول + فوتر', file: 'src/components/ui/FormCard.tsx' },
  { name: '<Field />', note: 'حقل: label + تحكّم + خطأ/تلميح', file: 'src/components/ui/Field.tsx' },
  { name: '<FieldAddon />', note: 'حقل بشارة عملة/وحدة جوه', file: 'src/components/ui/FieldAddon.tsx' },
  { name: '<DataTable />', note: 'الجدول الموحّد', file: 'src/components/ui/DataTable.tsx' },
  { name: '<Select />', note: 'قائمة منسدلة', file: 'src/components/ui/Select.tsx' },
  { name: '<UnitSelect />', note: 'قائمة وحدة القياس', file: 'src/components/ui/UnitSelect.tsx' },
  { name: '<StatusBadge />', note: 'شارة الحالة', file: 'src/components/ui/StatusBadge.tsx' },
  { name: '<RMStatusPill />', note: 'الشارة الأساسية الموحّدة', file: 'src/components/ui/rm-table.tsx' },
  { name: '<CurrencyBadge />', note: 'شارة العملة', file: 'src/components/ui/CurrencyBadge.tsx' },
  { name: '<UnitBadge />', note: 'شارة الوحدة', file: 'src/design/primitives/UnitBadge.tsx' },
  { name: '<MoneyAmount />', note: 'مبلغ + عملة', file: 'src/components/ui/MoneyAmount.tsx' },
  { name: '<HeaderActionButton />', note: 'زر الهيدر الملوّن', file: 'src/components/ui/HeaderActionButton.tsx' },
  { name: '<HeaderImportExport />', note: 'زر استيراد/تصدير', file: 'src/design/primitives/HeaderImportExport.tsx' },
  { name: '<ActionButton />', note: 'زر عادي', file: 'src/components/ui/ActionButton.tsx' },
  { name: '<ActionMenu />', note: 'قائمة الصف (⋯)', file: 'src/design/primitives/overlay/ActionMenu.tsx' },
  { name: '<StatCard />', note: 'كارت إحصائية', file: 'src/components/ui/StatCard.tsx' },
  { name: '<Modal />', note: 'نافذة', file: 'src/components/ui/Modal.tsx' },
  { name: '<EmptyState />', note: 'حالة فارغة', file: 'src/components/ui/EmptyState.tsx' },
];

export type BlockKind =
  | 'header'
  | 'material-form'
  | 'formula-form'
  | 'supplier-cards'
  | 'form-parts'
  /** كارت الفورم الموحّد — الشكل الوحيد لأي مجموعة حقول في البرنامج */
  | 'form-card'
  /** كارت طريقة العمل — وحده لوحده */
  | 'method-card'
  /** نافذة اختيار خامة */
  | 'material-picker'
  /** نافذة إضافة خامة جديدة */
  | 'material-creator'
  /** كارت التحذيرات — وحده لوحده */
  | 'warning-card'
  /** كارت النصائح — وحده لوحده */
  | 'tip-card'
  /** هيكل الجدول — RMTableCard/RMCode/RMMoney/MoneyAmount/DataTable */
  | 'table-kit'
  /** هيكل القوائم — Select/UnitSelect */
  | 'select-kit'
  /** هيكل الحقول — Field/FormCard/FormFooter/FormTabs/AutoGrowTextarea */
  | 'form-kit'
  /** سجل مكونات القسم — متولّد من الكود نفسه */
  | 'inventory'
  | 'badges'
  | 'modal'
  | 'stats'
  /** شبكة كروت الموردين — نفس كارت صفحة الموردين بالظبط */
  | 'supplier-cards';

/** بلوك قالب واحد */
export interface TemplateBlock {
  id: string;
  kind: BlockKind;
  title: string;
  /** المكوّنات المستخدمة في البلوك */
  uses: string[];
}

export interface SectionTemplate {
  key: string;
  label: string;
  /** وصف قصير — زي اللي تحت العنوان في الصفحة */
  sub: string;
  /** نص البحث في الصفحة */
  search: string;
  /** الزر الأساسي في الهيدر */
  primary: string;
  icon: LucideIcon;
  /** بلوكات التمبليت الخاصة بالقسم ده */
  blocks: TemplateBlock[];
  /** بلوكات إضافية خاصة بالقسم ده بتُعرض بعد الـFULL */
  extra?: TemplateBlock[];
}

/** القائمة الكاملة — بتطبق لكل أقسام في التمبلت */
/** بلوكات كل قسم — مبنية على المكوّنات التي استخدماها فعلاً في القسم الحقيقي */
export const SECTION_TEMPLATES: SectionTemplate[] = [
  {
    key: 'raw-materials', label: 'المواد الخام', sub: 'إدارة المواد الخام والمكونات',
    search: 'بحث: اسم، كود، علمي...', primary: 'إضافة مادة خام', icon: FlaskConical,
    blocks: [
    {
      id: 'table-kit', kind: 'table-kit', title: 'هيكل جدول القسم', uses: ['<RMTableCard />', '<RMCode />', '<RMMoney />', '<MoneyAmount />', '<DataTable />'],
    },
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'stats', kind: 'stats', title: 'كروت الإحصائيات', uses: ['<StatCard />'],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: ['<StatusBadge />', '<CurrencyBadge />', '<UnitBadge />', '<RMStatusPill />'],
    },
    {
      id: 'form-parts', kind: 'form-parts', title: 'تبويبات الفورم', uses: ['<FormTabs />'],
    },
    {
      id: 'form-card', kind: 'form-card', title: 'كارت الفورم الموحّد', uses: ['<FormCard />', '<FormFooter />'],
    },
    {
      id: 'modal', kind: 'modal', title: 'نوافذ الحذف', uses: ['<Modal />', '<DeleteConfirm />'],
    },
    {
      id: 'material-form', kind: 'material-form', title: 'فورم إضافة مادة خام',
      uses: ['<RawMaterialForm />', '<MeasureField />', '<Select />', '<UnitSelect />'],
    },
    ],
  },
  {
    key: 'customers', label: 'العملاء', sub: 'إدارة بيانات العملاء والمديونيات',
    search: 'البحث بالاسم، الكود، رقم الهاتف...', primary: 'إضافة عميل', icon: Users,
    blocks: [
    {
      id: 'select-kit', kind: 'select-kit', title: 'هيكل القوائم المنسدلة', uses: ['<Select />'],
    },
    {
      id: 'table-kit', kind: 'table-kit', title: 'هيكل جدول القسم', uses: ['<RMTableCard />', '<RMCode />', '<RMMoney />', '<MoneyAmount />', '<DataTable />'],
    },
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'stats', kind: 'stats', title: 'كروت الإحصائيات', uses: ['<StatCard />'],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: ['<StatusBadge />', '<CurrencyBadge />', '<RMStatusPill />'],
    },
    {
      id: 'modal', kind: 'modal', title: 'نوافذ الحذف', uses: ['<Modal />', '<DeleteConfirm />'],
    },
    ],
  },
  {
    key: 'suppliers', label: 'الموردون', sub: 'إدارة بيانات الموردين والمشتريات',
    search: 'ابحث عن مورد بالاسم أو الكود أو جهة الاتصال...', primary: 'إضافة مورد', icon: Truck,
    blocks: [
    {
      id: 'form-kit', kind: 'form-kit', title: 'هيكل الحقول وكارت الفورم', uses: ['<Field />', '<FormCard />', '<FormTabs />'],
    },
    {
      id: 'select-kit', kind: 'select-kit', title: 'هيكل القوائم المنسدلة', uses: ['<Select />'],
    },
    {
      id: 'table-kit', kind: 'table-kit', title: 'هيكل جدول القسم', uses: ['<RMTableCard />', '<RMCode />', '<RMMoney />', '<MoneyAmount />'],
    },
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'stats', kind: 'stats', title: 'كروت الإحصائيات', uses: ['<StatCard />'],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: ['<StatusBadge />', '<CurrencyBadge />', '<RMStatusPill />'],
    },
    {
      id: 'modal', kind: 'modal', title: 'نوافذ الحذف', uses: ['<Modal />', '<DeleteConfirm />'],
    },
    {
      id: 'supplier-cards', kind: 'supplier-cards', title: 'كروت الموردين', uses: ['<SupplierCard />'],
    },
    {
      id: 'form-parts', kind: 'form-parts', title: 'تبويبات الفورم', uses: ['<FormTabs />'],
    },
    {
      id: 'form-card', kind: 'form-card', title: 'كارت الفورم الموحّد', uses: ['<FormCard />', '<FormFooter />'],
    },
    ],
  },
  {
    key: 'formulas', label: 'التركيبات', sub: 'إدارة تركيبات ووصفات المنتجات',
    search: 'بحث: اسم، كود، وصف...', primary: 'إضافة تركيبة', icon: Beaker,
    blocks: [
    {
      id: 'form-kit', kind: 'form-kit', title: 'هيكل الحقول وكارت الفورم', uses: ['<FormCard />', '<AutoGrowTextarea />'],
    },
    {
      id: 'table-kit', kind: 'table-kit', title: 'هيكل جدول القسم', uses: ['<RMTableCard />', '<RMCode />', '<RMMoney />', '<MoneyAmount />'],
    },
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'stats', kind: 'stats', title: 'كروت الإحصائيات', uses: ['<StatCard />'],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: ['<StatusBadge />', '<CurrencyBadge />', '<RMStatusPill />'],
    },
    {
      id: 'modal', kind: 'modal', title: 'نوافذ الحذف', uses: ['<Modal />', '<DeleteConfirm />'],
    },
    {
      id: 'material-picker', kind: 'material-picker', title: 'نافذة اختيار خامة', uses: ['<MaterialPickerModal />'],
    },
    {
      id: 'material-creator', kind: 'material-creator', title: 'نافذة خامة جديدة', uses: ['<MaterialCreatorModal />'],
    },
    {
      id: 'method-card', kind: 'method-card', title: 'كارت طريقة العمل', uses: ['<MethodStepsCard />'],
    },
    {
      id: 'warning-card', kind: 'warning-card', title: 'كارت التحذيرات', uses: ['<LinesNoteCard />'],
    },
    {
      id: 'tip-card', kind: 'tip-card', title: 'كارت النصائح', uses: ['<LinesNoteCard />'],
    },
    {
      id: 'formula-form', kind: 'formula-form', title: 'فورم إضافة تركيبة',
      uses: ['<FormulaFormView />', '<Select />', '<StatusBadge />'],
    },
    ],
  },
  {
    key: 'formula-lab', label: 'تكلفة وتسعير الطلبية', sub: 'إنشاء وحساب تكلفة وتسعير الطليبات',
    search: 'ابحث عن تركيبة جاهزة بالاسم أو التصنيف...', primary: 'حفظ التركيبة', icon: FlaskConical,
    blocks: [
    {
      id: 'table-kit', kind: 'table-kit', title: 'هيكل جدول القسم', uses: ['<MoneyAmount />'],
    },
    {
      id: 'select-kit', kind: 'select-kit', title: 'هيكل القوائم المنسدلة', uses: ['<Select />', '<UnitSelect />'],
    },
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: ['<CurrencyBadge />'],
    },
    {
      id: 'modal', kind: 'modal', title: 'نوافذ الحذف', uses: ['<Modal />'],
    },
    ],
  },
  {
    key: 'products', label: 'المنتجات', sub: 'إدارة المنتجات النهائية',
    search: 'ابحث عن منتج بالاسم أو الكود أو SKU...', primary: 'إضافة منتج جديد', icon: Package,
    blocks: [
    {
      id: 'select-kit', kind: 'select-kit', title: 'هيكل القوائم المنسدلة', uses: ['<Select />'],
    },
    {
      id: 'table-kit', kind: 'table-kit', title: 'هيكل جدول القسم', uses: ['<RMTableCard />', '<RMCode />', '<RMMoney />', '<MoneyAmount />'],
    },
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'stats', kind: 'stats', title: 'كروت الإحصائيات', uses: ['<StatCard />'],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: ['<StatusBadge />', '<CurrencyBadge />', '<RMStatusPill />'],
    },
    {
      id: 'modal', kind: 'modal', title: 'نوافذ الحذف', uses: ['<Modal />', '<DeleteConfirm />'],
    },
    ],
  },
  {
    key: 'production', label: 'التصنيع', sub: 'إدارة دفعات التصنيع والإنتاج',
    search: 'البحث برقم الطلبية أو اسم المنتج...', primary: 'إضافة طلبية تصنيع', icon: Factory,
    blocks: [
    {
      id: 'select-kit', kind: 'select-kit', title: 'هيكل القوائم المنسدلة', uses: ['<Select />'],
    },
    {
      id: 'table-kit', kind: 'table-kit', title: 'هيكل جدول القسم', uses: ['<RMTableCard />', '<RMCode />', '<RMMoney />', '<MoneyAmount />', '<DataTable />'],
    },
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'stats', kind: 'stats', title: 'كروت الإحصائيات', uses: ['<StatCard />'],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: ['<StatusBadge />', '<CurrencyBadge />', '<UnitBadge />', '<RMStatusPill />'],
    },
    {
      id: 'modal', kind: 'modal', title: 'نوافذ الحذف', uses: ['<Modal />', '<DeleteConfirm />'],
    },
    ],
  },
  {
    key: 'inventory', label: 'المخزون', sub: 'إدارة المخزون وحركات المستودع',
    search: 'البحث بالاسم أو الكود...', primary: 'إضافة حركة', icon: Warehouse,
    blocks: [
    {
      id: 'select-kit', kind: 'select-kit', title: 'هيكل القوائم المنسدلة', uses: ['<Select />'],
    },
    {
      id: 'table-kit', kind: 'table-kit', title: 'هيكل جدول القسم', uses: ['<RMTableCard />', '<RMCode />', '<RMMoney />', '<MoneyAmount />', '<DataTable />'],
    },
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'stats', kind: 'stats', title: 'كروت الإحصائيات', uses: ['<StatCard />'],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: ['<StatusBadge />', '<CurrencyBadge />', '<UnitBadge />', '<RMStatusPill />'],
    },
    {
      id: 'modal', kind: 'modal', title: 'نوافذ الحذف', uses: ['<Modal />', '<DeleteConfirm />'],
    },
    ],
  },
  {
    key: 'sales', label: 'المبيعات', sub: 'إدارة عمليات البيع والفواتير',
    search: 'ابحث برقم الفاتورة أو اسم العميل...', primary: 'عملية بيع جديدة', icon: ShoppingCart,
    blocks: [
    {
      id: 'select-kit', kind: 'select-kit', title: 'هيكل القوائم المنسدلة', uses: ['<Select />'],
    },
    {
      id: 'table-kit', kind: 'table-kit', title: 'هيكل جدول القسم', uses: ['<RMTableCard />', '<RMCode />', '<RMMoney />', '<MoneyAmount />', '<DataTable />'],
    },
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'stats', kind: 'stats', title: 'كروت الإحصائيات', uses: ['<StatCard />'],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: ['<StatusBadge />', '<CurrencyBadge />', '<UnitBadge />', '<RMStatusPill />'],
    },
    {
      id: 'modal', kind: 'modal', title: 'نوافذ الحذف', uses: ['<Modal />', '<DeleteConfirm />'],
    },
    ],
  },
  {
    key: 'invoices', label: 'الفواتير', sub: 'إدارة الفواتير والمبيعات',
    search: 'البحث برقم الفاتورة أو اسم العميل...', primary: 'إنشاء فاتورة', icon: FileText,
    blocks: [
    {
      id: 'select-kit', kind: 'select-kit', title: 'هيكل القوائم المنسدلة', uses: ['<Select />'],
    },
    {
      id: 'table-kit', kind: 'table-kit', title: 'هيكل جدول القسم', uses: ['<RMTableCard />', '<RMCode />', '<RMMoney />', '<MoneyAmount />', '<DataTable />'],
    },
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'stats', kind: 'stats', title: 'كروت الإحصائيات', uses: ['<StatCard />'],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: ['<StatusBadge />', '<CurrencyBadge />', '<RMStatusPill />'],
    },
    {
      id: 'modal', kind: 'modal', title: 'نوافذ الحذف', uses: ['<Modal />', '<DeleteConfirm />'],
    },
    ],
  },
  {
    key: 'debts', label: 'الديون', sub: 'متابعة مديونيات العملاء',
    search: 'ابحث عن عميل...', primary: 'تسجيل دفعة', icon: CreditCard,
    blocks: [
    {
      id: 'select-kit', kind: 'select-kit', title: 'هيكل القوائم المنسدلة', uses: ['<Select />'],
    },
    {
      id: 'table-kit', kind: 'table-kit', title: 'هيكل جدول القسم', uses: ['<RMTableCard />', '<RMCode />', '<RMMoney />', '<MoneyAmount />', '<DataTable />'],
    },
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'stats', kind: 'stats', title: 'كروت الإحصائيات', uses: ['<StatCard />'],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: ['<CurrencyBadge />', '<RMStatusPill />'],
    },
    {
      id: 'modal', kind: 'modal', title: 'نوافذ الحذف', uses: ['<Modal />', '<DeleteConfirm />'],
    },
    ],
  },
  {
    key: 'expenses', label: 'المصروفات', sub: 'تسجيل ومتابعة المصروفات',
    search: 'ابحث في المصروفات...', primary: 'إضافة مصروف', icon: Receipt,
    blocks: [
    {
      id: 'form-kit', kind: 'form-kit', title: 'هيكل الحقول وكارت الفورم', uses: ['<Field />', '<FormCard />', '<FormTabs />'],
    },
    {
      id: 'select-kit', kind: 'select-kit', title: 'هيكل القوائم المنسدلة', uses: ['<Select />'],
    },
    {
      id: 'table-kit', kind: 'table-kit', title: 'هيكل جدول القسم', uses: ['<RMTableCard />', '<RMCode />', '<RMMoney />', '<MoneyAmount />', '<DataTable />'],
    },
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'stats', kind: 'stats', title: 'كروت الإحصائيات', uses: ['<StatCard />'],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: ['<StatusBadge />', '<CurrencyBadge />', '<RMStatusPill />'],
    },
    {
      id: 'modal', kind: 'modal', title: 'نوافذ الحذف', uses: ['<Modal />', '<DeleteConfirm />'],
    },
    ],
  },
  {
    key: 'reports', label: 'التقارير', sub: 'تقارير وتحليلات شاملة للنظام',
    search: 'بحث...', primary: 'تصدير التقارير', icon: BarChart3,
    blocks: [
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'stats', kind: 'stats', title: 'كروت الإحصائيات', uses: ['<StatCard />'],
    },
    {
      id: 'table-kit', kind: 'table-kit', title: 'هيكل جدول القسم', uses: ['<MoneyAmount />'],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: ['<CurrencyBadge />'],
    },
    ],
  },
  {
    key: 'academy', label: 'الأكاديمية', sub: 'إدارة كورسات الأكاديمية',
    search: 'بحث...', primary: 'إضافة', icon: GraduationCap,
    blocks: [
    {
      id: 'table-kit', kind: 'table-kit', title: 'هيكل جدول القسم', uses: ['<RMTableCard />', '<RMCode />', '<RMMoney />'],
    },
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: ['<StatusBadge />', '<CurrencyBadge />', '<RMStatusPill />'],
    },
    ],
  },
  {
    key: 'books', label: 'الكتب', sub: 'إدارة الكتب الرقمية',
    search: 'بحث...', primary: 'إضافة', icon: BookOpen,
    blocks: [
    {
      id: 'table-kit', kind: 'table-kit', title: 'هيكل جدول القسم', uses: ['<RMTableCard />', '<RMCode />', '<RMMoney />'],
    },
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'stats', kind: 'stats', title: 'كروت الإحصائيات', uses: ['<StatCard />'],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: ['<StatusBadge />', '<CurrencyBadge />', '<RMStatusPill />'],
    },
    ],
  },
  {
    key: 'settings', label: 'الإعدادات', sub: 'إعدادات البرنامج',
    search: 'بحث...', primary: 'إضافة', icon: Settings,
    blocks: [
    {
      id: 'select-kit', kind: 'select-kit', title: 'هيكل القوائم المنسدلة', uses: ['<Select />'],
    },
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'stats', kind: 'stats', title: 'كروت الإحصائيات', uses: ['<StatCard />'],
    },
    {
      id: 'modal', kind: 'modal', title: 'نوافذ الحذف', uses: ['<Modal />', '<DeleteConfirm />'],
    },
    ],
  },
  {
    key: 'dashboard', label: 'لوحة التحكم', sub: 'نظرة عامة على مؤشرات النظام',
    search: 'بحث...', primary: '', icon: LayoutGrid,
    blocks: [
    {
      id: 'inventory', kind: 'inventory', title: 'سجل مكونات القسم', uses: ['<ComponentRegistry />'],
    },
    {
      id: 'header', kind: 'header', title: 'ترويسة القسم', uses: ['<SectionHeaderBar />', '<HeaderActionButton />', '<HeaderImportExport />'],
    },
    {
      id: 'stats', kind: 'stats', title: 'كروت الإحصائيات', uses: [],
    },
    {
      id: 'badges', kind: 'badges', title: 'الشارات', uses: [],
    },
    ],
  },
];

export const SECTION_TEMPLATE_BY_KEY: Record<string, SectionTemplate> =
  Object.fromEntries(SECTION_TEMPLATES.map((s) => [s.key, s]));

/* ═══ وصفات الصفحات — مدمجة هنا (سجل قوالب واحد) ═══ */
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
  | 'dashboard'
  | 'pos'
  | 'report'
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
  dashboard: {
    kind: 'dashboard',
    template: 'DashboardTemplate',
    file: 'src/components/templates/DashboardTemplate.tsx',
  },
  pos: {
    kind: 'pos',
    template: 'PosPage',
    file: 'src/sections/pos/pages/pos-page.tsx',
  },
  report: {
    kind: 'report',
    template: 'ReportsListPage',
    file: 'src/sections/reports/pages/reports-list-page.tsx',
  },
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

/* ═══ من src/config/sections.ts (مدمج) ═══ */
/**
 * المصدر الموحّد الوحيد لتعريف قسم النظام الوحيد (المنظفات)
 * أي مكوّن يحتاج بيانات قسم يجب أن يقرأها من هنا فقط
 *
 * ── قاعدة إلزامية: لا تعرّف لون قسم في أي مكان آخر ──
 *   · globals.css          → لا متغيرات لون خاصة بقسم بعينه
 *   · globals.css          → بل يستعمل var(--section-color*) عبر AppShell
 *   · ملفات Views          → تقرأ SECTIONS[id].color أو var(--sc)
 *   · ملفات التوثيق (docs) → تشير إلى هذا الملف ولا تكرّر القيم
 *
 *   إن احتجت تغيير لون قسم أو وحدة: عدّله في المصدر المركزي
 *   src/design/palette/shared.ts فقط، فيسري على كل شيء.
 */

export type SectionId = 'detergents';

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

export const SECTION_IDS: SectionId[] = ['detergents'];

export const SECTIONS: Record<SectionId, SectionDef> = {
  detergents: {
    id: 'detergents',
    name: 'المنظفات',
    description: 'منظفات فعالة بتركيبات آمنة ومبتكرة',
    basePath: '/detergents',
    image: '/icons/real-detergents-wide.jpg',
    color: SECTION_PALETTE.sections.detergents.color,
    colorLight: SECTION_PALETTE.sections.detergents.colorLight,
    icon: Droplets,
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
   التعريف الوحيد في src/design/palette/shared.ts
   (MODULE_PALETTE)، وMODULE_COLORS هنا مرجع مباشر إليه.

   القاعدة: لون صفحة الوحدة = لون أيقونتها في القائمة الجانبية،
   وكلاهما يقرأ من هنا فلا يمكن أن يختلفا.

   لإضافة أو تعديل لون: عدّل MODULE_PALETTE في shared.ts فقط، ولا تكتب في
   globals.css ولا في navigation.ts.

   ملاحظة: NAV_COLOR_CLASSES أسفل هذا الملف أصناف Tailwind لأيقونات
   التنقل فقط، وقيمها مختلفة عمدًا عن ألوان الوحدات في بعض الوحدات
   (المخزون أحمر هنا وبرتقالي هناك) — محفوظة كما كانت حتى لا يتغير
   مظهر القائمة، ولا تُستخدم لونًا لصفحة أي وحدة.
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
export const MODULE_COLORS: Record<string, ModuleColor> = SECTION_PALETTE.modules;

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
    /* لون القسم الفرعي هو لون الصفحة كلها: الهيدر والإحصاء والتبويبات
       والأزرار والجداول والنوافذ تقرأ --sc* من هنا مركزيًا، بنفس الشكل
       والألوان الأصلية لكل قسم فرعي (التركيبات موف، الخامات أزرق...). */
    ...(c ? {
      '--module-color': c.main,
      '--module-color-light': c.light,
      '--module-color-soft': c.soft,
      '--sc': c.main,
      '--sc-light': c.light,
      '--sc-soft': c.soft,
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

/* ═══ من src/config/navigation.ts (مدمج) ═══ */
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

/* ═══ من src/config/category-filter.ts (مدمج) ═══ */
/**
 * بيانات فلتر «تصفية حسب القسم» داخل قسم العطور.
 * كل قسم له صورة واضحة مستقلة (SVG متجهي يبقى حاداً بأي حجم) + اسم + عدّاد.
 * الألوان ليست هنا — معرّفة كتوكنز في src/design/screens/category-filter-gallery.css
 * ويُشار إليها باسم `tone`، التزاماً بوحدة الألوان في المشروع.
 */

export interface FilterCategory {
  id: string;
  label: string;
  /** عدد التركيبات داخل هذا القسم */
  count: number;
  /** مسار الصورة الواضحة داخل public */
  image: string;
  /** اسم التوكن اللوني للقسم (يُستخدم كـ class: sfg-cat-<tone>) */
  tone: string;
}

export const FILTER_CATEGORIES: FilterCategory[] = [
  { id: 'all', label: 'الكل', count: 6, image: '/images/category-filters/all.svg', tone: 'all' },
];

export interface FilterDesignDef {
  id: number;
  title: string;
  desc: string;
}

/** تعريفات التصاميم — التصميم المختار */
export const FILTER_DESIGNS: FilterDesignDef[] = [
  { id: 9, title: 'أشرطة ملوّنة', desc: 'أشرطة ملوّنة بالأقسام مع صورة واسم وعدّاد لكل قسم' },
];

/** مفتاح حفظ التصميم المختار */
export const FILTER_DESIGN_STORAGE_KEY = 'bravo_section_filter_design_v1';

/** حدّ التصاميم — يُستخدم للتحقق من القيمة المحفوظة */
export const FILTER_DESIGN_COUNT = FILTER_DESIGNS.length;
