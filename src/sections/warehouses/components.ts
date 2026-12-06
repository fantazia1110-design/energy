import type { SectionComponentUsage } from '@/design/registry';

/** IDs only — implementations stay in the central registry. */
export const WAREHOUSES_COMPONENT_USAGE = {
  boxes: ['stat-card', 'table-card'],
  buttons: ['action-button', 'header-action-button'],
  tables: ['data-table', 'text-cell', 'code-cell', 'measure-cell', 'status-cell', 'actions-cell'],
  badges: ['status-badge', 'unit-badge'],
  forms: ['field', 'text-input', 'select', 'toggle'],
} as const satisfies SectionComponentUsage;

export default WAREHOUSES_COMPONENT_USAGE;
