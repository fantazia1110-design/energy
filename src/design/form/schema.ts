import type { ReactNode } from 'react';

export type FieldControl =
  | 'text'
  | 'number'
  | 'money'
  | 'measure'
  | 'select'
  | 'date'
  | 'datetime'
  | 'toggle'
  | 'checkbox';

export type FieldValue = string | number | boolean | null | undefined;

export interface FieldOption {
  value: string;
  label: string;
  color?: string;
  disabled?: boolean;
  unitType?: string;
}

export interface FieldSchema {
  /** Stable form-control ID. Falls back to name when omitted. */
  id?: string;
  /** Data key used by controlled values and the renderer onChange callback. */
  name: string;
  control: FieldControl;
  label?: ReactNode;
  /** Plain-text accessible name for controls whose canonical API requires one. */
  ariaLabel?: string;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  value?: FieldValue;
  onChange?: (value: FieldValue) => void;
  options?: readonly FieldOption[];
  unitId?: string;
  currencyId?: string;
  unitType?: string;
  unitSymbol?: string;
  currencySymbol?: string;
  accent?: string;
  searchable?: boolean;
  min?: string;
  max?: string;
  inputType?: 'text' | 'email' | 'password' | 'tel' | 'url';
  /** Class applied to the field shell. */
  className?: string;
  /** Class applied to the underlying control only. */
  controlClassName?: string;
}

export interface FieldSectionSchema {
  id: string;
  title?: string;
  description?: string;
  fields: readonly FieldSchema[];
}

/** Identity helper that preserves section-schema typing at call sites. */
export function defineFieldSection(section: FieldSectionSchema): FieldSectionSchema {
  return section;
}
