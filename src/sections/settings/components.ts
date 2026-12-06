import type { SectionComponentUsage } from '@/design/registry';

/** IDs only — implementations stay in the central registry. */
export const SETTINGS_COMPONENT_USAGE = {
  boxes: ['card', 'form-card'],
  buttons: ['button', 'action-button'],
  tables: ['data-table'],
  badges: ['badge', 'status-badge'],
  forms: ['field', 'text-input', 'select', 'toggle', 'checkbox'],
} as const satisfies SectionComponentUsage;

export default SETTINGS_COMPONENT_USAGE;
