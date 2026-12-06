import type { SectionComponentUsage } from '@/design/registry';

/** IDs only — implementations stay in the central registry. */
export const POS_COMPONENT_USAGE = {
  boxes: ['stat-card', 'table-card'],
  buttons: ['action-button', 'header-action-button'],
  tables: ['data-table', 'text-cell', 'code-cell', 'money-cell', 'status-cell', 'actions-cell'],
  badges: ['status-badge', 'currency-badge'],
  forms: ['field', 'text-input', 'number-input', 'money-input', 'select', 'toggle'],
} as const satisfies SectionComponentUsage;

export default POS_COMPONENT_USAGE;
