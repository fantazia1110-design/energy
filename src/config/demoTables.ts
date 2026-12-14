import { DEMOT_COLORS } from '@/design/palette/screens/core';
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