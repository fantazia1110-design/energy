/** Stable IDs for the canonical BRAVO design-system surface. */
export const DESIGN_COMPONENT_IDS = [
  'button',
  'action-button',
  'header-action-button',
  'card',
  'form-card',
  'stat-card',
  'table-card',
  'badge',
  'status-badge',
  'currency-badge',
  'unit-badge',
  'text',
  'field',
  'text-input',
  'number-input',
  'money-input',
  'measure-input',
  'select',
  'unit-select',
  'date-input',
  'datetime-input',
  'toggle',
  'checkbox',
  'textarea',
  'color-input',
  'color-swatches',
  'color-families',
  'search-field',
  'chips',
  'chip',
  'skeleton',
  'progress',
  'alert',
  'filter-bar',
  'filter-chips',
  'toast',
  'data-table',
  'text-cell',
  'code-cell',
  'money-cell',
  'measure-cell',
  'status-cell',
  'actions-cell',
  'modal',
  'confirm-dialog',
  'delete-confirm',
  'feedback',
  'empty-state',
] as const;

export type ComponentId = (typeof DESIGN_COMPONENT_IDS)[number];
export type DesignComponentId = ComponentId;

/**
 * Component IDs used by a section, grouped by their UI responsibility.
 * This contract intentionally contains IDs only; implementations stay in the
 * central registry and are never imported from section metadata.
 */
export interface SectionComponentUsage {
  readonly boxes: readonly ComponentId[];
  readonly buttons: readonly ComponentId[];
  readonly tables: readonly ComponentId[];
  readonly badges: readonly ComponentId[];
  readonly forms: readonly ComponentId[];
}

export interface ComponentRegistryEntry {
  readonly implementationPath: `src/${string}`;
  readonly variants: readonly string[];
  readonly states: readonly string[];
}

type ComponentRegistry = { readonly [K in ComponentId]: ComponentRegistryEntry };

/** Metadata only: unified primitives live in src/design/primitives; legacy
 *  src/components/ui paths remain as compatibility facades. */
