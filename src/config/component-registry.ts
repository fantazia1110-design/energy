/* AUTO-GENERATED — متولّد من الكود نفسه.
 * المصدر: scripts/gen_registry.py
 * بيشمول الاستيرادات غير المباشرة (view → sub-components → ui).
 * عدّله من هناك مش من هنا.
 */

export interface RegistryComponent {
  name: string;
  file: string;
  shared: boolean;
}

export interface SectionInventory {
  key: string;
  label: string;
  views: string[];
  components: RegistryComponent[];
  /** مستخدم في القسم ومعمول له قالب */
  noTemplate: string[];
  /** مكتوب في التمبليت بس مش مستخدم فعليًا في القسم */
  orphanTemplate: string[];
}

export const COMPONENT_REGISTRY: Record<string, SectionInventory> = {
  'academy': {
    key: 'academy',
    label: 'الأكاديمية',
    views: [
      'AcademyView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'HeaderActionButton',
      'HeaderImportExport',
      'SectionHeaderBar',
    ],
  },
  'books': {
    key: 'books',
    label: 'الكتب',
    views: [
      'BooksView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'HeaderActionButton',
      'HeaderImportExport',
      'SectionHeaderBar',
    ],
  },
  'category-manager': {
    key: 'category-manager',
    label: 'category-manager',
    views: [
      'CategoryManagerView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [
      'CurrencyBadge',
      'DeleteConfirm',
      'HeaderActionButton',
      'Modal',
      'StatusBadge',
      'RMCode',
      'RMMoney',
      'RMStatusPill',
      'RMTableCard',
    ],
    orphanTemplate: [

    ],
  },
  'currencies-manager': {
    key: 'currencies-manager',
    label: 'currencies-manager',
    views: [
      'CurrenciesManagerView.tsx',
    ],
    components: [
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
    ],
    noTemplate: [
      'DeleteConfirm',
      'Modal',
      'Select',
      'StatCard',
    ],
    orphanTemplate: [

    ],
  },
  'customers': {
    key: 'customers',
    label: 'العملاء',
    views: [
      'CustomersView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/components/ui/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'dashboard': {
    key: 'dashboard',
    label: 'لوحة التحكم',
    views: [

    ],
    components: [
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'HeaderActionButton',
      'HeaderImportExport',
      'SectionHeaderBar',
    ],
  },
  'debts': {
    key: 'debts',
    label: 'الديون',
    views: [
      'DebtsCollectDetailView.tsx',
      'DebtsCollectView.tsx',
      'DebtsView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/components/ui/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'expenses': {
    key: 'expenses',
    label: 'المصروفات',
    views: [
      'ExpenseForm.tsx',
      'ExpensesView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/components/ui/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'Field', file: 'src/components/ui/Field.tsx', shared: true },
      { name: 'FormCard', file: 'src/components/ui/FormCard.tsx', shared: true },
      { name: 'FormTabs', file: 'src/design/primitives/FormTabs.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'formula-calculator': {
    key: 'formula-calculator',
    label: 'formula-calculator',
    views: [
      'FormulaCalculatorView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
    ],
    noTemplate: [
      'CurrencyBadge',
      'MoneyAmount',
      'Select',
    ],
    orphanTemplate: [

    ],
  },
  'formula-lab': {
    key: 'formula-lab',
    label: 'تكلفة وتسعير الطلبية',
    views: [
      'FormulaLabView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'UnitSelect', file: 'src/components/ui/UnitSelect.tsx', shared: true },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'HeaderImportExport',
      'SectionHeaderBar',
    ],
  },
  'formulas': {
    key: 'formulas',
    label: 'التركيبات',
    views: [
      'FormulaDetailView.tsx',
      'FormulaFormView/view.tsx',
      'FormulasView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'FormCard', file: 'src/components/ui/FormCard.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'AutoGrowTextarea', file: 'src/components/ui/AutoGrowTextarea.tsx', shared: false },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'LinesNoteCard',
      'MaterialCreatorModal',
      'MaterialPickerModal',
      'MethodStepsCard',
      'SectionHeaderBar',
    ],
  },
  'inventory': {
    key: 'inventory',
    label: 'المخزون',
    views: [
      'InventoryView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/components/ui/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'UnitBadge', file: 'src/design/primitives/UnitBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'invoices': {
    key: 'invoices',
    label: 'الفواتير',
    views: [
      'InvoicesView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/components/ui/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'pricing-drafts': {
    key: 'pricing-drafts',
    label: 'pricing-drafts',
    views: [
      'PricingDraftsView.tsx',
    ],
    components: [
    ],
    noTemplate: [

    ],
    orphanTemplate: [

    ],
  },
  'production': {
    key: 'production',
    label: 'التصنيع',
    views: [
      'ProductionView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/components/ui/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'UnitBadge', file: 'src/design/primitives/UnitBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'products': {
    key: 'products',
    label: 'المنتجات',
    views: [
      'ProductDetailView.tsx',
      'ProductsView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'raw-materials': {
    key: 'raw-materials',
    label: 'المواد الخام',
    views: [
      'RawMaterialDetailsView.tsx',
      'RawMaterialForm/view.tsx',
      'RawMaterialPricesView.tsx',
      'RawMaterialsView/view.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/components/ui/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'FormCard', file: 'src/components/ui/FormCard.tsx', shared: true },
      { name: 'FormTabs', file: 'src/design/primitives/FormTabs.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'MeasureField', file: 'src/components/ui/MeasureField.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'SectionHeaderBar', file: 'src/components/shell/SectionHeaderBar.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'UnitBadge', file: 'src/design/primitives/UnitBadge.tsx', shared: true },
      { name: 'UnitSelect', file: 'src/components/ui/UnitSelect.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'FormFooter',
    ],
  },
  'reports': {
    key: 'reports',
    label: 'التقارير',
    views: [
      'ReportsView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'HeaderImportExport',
      'SectionHeaderBar',
    ],
  },
  'sales': {
    key: 'sales',
    label: 'المبيعات',
    views: [
      'SalesView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/components/ui/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'UnitBadge', file: 'src/design/primitives/UnitBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'settings': {
    key: 'settings',
    label: 'الإعدادات',
    views: [
      'SettingsView.tsx',
    ],
    components: [
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'HeaderActionButton',
      'HeaderImportExport',
      'SectionHeaderBar',
    ],
  },
  'suppliers': {
    key: 'suppliers',
    label: 'الموردون',
    views: [
      'SupplierDetailsView.tsx',
      'SuppliersForm.tsx',
      'SuppliersView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'Field', file: 'src/components/ui/Field.tsx', shared: true },
      { name: 'FormCard', file: 'src/components/ui/FormCard.tsx', shared: true },
      { name: 'FormTabs', file: 'src/design/primitives/FormTabs.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'SupplierCard', file: 'src/design/primitives/card/SupplierCard.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'FormFooter',
      'SectionHeaderBar',
    ],
  },
  'units-manager': {
    key: 'units-manager',
    label: 'units-manager',
    views: [
      'UnitsManagerView.tsx',
    ],
    components: [
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
    ],
    noTemplate: [
      'DeleteConfirm',
      'Modal',
      'Select',
      'StatCard',
    ],
    orphanTemplate: [

    ],
  },
};

export const REGISTRY_SECTIONS = Object.keys(COMPONENT_REGISTRY);

export interface RegistryTotals {
  sections: number; components: number; shared: number;
  bespoke: number; missingTemplate: number; orphanTemplate: number;
}

export const REGISTRY_TOTALS: RegistryTotals = (() => {
  let components = 0, shared = 0, missingTemplate = 0, orphanTemplate = 0;
  for (const inv of Object.values(COMPONENT_REGISTRY)) {
    components += inv.components.length;
    shared += inv.components.filter((c) => c.shared).length;
    missingTemplate += inv.noTemplate.length;
    orphanTemplate += inv.orphanTemplate.length;
  }
  return {
    sections: Object.keys(COMPONENT_REGISTRY).length,
    components, shared, bespoke: components - shared,
    missingTemplate, orphanTemplate,
  };
})();
