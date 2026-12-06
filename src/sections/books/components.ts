import type { SectionComponentUsage } from '@/design/registry';

/** IDs only — implementations stay in the central registry. */
export const BOOKS_COMPONENT_USAGE = {
  boxes: ['card', 'table-card'],
  buttons: ['action-button'],
  tables: ['data-table', 'text-cell', 'money-cell', 'status-cell'],
  badges: ['status-badge'],
  forms: ['field', 'text-input', 'select'],
} as const satisfies SectionComponentUsage;

export default BOOKS_COMPONENT_USAGE;
