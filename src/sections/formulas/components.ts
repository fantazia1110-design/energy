import type { SectionComponentUsage } from '@/design/registry';

/** IDs only — implementations stay in the central registry. */
export const FORMULAS_COMPONENT_USAGE = {
  boxes: ['stat-card', 'table-card', 'form-card'],
  buttons: ['action-button', 'header-action-button'],
  tables: ['data-table', 'text-cell', 'code-cell', 'measure-cell', 'money-cell', 'status-cell', 'actions-cell'],
  badges: ['status-badge', 'unit-badge'],
  forms: ['field', 'text-input', 'number-input', 'measure-input', 'select', 'toggle', 'checkbox'],
} as const satisfies SectionComponentUsage;

export default FORMULAS_COMPONENT_USAGE;
