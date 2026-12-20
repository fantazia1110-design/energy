/**
 * سجلّ التمبليت — المصدر الواحد لكل قالب في البرنامج.
 *
 * كل صفحة قسم بتاخد مكوّناتها من هنا، والصفحة دي (معرض القوالب) بتعرض
 * نفس المكوّنات بالحرف عشان تشوف الشكل النهائي قبل ما تتعدّل.
 *
 * لو عدّلت مكوّن في components/ui it'll ينعكس على الصفحة الحقيقية
 * وعلى العرض هنا في نفس الوقت — مفيش نسخة مكرّرة.
 */

import type { LucideIcon } from 'lucide-react';
import {
  Archive,
  BarChart3,
  Beaker,
  BookOpen,
  Building2,
  CreditCard,
  Factory,
  FileText,
  FlaskConical,
  GraduationCap,
  LayoutGrid,
  Package,
  Receipt,
  Settings,
  ShoppingCart,
  Truck,
  Users,
  Wallet,
  Warehouse,
} from 'lucide-react';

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
