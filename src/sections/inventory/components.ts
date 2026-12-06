import type { SectionComponentUsage } from '@/design/registry';

/** IDs only — implementations stay in the central registry. */
export const INVENTORY_COMPONENT_USAGE = {
  boxes: ['stat-card', 'table-card'],
  buttons: ['action-button', 'header-action-button'],
  tables: ['data-table', 'text-cell', 'code-cell', 'money-cell', 'measure-cell', 'status-cell', 'actions-cell'],
  badges: ['status-badge', 'currency-badge', 'unit-badge'],
  forms: ['field', 'text-input', 'number-input', 'measure-input', 'select', 'unit-select', 'date-input'],
} as const satisfies SectionComponentUsage;

export default INVENTORY_COMPONENT_USAGE;
