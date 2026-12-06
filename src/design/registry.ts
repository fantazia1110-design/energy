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
  'tooltip',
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
  tooltip: {
    implementationPath: 'src/design/primitives/Tooltip.tsx',
    variants: ['top', 'bottom', 'left', 'right'],
    states: ['hidden', 'visible', 'focus-within'],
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
    implementationPath: 'src/components/ui/DataTable.tsx',
    variants: ['default', 'loading', 'empty', 'paginated'],
    states: ['default', 'row-hover', 'selected', 'loading', 'empty'],
  },
  'text-cell': {
    implementationPath: 'src/design/table/cellRenderers.tsx',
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
    implementationPath: 'src/design/table/cellRenderers.tsx',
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