export const COMPONENT_REGISTRY = {
  button: {
    implementationPath: 'src/design/primitives/Button.tsx',
    variants: ['primary', 'secondary', 'tertiary', 'outline', 'ghost', 'danger', 'success'],
    states: ['default', 'hover', 'focus', 'active', 'disabled', 'loading'],
  },
  'action-button': {
    implementationPath: 'src/design/primitives/Button.tsx',
    variants: ['primary', 'save', 'success', 'warning', 'danger', 'info', 'neutral'],
    states: ['default', 'hover', 'focus', 'disabled'],
  },
  'header-action-button': {
    implementationPath: 'src/design/primitives/Button.tsx',
    variants: ['solid', 'ghost', 'danger'],
    states: ['default', 'hover', 'active', 'disabled', 'icon-only', 'gradient'],
  },
  card: {
    implementationPath: 'src/design/primitives/Card.tsx',
    variants: ['default', 'accented'],
    states: ['default', 'header', 'footer'],
  },
  'form-card': {
    implementationPath: 'src/design/primitives/Card.tsx',
    variants: ['default', 'accented'],
    states: ['default', 'header', 'footer'],
  },
  'stat-card': {
    implementationPath: 'src/design/primitives/Card.tsx',
    variants: ['default', 'gradient-icon'],
    states: ['default', 'hover', 'trend', 'subtitle'],
  },
  'table-card': {
    implementationPath: 'src/design/primitives/Card.tsx',
    variants: ['default'],
    states: ['default', 'loading', 'empty'],
  },
  badge: {
    implementationPath: 'src/design/primitives/Badge.tsx',
    variants: ['neutral', 'blue', 'indigo', 'green', 'amber', 'orange', 'red'],
    states: ['default', 'hover'],
  },
  'status-badge': {
    implementationPath: 'src/design/primitives/Badge.tsx',
    variants: ['neutral', 'blue', 'indigo', 'green', 'test-amber', 'amber', 'orange', 'red', 'custom'],
    states: ['default', 'known', 'unknown'],
  },
  'currency-badge': {
    implementationPath: 'src/design/primitives/Badge.tsx',
    variants: ['xs', 'sm', 'md'],
    states: ['default', 'hover', 'accented'],
  },
  'unit-badge': {
    implementationPath: 'src/design/primitives/Badge.tsx',
    variants: ['xs', 'sm', 'md'],
    states: ['default', 'hover', 'accented'],
  },
  text: {
    implementationPath: 'src/design/primitives/field/TextField.tsx',
    variants: ['text'],
    states: ['default', 'focus', 'error', 'disabled', 'read-only'],
  },
  field: {
    implementationPath: 'src/design/primitives/field/Field.tsx',
    variants: ['default'],
    states: ['default', 'required', 'hint', 'error'],
  },
  'text-input': {
    implementationPath: 'src/design/primitives/field/TextField.tsx',
    variants: ['text', 'email', 'password', 'tel', 'url'],
    states: ['default', 'focus', 'error', 'disabled', 'read-only'],
  },
  'number-input': {
    implementationPath: 'src/design/primitives/field/NumberField.tsx',
    variants: ['decimal'],
    states: ['default', 'focus', 'error', 'disabled', 'read-only'],
  },
  'money-input': {
    implementationPath: 'src/design/primitives/field/MeasureField.tsx',
    variants: ['currency'],
    states: ['default', 'focus', 'error', 'disabled', 'read-only'],
  },
  'measure-input': {
    implementationPath: 'src/design/primitives/field/MeasureField.tsx',
    variants: ['unit'],
    states: ['default', 'focus', 'error', 'disabled', 'read-only'],
  },
  select: {
    implementationPath: 'src/design/primitives/field/Select.tsx',
    variants: ['default', 'searchable'],
    states: ['default', 'open', 'selected', 'error', 'disabled', 'read-only'],
  },
  'unit-select': {
    implementationPath: 'src/design/primitives/field/UnitSelect.tsx',
    variants: ['xs', 'sm', 'md'],
    states: ['default', 'open', 'selected', 'disabled'],
  },
  'date-input': {
    implementationPath: 'src/design/primitives/field/DateTimePicker.tsx',
    variants: ['date'],
    states: ['default', 'open', 'selected', 'error', 'disabled', 'read-only'],
  },
  'datetime-input': {
    implementationPath: 'src/design/primitives/field/DateTimePicker.tsx',
    variants: ['datetime'],
    states: ['default', 'open', 'selected', 'error', 'disabled', 'read-only'],
  },
  toggle: {
    implementationPath: 'src/design/primitives/field/ChoiceFields.tsx',
    variants: ['default'],
    states: ['checked', 'unchecked', 'focus', 'disabled', 'read-only'],
  },
  checkbox: {
    implementationPath: 'src/design/primitives/field/ChoiceFields.tsx',
    variants: ['default', 'indeterminate'],
    states: ['checked', 'unchecked', 'indeterminate', 'focus', 'disabled', 'read-only'],
  },
  textarea: {
    implementationPath: 'src/design/primitives/field/Textarea.tsx',
    variants: ['default', 'auto-grow'],
    states: ['default', 'focus', 'error', 'disabled', 'read-only'],
  },
  'color-input': {
    implementationPath: 'src/design/primitives/field/ColorField.tsx',
    variants: ['default', 'with-presets'],
    states: ['default', 'focus', 'error', 'disabled'],
  },
  'color-swatches': {
    implementationPath: 'src/design/primitives/field/ColorSwatches.tsx',
    variants: ['default', 'quality'],
    states: ['default', 'selected', 'focus', 'disabled'],
  },
  'color-families': {
    implementationPath: 'src/design/primitives/field/ColorFamilies.tsx',
    variants: ['default'],
    states: ['default', 'selected', 'hover'],
  },
  'search-field': {
    implementationPath: 'src/design/primitives/field/SearchField.tsx',
    variants: ['instant', 'debounced'],
    states: ['default', 'focus', 'error', 'disabled'],
  },
  chips: {
    implementationPath: 'src/design/primitives/Chips.tsx',
    variants: ['single', 'multiple'],
    states: ['default', 'active', 'focus', 'disabled'],
  },
  chip: {
    implementationPath: 'src/design/primitives/Chips.tsx',
    variants: ['default', 'with-count', 'with-icon'],
    states: ['default', 'active', 'focus', 'disabled'],
  },
  skeleton: {
    implementationPath: 'src/design/primitives/feedback/Skeleton.tsx',
    variants: ['block', 'text-lines'],
    states: ['loading'],
  },
  progress: {
    implementationPath: 'src/design/primitives/feedback/Progress.tsx',
    variants: ['sm', 'md', 'lg'],
    states: ['default', 'with-label', 'with-value'],
  },
  alert: {
    implementationPath: 'src/design/primitives/feedback/Feedback.tsx',
    variants: ['success', 'warning', 'error', 'info'],
    states: ['default', 'with-title', 'with-action'],
  },
  'filter-bar': {
    implementationPath: 'src/design/primitives/FilterBar.tsx',
    variants: ['default', 'with-search', 'with-reset'],
    states: ['default', 'active'],
  },
  'filter-chips': {
    implementationPath: 'src/design/primitives/FilterBar.tsx',
    variants: ['single', 'multiple'],
    states: ['default', 'active', 'disabled'],
  },
  toast: {
    implementationPath: 'src/design/primitives/feedback/Toast.tsx',
    variants: ['success', 'error', 'info', 'warning'],
    states: ['visible', 'dismissed'],
  },
  'data-table': {
    implementationPath: 'src/design/primitives/table/DataTable.tsx',
    variants: ['default', 'loading', 'empty', 'paginated'],
    states: ['default', 'row-hover', 'selected', 'loading', 'empty'],
  },
  'text-cell': {
    implementationPath: 'src/design/primitives/Table.tsx',
    variants: ['default'],
    states: ['default'],
  },
  'code-cell': {
    implementationPath: 'src/design/primitives/Table.tsx',
    variants: ['default'],
    states: ['default', 'hover'],
  },
  'money-cell': {
    implementationPath: 'src/design/primitives/Text.tsx',
    variants: ['xs', 'sm', 'md'],
    states: ['default', 'hover', 'accented'],
  },
  'measure-cell': {
    implementationPath: 'src/design/primitives/Badge.tsx',
    variants: ['xs', 'sm', 'md'],
    states: ['default', 'hover', 'accented'],
  },
  'status-cell': {
    implementationPath: 'src/design/primitives/Badge.tsx',
    variants: ['neutral', 'blue', 'indigo', 'green', 'test-amber', 'amber', 'orange', 'red', 'custom'],
    states: ['known', 'unknown'],
  },
  'actions-cell': {
    implementationPath: 'src/design/primitives/Table.tsx',
    variants: ['default', 'end'],
    states: ['default', 'focus', 'disabled'],
  },
  modal: {
    implementationPath: 'src/design/primitives/overlay/Modal.tsx',
    variants: ['default', 'danger', 'dark', 'card-header'],
    states: ['open', 'closed'],
  },
  'confirm-dialog': {
    implementationPath: 'src/design/primitives/overlay/Dialogs.tsx',
    variants: ['default', 'danger', 'warning'],
    states: ['open', 'closed', 'loading'],
  },
  'delete-confirm': {
    implementationPath: 'src/design/primitives/overlay/DeleteConfirm.tsx',
    variants: ['default'],
    states: ['open', 'closed', 'deleting'],
  },
  feedback: {
    implementationPath: 'src/design/primitives/feedback/Feedback.tsx',
    variants: ['info', 'success', 'warning', 'error'],
    states: ['inline', 'loading', 'permission', 'offline'],
  },
  'empty-state': {
    implementationPath: 'src/design/primitives/feedback/EmptyState.tsx',
    variants: ['default'],
    states: ['empty', 'with-description', 'with-action'],
  },
} satisfies ComponentRegistry;

