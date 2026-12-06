import type { SectionComponentUsage } from '@/design/registry';

/**
 * IDs only — this file intentionally does not import component implementations.
 * The central registry at `src/design/registry.ts` owns implementation paths.
 */
export const RAW_MATERIALS_COMPONENT_USAGE = {
  boxes: ['form-card', 'stat-card', 'table-card'],
  buttons: ['action-button', 'header-action-button'],
  tables: ['data-table', 'text-cell', 'code-cell', 'money-cell', 'measure-cell', 'status-cell', 'actions-cell'],
  badges: ['status-badge', 'currency-badge', 'unit-badge'],
  forms: [
    'field',
    'text-input',
    'number-input',
    'money-input',
    'measure-input',
    'select',
    'unit-select',
    'toggle',
    'checkbox',
  ],
} as const satisfies SectionComponentUsage;

export default RAW_MATERIALS_COMPONENT_USAGE;
