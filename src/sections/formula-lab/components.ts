import type { SectionComponentUsage } from '@/design/registry';

/** IDs only — implementations stay in the central registry. */
export const FORMULA_LAB_COMPONENT_USAGE = {
  boxes: ['form-card', 'stat-card', 'table-card'],
  buttons: ['action-button', 'header-action-button'],
  tables: ['data-table', 'text-cell', 'code-cell', 'measure-cell', 'money-cell', 'status-cell'],
  badges: ['status-badge', 'unit-badge'],
  forms: ['field', 'text-input', 'number-input', 'measure-input', 'select', 'toggle'],
} as const satisfies SectionComponentUsage;

export default FORMULA_LAB_COMPONENT_USAGE;