export function getComponentRegistryEntry(id: ComponentId): ComponentRegistryEntry {
  return COMPONENT_REGISTRY[id];
}

/* ═══ جرد مكوّنات الأقسام — مدمج هنا (سجل مكوّنات واحد) ═══ */
/* AUTO-GENERATED — متولّد من الكود نفسه.
 * المصدر: scripts/gen_registry.py
 * بيشمول الاستيرادات غير المباشرة (view → sub-components → ui).
 * عدّله من هناك مش من هنا.
 */

export interface InventoryComponent {
  name: string;
  file: string;
  shared: boolean;
}

export interface SectionInventory {
  key: string;
  label: string;
  views: string[];
  components: InventoryComponent[];
  /** مستخدم في القسم ومعمول له قالب */
  noTemplate: string[];
  /** مكتوب في التمبليت بس مش مستخدم فعليًا في القسم */
  orphanTemplate: string[];
}

export const SECTION_COMPONENT_INVENTORY: Record<string, SectionInventory> = {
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
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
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
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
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
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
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
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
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
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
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
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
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
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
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
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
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

export const SECTION_INVENTORY_KEYS = Object.keys(SECTION_COMPONENT_INVENTORY);

export interface SectionInventoryTotals {
  sections: number; components: number; shared: number;
  bespoke: number; missingTemplate: number; orphanTemplate: number;
}

export const SECTION_INVENTORY_TOTALS: SectionInventoryTotals = (() => {
  let components = 0, shared = 0, missingTemplate = 0, orphanTemplate = 0;
  for (const inv of Object.values(SECTION_COMPONENT_INVENTORY)) {
    components += inv.components.length;
    shared += inv.components.filter((c) => c.shared).length;
    missingTemplate += inv.noTemplate.length;
    orphanTemplate += inv.orphanTemplate.length;
  }
  return {
    sections: Object.keys(SECTION_COMPONENT_INVENTORY).length,
    components, shared, bespoke: components - shared,
    missingTemplate, orphanTemplate,
  };
})();
