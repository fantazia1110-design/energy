import type { SectionComponentUsage } from '@/design/registry';

/** IDs only — implementations stay in the central registry. */
export const PURCHASES_COMPONENT_USAGE = {
  boxes: ['stat-card', 'table-card'],
  buttons: ['action-button', 'header-action-button'],
  tables: ['data-table', 'text-cell', 'code-cell', 'money-cell', 'status-cell', 'actions-cell'],
  badges: ['status-badge', 'currency-badge', 'unit-badge'],
  forms: ['field', 'text-input', 'number-input', 'money-input', 'select', 'date-input', 'toggle'],
} as const satisfies SectionComponentUsage;

export default PURCHASES_COMPONENT_USAGE;
