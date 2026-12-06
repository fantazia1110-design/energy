import type { SectionComponentUsage } from '@/design/registry';

/** IDs only — implementations stay in the central registry. */
export const ACADEMY_COMPONENT_USAGE = {
  boxes: ['card', 'form-card'],
  buttons: ['button', 'action-button'],
  tables: ['data-table', 'text-cell'],
  badges: ['badge', 'status-badge'],
  forms: ['field', 'text-input', 'select'],
} as const satisfies SectionComponentUsage;

export default ACADEMY_COMPONENT_USAGE;
