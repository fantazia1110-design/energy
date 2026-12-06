import type { SectionComponentUsage } from '@/design/registry';

/** IDs only — implementations stay in the central registry. */
export const CUSTOMERS_COMPONENT_USAGE = {
  boxes: ['form-card', 'stat-card', 'table-card'],
  buttons: ['action-button', 'header-action-button'],
  tables: ['data-table', 'text-cell', 'money-cell', 'status-cell', 'actions-cell'],
  badges: ['status-badge', 'currency-badge'],
  forms: ['field', 'text-input', 'number-input', 'select', 'date-input', 'toggle', 'checkbox'],
} as const satisfies SectionComponentUsage;

export default CUSTOMERS_COMPONENT_USAGE;
