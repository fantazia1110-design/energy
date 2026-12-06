import type { SectionComponentUsage } from '@/design/registry';

/** IDs only — implementations stay in the central registry. */
export const REPORTS_COMPONENT_USAGE = {
  boxes: ['stat-card', 'table-card'],
  buttons: ['action-button'],
  tables: ['data-table', 'text-cell', 'money-cell', 'status-cell'],
  badges: ['status-badge', 'currency-badge'],
  forms: ['field', 'select', 'date-input'],
} as const satisfies SectionComponentUsage;

export default REPORTS_COMPONENT_USAGE;
